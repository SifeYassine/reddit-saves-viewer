// Turns a post's raw links (like a Redgifs page) into checked files ({ url, type }) and a media status:
// available, pending (a host didn't answer), unavailable (gone), or none (no media).
// Each link gives an outcome, { status, links }. A dead link falls back to Reddit's copy (preview_url)
import { http } from "./http.js";
import { fetchPosts } from "./reddit.js";
import { getPostId, sleep } from "./utils.js";
import { MEDIA_CONCURRENCY } from "./config.js";

const PREVIEW_RECHECK_DELAY = 2000;

// Redgifs has a strict hourly limit on guest tokens
const REDGIFS_API = "https://api.redgifs.com/v2";
const REDGIFS_DELAY = 500;
const REDGIFS_TOKEN_LIFETIME = 23 * 60 * 60 * 1000;
const REDGIFS_DEFAULT_COOLDOWN = 60 * 60 * 1000;

// Network errors that won't fix themselves, like a domain that no longer exists
const PERMANENT_ERRORS = ["ENOTFOUND", "ERR_INVALID_URL", "ERR_TLS_CERT_ALTNAME_INVALID", "CERT_HAS_EXPIRED"];

// Private network addresses, like 192.168.1.1
const LOCAL_ADDRESS = /^(127|10|0|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))\./;

const IMAGE_EXTENSION = /\.(png|jpe?g|jfif|webp|gif|avif)$/i;
const VIDEO_EXTENSION = /\.(mp4|webm)$/i;

const NONE = { status: "none", links: [] };
const UNAVAILABLE = { status: "unavailable", links: [] };
const PENDING = { status: "pending", links: [] };

// The Redgifs guest token, and when lookups may resume after hitting the rate limit
const redgifs = { token: null, expiresAt: 0, cooldownUntil: 0 };

// ---- Helpers ---- //

// An outcome with these checked files
function available(links) {
  return { status: "available", links };
}

// The link as a URL object, or null if it isn't a valid URL
function parseUrl(link) {
  try {
    return new URL(link);
  } catch {
    return null;
  }
}

