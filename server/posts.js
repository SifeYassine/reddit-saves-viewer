// What the app does with saved posts: add new ones, and recheck their media.
// Each step joins reddit.js (fetching), media.js (checking files), and db.js (saving)
import { fetchPosts } from "./reddit.js";
import { resolvePostsMedia } from "./media.js";
import { getPostList, insertPosts, updatePostMedia } from "./db.js";
import { getPostId } from "./utils.js";
import { SERVER_BATCH_SIZE } from "./config.js";

function isVideo(link) {
  return link.type === "video";
}

// ---- Adding ----//

// Fetch, check, and save new links, a batch at a time so a long list keeps its progress.
// Returns how many were added, already saved, not found (unreadable), and invalid (not Reddit post links)
export async function addPosts(links) {
  const savedIds = new Set(getPostList().map((post) => getPostId(post.url)));
  const newIds = [];
  const counts = { added: 0, alreadySaved: 0, notFound: 0, invalid: 0 };

  // Compare post ids, not links: the same post can be linked in several ways
  links.forEach((link) => {
    const id = link.includes("reddit.com") ? getPostId(link) : null;

    if (!id) {
      counts.invalid += 1;
    } else if (savedIds.has(id)) {
      counts.alreadySaved += 1;
    } else {
      savedIds.add(id);
      newIds.push(id);
    }
  });

  for (let i = 0; i < newIds.length; i += SERVER_BATCH_SIZE) {
    const fetchedPosts = await fetchPosts(newIds.slice(i, i + SERVER_BATCH_SIZE));
    const checkedPosts = await resolvePostsMedia(fetchedPosts);

    if (checkedPosts.length > 0) {
      insertPosts(checkedPosts);
    }

    counts.added += checkedPosts.length;
  }

  counts.notFound = newIds.length - counts.added;

  return counts;
}

// ---- Rechecking ---- //

// Check a saved post's media again. Dead files fall back to Reddit's own copy,
// like when the post was saved, a video is only replaced by a video, never a still image.
export async function recheckPost(post) {
  // Check from the raw links. A post saved as pending (a host was down when it was added) still holds
  // plain strings; a checked post holds { url, type }
  const rawLinks = post.media_links.map((link) => (typeof link === "string" ? link : link.url));
  const [checked] = await resolvePostsMedia([{ ...post, media_links: rawLinks }]);

  if (checked.media_status === "pending") {
    return { result: "retry" };
  }

  // A pending post had no checked media to compare with, so save what the check found
  if (post.media_status === "pending") {
    updatePostMedia(checked);

    if (checked.media_status === "available") {
      return { result: "loaded", post: checked };
    }

    return { result: "gone", post: checked };
  }

  if (JSON.stringify(checked.media_links) === JSON.stringify(post.media_links)) {
    return { result: "working" };
  }

  const checkedUrls = checked.media_links.map((link) => link.url);
  const deadLinks = post.media_links.filter((link) => !checkedUrls.includes(link.url));
  const copy = checked.media_links.find((link) => link.url === post.preview_url);
  let links = checked.media_links;

  // A dead video can't be replaced by a still image, so leave the copy out
  if (copy && !isVideo(copy) && deadLinks.some(isVideo)) {
    links = links.filter((link) => link !== copy);
  }

  if (checked.media_status !== "available" || links.length === 0) {
    return { result: "gone" };
  }

  const updatedPost = { ...checked, media_links: links };
  updatePostMedia(updatedPost);

  if (links.includes(copy)) {
    return { result: "recovered", post: updatedPost };
  }

  return { result: "trimmed", post: updatedPost };
}
