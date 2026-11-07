// Fetches post data by id: first from the Arctic Shift archive, many posts per request,
// then from Reddit, one post per request, for any the archive lacks.
import { http } from "./http.js";
import { sleep } from "./utils.js";
import { REDDIT_COOKIE } from "./config.js";

// Reddit asks apps to describe themselves in this format
const REDDIT_USER_AGENT = "windows:reddit-saves-browser:v0.1 (personal use)";

// Reddit: requests are spaced out, and retried a few times when Reddit is busy
const REDDIT_DELAY = 1000;
const REDDIT_MAX_ATTEMPTS = 4;
// When fewer requests than this are left in Reddit's rate limit window, wait for the window to reset
const MIN_REMAINING_REQUESTS = 5;

// Arctic Shift has no published limit and weighs large requests more, so calls are spaced out
const ARCHIVE_URL = "https://arctic-shift.photon-reddit.com/api/posts/ids";
const ARCHIVE_DELAY = 3000;
const ARCHIVE_TIMEOUT = 30000;
const ARCHIVE_MAX_ATTEMPTS = 10;
// Seconds to wait after "too many requests" when the archive doesn't say how long
const ARCHIVE_DEFAULT_WAIT = 30;

let lastArchiveRequestAt = 0;

// ---- Reading post data ---- //

// A gallery's image links, from its media metadata (`m` is the content type, like "image/png")
function extractGalleryLinks(postData) {
  const links = [];

  Object.entries(postData.media_metadata).forEach(([key, item]) => {
    const extension = item.m ? item.m.split("/")[1] : "jpg";
    links.push(`https://i.redd.it/${key}.${extension}`);
  });

  return links;
}

// A Reddit video's file, or the post's link if the file isn't listed
function extractVideoLinks(postData) {
  const media = postData.media || postData.secure_media;

  if (media && media.reddit_video && media.reddit_video.fallback_url) {
    return [media.reddit_video.fallback_url];
  }

  return [postData.url];
}

// A post's raw links, which media.js turns into checked file links
function getMediaLinks(postData) {
  // A crosspost shows the original post's media
  if (postData.crosspost_parent_list && postData.crosspost_parent_list.length > 0) {
    return getMediaLinks(postData.crosspost_parent_list[0]);
  }

  if (postData.is_self) {
    return [];
  }

  if (postData.is_video) {
    return extractVideoLinks(postData);
  }

  if (postData.media_metadata) {
    return extractGalleryLinks(postData);
  }

  // Archive data can be incomplete, so don't assume the link is there
  if (!postData.url) {
    return [];
  }

  return [postData.url];
}

// Reddit's own copy of the media, preferring a video over a still image. Null if it kept none
function getPreviewUrl(postData) {
  // A crosspost shows the original post's media
  if (postData.crosspost_parent_list && postData.crosspost_parent_list.length > 0) {
    return getPreviewUrl(postData.crosspost_parent_list[0]);
  }

  const preview = postData.preview;

  if (!preview) {
    return null;
  }

  if (preview.reddit_video_preview && preview.reddit_video_preview.fallback_url) {
    return preview.reddit_video_preview.fallback_url;
  }

  if (preview.images && preview.images.length > 0 && preview.images[0].source) {
    return preview.images[0].source.url;
  }

  return null;
}

// A post as it's saved, from Reddit's or the archive's data (both use Reddit's format)
function formatPostData(postData) {
  return {
    url: `https://www.reddit.com${postData.permalink}`,
    author: postData.author,
    title: postData.title,
    subreddit: postData.subreddit,
    content: postData.selftext || "",
    media_links: getMediaLinks(postData),
    preview_url: getPreviewUrl(postData),
    created_at: postData.created_utc,
  };
}

// ---- Arctic Shift archive ---- //