// True for the domain itself and its subdomains
function hostMatches(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

// Statuses that may pass if asked again later
function isTransient(status) {
  return status === 0 || status === 429 || status >= 500;
}

// "video/mp4" -> "video", anything else -> "image"
function getMediaType(contentType) {
  return contentType.startsWith("video/") ? "video" : "image";
}

// Reddit retired i.redditmedia.com. Only its /mediaembed/ pages still work
function isRetiredHost(parsed) {
  return hostMatches(parsed.hostname, "redditmedia.com") && !parsed.pathname.startsWith("/mediaembed/");
}

// Never probe the local network
function isPublicHttpUrl(parsed) {
  const host = parsed.hostname;
  const isHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
  const isLocal = host === "localhost" || host.endsWith(".local") || host.startsWith("[") || LOCAL_ADDRESS.test(host);

  return isHttp && !isLocal;
}

// ---- Checking a file ---- //

// Download one byte of a URL to see whether it still serves an image or video. Returns
// { type: "image/png", isOk, isMedia, isTransient (failed, but may work later) }
async function probe(url) {
  try {
    const response = await http.get(url, {
      headers: { Range: "bytes=0-0" },
      responseType: "stream",
      maxRedirects: 5,
    });

    // Only the headers are needed, so stop the download
    response.data.destroy();

    const contentType = response.headers["content-type"] || "";
    const type = contentType.split(";")[0].trim().toLowerCase();
    const isOk = response.status >= 200 && response.status < 300;
    const isMediaType = type.startsWith("image/") || type.startsWith("video/");

    return { type, isOk, isMedia: isOk && isMediaType, isTransient: isTransient(response.status) };
  } catch (error) {
    const isPermanent = PERMANENT_ERRORS.includes(error.code);
    return { type: "", isOk: false, isMedia: false, isTransient: !isPermanent };
  }
}

// Reddit's own copy of the media (often a video), the fallback for dead links
async function resolveFromPreview(previewUrl) {
  const parsed = parseUrl(previewUrl);

  if (!parsed || isRetiredHost(parsed)) {
    return UNAVAILABLE;
  }

  let result = await probe(previewUrl);

  // Reddit's preview servers sometimes answer 404 under load, so ask once more
  if (!result.isMedia && !result.isTransient) {
    await sleep(PREVIEW_RECHECK_DELAY);
    result = await probe(previewUrl);
  }

  if (result.isMedia) {
    return available([{ url: previewUrl, type: getMediaType(result.type) }]);
  }

  if (result.isTransient) {
    return PENDING;
  }

  return UNAVAILABLE;
}

// ---- Other hosts ---- //

// Any other host. Even .jpg or .mp4 links are checked: hosts keep those URLs after deleting the file
async function resolveOtherLink(link, parsed, context) {
  if (!isPublicHttpUrl(parsed)) {
    return NONE;
  }

  if (isRetiredHost(parsed)) {
    return resolveFromPreview(context.previewUrl);
  }

  const result = await probe(link);

  if (result.isMedia) {
    return available([{ url: link, type: getMediaType(result.type) }]);
  }

  if (result.isTransient) {
    return PENDING;
  }

  // A page that loads, like an article, means no media. Unless Reddit kept a video copy: then it was a video
  const looksLikeFile = IMAGE_EXTENSION.test(parsed.pathname) || VIDEO_EXTENSION.test(parsed.pathname);
  const preview = parseUrl(context.previewUrl);
  const hasVideoCopy = preview !== null && preview.hostname === "v.redd.it";

  if (result.isOk && !looksLikeFile && !hasVideoCopy) {
    return NONE;
  }

  return resolveFromPreview(context.previewUrl);
}

// ---- Reddit galleries ---- //

// The id in a gallery link, like reddit.com/gallery/1abc2de. Null for other Reddit links
function getGalleryId(parsed) {
  const match = parsed.pathname.match(/^\/gallery\/([a-z0-9]+)/i);

  if (!hostMatches(parsed.hostname, "reddit.com") || !match) {
    return null;
  }

  return match[1].toLowerCase();
}

// A crosspost can link to another post's gallery without its images. Returns a Map of gallery id -> image links
async function fetchCrosspostGalleries(posts) {
  const ids = [];

  posts.forEach((post) => {
    post.media_links.forEach((link) => {
      const parsed = parseUrl(link);
      const galleryId = parsed ? getGalleryId(parsed) : null;
      const isOtherPost = galleryId !== null && galleryId !== getPostId(post.url);

      if (isOtherPost && !ids.includes(galleryId)) {
        ids.push(galleryId);
      }
    });
  });

  const galleries = new Map();

  if (ids.length === 0) {
    return galleries;
  }

  const galleryPosts = await fetchPosts(ids);
  galleryPosts.forEach((galleryPost) => galleries.set(getPostId(galleryPost.url), galleryPost.media_links));

  return galleries;
}

// A Reddit link is a gallery whose image data was missing, or a link to a post (no media)
async function resolveRedditLink(link, parsed, context) {
  const galleryId = getGalleryId(parsed);

  if (galleryId === null) {
    return NONE;
  }

  // The post's own gallery, and Reddit sent no images for it
  if (galleryId === context.postId) {
    return UNAVAILABLE;
  }

  const images = context.galleries.get(galleryId);

  if (!images) {
    return UNAVAILABLE;
  }

  // Check the images one at a time: bursts make Reddit's servers wrongly answer "not found"
  const links = [];

  for (const image of images) {
    const outcome = await resolveOtherLink(image, parseUrl(image), context);

    if (outcome.status === "pending") {
      return PENDING;
    }

    links.push(...outcome.links);
  }

  if (links.length === 0) {
    return UNAVAILABLE;
  }

  return available(links);
}

// ---- Reddit videos ---- //

// The video-only file with the highest resolution in a playlist, like "DASH_1080.mp4". Null if none
function pickBestVideoFile(playlist) {
  let bestFile = null;
  let bestHeight = -1;

  for (const match of playlist.matchAll(/<BaseURL>([^<]+)<\/BaseURL>/g)) {
    const file = match[1];
    const heightMatch = file.match(/_(\d+)/);
    const height = heightMatch ? Number(heightMatch[1]) : 0;

    if (!/audio/i.test(file) && height > bestHeight) {
      bestFile = file;
      bestHeight = height;
    }
  }

  return bestFile;
}

// A v.redd.it link: either a file, like v.redd.it/abc/DASH_720, or the bare video, like v.redd.it/abc
async function resolveRedditVideo(link, parsed, context) {
  const [id, file] = parsed.pathname.split("/").filter(Boolean);

  if (!id) {
    return NONE;
  }

  if (file) {
    // Drop any query, like ?source=fallback. Older file names have no extension, and adding one breaks them
    const fileUrl = `https://v.redd.it${parsed.pathname}`;
    const result = await probe(fileUrl);

    if (result.isMedia) {
      return available([{ url: fileUrl, type: getMediaType(result.type) }]);
    }

    if (result.isTransient) {
      return PENDING;
    }

    return resolveFromPreview(context.previewUrl);
  }

  // A bare link redirects to the post, but the video's playlist names its files
  let response;

  try {
    response = await http.get(`https://v.redd.it/${id}/DASHPlaylist.mpd`);
  } catch {
    return PENDING;
  }

  if (isTransient(response.status)) {
    return PENDING;
  }

  if (response.status !== 200) {
    return resolveFromPreview(context.previewUrl);
  }

  const bestFile = pickBestVideoFile(String(response.data));

  if (!bestFile) {
    return UNAVAILABLE;
  }

  return available([{ url: `https://v.redd.it/${id}/${bestFile}`, type: "video" }]);
}

// ---- Redgifs ---- //

// Redgifs pages and Reddit's Redgifs embeds need a lookup. Direct media.redgifs.com files don't
function isRedgifsLookupLink(parsed) {
  const isRedgifsPage = hostMatches(parsed.hostname, "redgifs.com") && parsed.hostname !== "media.redgifs.com";
  const isRedditEmbed = hostMatches(parsed.hostname, "redditmedia.com") && parsed.pathname.startsWith("/mediaembed/");

  return isRedgifsPage || isRedditEmbed;
}

// The clip id in a Redgifs page link, like "name" in redgifs.com/watch/name
function getRedgifsId(parsed) {
  const segments = parsed.pathname.split("/").filter(Boolean);
  const lastSegment = segments.length > 0 ? segments[segments.length - 1] : "";
  // Drop any extension or suffix, like in Name-large.mp4
  const name = lastSegment.split(".")[0].split("-")[0];

  return name.toLowerCase();
}

// Older posts only have a Reddit embed page that names the clip.
// Returns the clip id, "" if the page names none, or null if it didn't load
async function fetchRedgifsIdFromEmbed(link) {
  let response;

  try {
    response = await http.get(link);
  } catch {
    return null;
  }

  if (isTransient(response.status)) {
    return null;
  }

  // The page names the clip in a link, sometimes URL-encoded
  const page = String(response.data).replace(/%2F/gi, "/");
  const match = page.match(/redgifs\.com\/(?:ifr|watch)\/([a-zA-Z0-9]+)/);

  return match ? match[1].toLowerCase() : "";
}

// A guest token, reused until it expires
async function getRedgifsToken() {
  if (redgifs.token && Date.now() < redgifs.expiresAt) {
    return redgifs.token;
  }

  const response = await http.get(`${REDGIFS_API}/auth/temporary`);

  if (response.status !== 200 || !response.data.token) {
    throw new Error(`Redgifs token request failed with status ${response.status}`);
  }

  redgifs.token = response.data.token;
  redgifs.expiresAt = Date.now() + REDGIFS_TOKEN_LIFETIME;

  return redgifs.token;
}

async function requestRedgifsClip(id) {
  const token = await getRedgifsToken();

  return http.get(`${REDGIFS_API}/gifs/${id}`, { headers: { Authorization: `Bearer ${token}` } });
}

// Look up one clip. Returns { url }, { deleted: true }, or null to try again later
async function lookupRedgifs(id) {
  let response;

  try {
    response = await requestRedgifsClip(id);

    // The token stopped working early: get a new one and ask again
    if (response.status === 401) {
      redgifs.token = null;
      response = await requestRedgifsClip(id);
    }
  } catch {
    return null;
  }

  if (response.status === 404 || response.status === 410) {
    return { deleted: true };
  }

  // Too many requests: pause every lookup for as long as Redgifs asks
  if (response.status === 429) {
    const seconds = Number(response.headers["retry-after"]);
    const wait = seconds > 0 ? seconds * 1000 : REDGIFS_DEFAULT_COOLDOWN;

    redgifs.cooldownUntil = Date.now() + wait;
    console.warn(`Redgifs rate limit hit. Pausing lookups for ${Math.round(wait / 60000)} minutes`);

    return null;
  }

  const gif = response.data ? response.data.gif : null;

  if (response.status !== 200 || !gif || !gif.urls) {
    return null;
  }

  const url = gif.urls.hd || gif.urls.sd;

  return url ? { url } : null;
}

// Look up every Redgifs clip, one at a time, each clip once.
// Returns a Map of link -> { url }, { deleted: true }, or { notFound: true }. Missing links failed to load
async function lookupAllRedgifs(posts) {
  const clipsById = new Map();
  const clipsByLink = new Map();

  for (const post of posts) {
    for (const link of post.media_links) {
      const parsed = parseUrl(link);

      if (!parsed || !isRedgifsLookupLink(parsed) || clipsByLink.has(link)) {
        continue;
      }

      let id;

      if (hostMatches(parsed.hostname, "redgifs.com")) {
        id = getRedgifsId(parsed);
      } else {
        id = await fetchRedgifsIdFromEmbed(link);
      }

      if (id === "") {
        clipsByLink.set(link, { notFound: true });
        continue;
      }

      if (id === null) {
        continue;
      }

      const isCoolingDown = Date.now() < redgifs.cooldownUntil;

      if (!clipsById.has(id) && !isCoolingDown) {
        clipsById.set(id, await lookupRedgifs(id));
        await sleep(REDGIFS_DELAY);
      }

      const clip = clipsById.get(id);

      if (clip) {
        clipsByLink.set(link, clip);
      }
    }
  }

  return clipsByLink;
}

// Uses the lookups from lookupAllRedgifs
function resolveRedgifs(link, context) {
  const clip = context.redgifs.get(link);

  if (!clip) {
    return PENDING;
  }

  if (clip.notFound) {
    return UNAVAILABLE;
  }

  if (clip.deleted) {
    return resolveFromPreview(context.previewUrl);
  }

  // Redgifs hosts both videos and images
  const pathname = parseUrl(clip.url).pathname;
  const type = VIDEO_EXTENSION.test(pathname) ? "video" : "image";

  return available([{ url: clip.url, type }]);
}

// ---- Posts ---- //

// Send a raw link to the code for its host
async function resolveLink(link, context) {
  const parsed = parseUrl(link);

  if (!parsed) {
    return NONE;
  }

  if (hostMatches(parsed.hostname, "reddit.com")) {
    return resolveRedditLink(link, parsed, context);
  }

  if (parsed.hostname === "v.redd.it") {
    return resolveRedditVideo(link, parsed, context);
  }

  if (isRedgifsLookupLink(parsed)) {
    return resolveRedgifs(link, context);
  }

  return resolveOtherLink(link, parsed, context);
}

// Check each of a post's links, then combine the outcomes into its media
async function resolvePost(post, lookups) {
  const context = {
    redgifs: lookups.redgifs,
    galleries: lookups.galleries,
    previewUrl: post.preview_url,
    postId: getPostId(post.url),
  };
  const outcomes = [];

  try {
    for (const link of post.media_links) {
      outcomes.push(await resolveLink(link, context));
    }
  } catch (error) {
    console.error(`Error resolving media for ${post.url}: ${error.message}`);
    return { ...post, media_status: "pending" };
  }

  const statuses = outcomes.map((outcome) => outcome.status);

  // A host didn't answer: keep the raw links for a later recheck
  if (statuses.includes("pending")) {
    return { ...post, media_status: "pending" };
  }

  // Several dead links can fall back to the same preview, so keep each file once
  const links = [];

  outcomes.forEach((outcome) => {
    outcome.links.forEach((link) => {
      const isDuplicate = links.some((kept) => kept.url === link.url);

      if (!isDuplicate) {
        links.push(link);
      }
    });
  });

  let status = "none";

  if (links.length > 0) {
    status = "available";
  } else if (statuses.includes("unavailable")) {
    status = "unavailable";
  }

  return { ...post, media_links: links, media_status: status };
}

// Check posts whose media_links are raw links. Redgifs and crosspost galleries are looked up first,
// all together. Returns the checked posts, in the same order
export async function resolvePostsMedia(posts) {
  const lookups = {
    redgifs: await lookupAllRedgifs(posts),
    galleries: await fetchCrosspostGalleries(posts),
  };
  const checkedPosts = [];

  // A few posts at a time: faster than one by one, without flooding the hosts
  for (let i = 0; i < posts.length; i += MEDIA_CONCURRENCY) {
    const group = posts.slice(i, i + MEDIA_CONCURRENCY);
    const checkedGroup = await Promise.all(group.map((post) => resolvePost(post, lookups)));

    checkedPosts.push(...checkedGroup);
  }

  return checkedPosts;
}