// Fetch posts from the archive, which keeps posts Reddit no longer serves.
// Returns the raw data of the ones it has, or an empty list if the request failed
async function fetchFromArchive(ids) {
  for (let attempt = 1; attempt <= ARCHIVE_MAX_ATTEMPTS; attempt += 1) {
    const wait = lastArchiveRequestAt + ARCHIVE_DELAY - Date.now();

    if (wait > 0) {
      await sleep(wait);
    }

    lastArchiveRequestAt = Date.now();

    let response;

    try {
      response = await http.get(ARCHIVE_URL, { params: { ids: ids.join(",") }, timeout: ARCHIVE_TIMEOUT });
    } catch (error) {
      console.error(`Error fetching from the archive: ${error.message}`);
      return [];
    }

    if (response.status === 200) {
      return response.data.data;
    }

    if (response.status !== 429) {
      console.error(`The archive answered ${response.status}`);
      return [];
    }

    // Too many requests: wait as long as the archive asks, then try again
    const seconds = Number(response.headers["x-ratelimit-reset"]) || ARCHIVE_DEFAULT_WAIT;
    console.info(`Archive rate limit reached. Waiting ${seconds}s`);
    await sleep(seconds * 1000);
  }

  return [];
}

// ---- Reddit ---- //

// Reddit tells how many requests are left in its current window. If it's nearly used up, wait for the reset
async function waitIfNearRateLimit(headers) {
  const remaining = Number(headers["x-ratelimit-remaining"]);
  const resetSeconds = Number(headers["x-ratelimit-reset"]);

  if (remaining < MIN_REMAINING_REQUESTS) {
    console.info(`Reddit rate limit low (${remaining} left). Waiting ${resetSeconds}s`);
    await sleep(resetSeconds * 1000);
  }
}

// Fetch one post from Reddit. Returns its raw data, or null if it's deleted, private, or banned.
// Throws when Reddit refuses requests altogether (like a network security block) or stays unreachable
async function fetchFromReddit(id) {
  for (let attempt = 1; attempt <= REDDIT_MAX_ATTEMPTS; attempt += 1) {
    await sleep(REDDIT_DELAY);

    // Bulk endpoints are blocked for cookie sessions, so it's one post per request
    let response;

    try {
      response = await http.get(`https://www.reddit.com/comments/${id}.json`, {
        headers: { "User-Agent": REDDIT_USER_AGENT, Cookie: `reddit_session=${REDDIT_COOKIE}` },
        params: { raw_json: 1, limit: 1 },
      });
    } catch {
      // A network error or timeout: try again
      continue;
    }

    const status = response.status;
    // A private subreddit answers 403 with JSON, a network security block with an HTML page
    const isHtml = String(response.headers["content-type"]).includes("text/html");

    await waitIfNearRateLimit(response.headers);

    if (status === 200) {
      const children = response.data[0].data.children;
      return children.length > 0 ? children[0].data : null;
    }

    if (status === 404 || (status === 403 && !isHtml)) {
      return null;
    }

    // Only "too many requests" and server errors can pass by asking again
    if (status !== 429 && status < 500) {
      throw new Error(`Reddit answered ${status}`);
    }
  }

  throw new Error("Reddit stayed busy or unreachable");
}

// ---- Fetching posts ---- //

// Fetch posts by id, like "1abc2de". Posts that can't be read are left out
export async function fetchPosts(ids) {
  const posts = [];
  const archived = await fetchFromArchive(ids);

  archived.forEach((postData) => posts.push(formatPostData(postData)));
  console.info(`Fetched ${archived.length} of ${ids.length} posts from the archive`);

  const missingIds = ids.filter((id) => !archived.some((postData) => postData.id === id));

  for (const id of missingIds) {
    try {
      const postData = await fetchFromReddit(id);

      if (postData) {
        posts.push(formatPostData(postData));
      }
    } catch (error) {
      // Reddit is refusing requests, so the rest would fail too
      console.error(`Error fetching ${id} from Reddit: ${error.message}. Skipping the rest`);
      break;
    }
  }

  return posts;
}
