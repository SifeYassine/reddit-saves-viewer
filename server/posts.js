// What the app does with saved posts: add new ones.
// Each step joins reddit.js (fetching), media.js (checking files), and db.js (saving)
import { fetchPosts } from "./reddit.js";
import { resolvePostsMedia } from "./media.js";
import { getPostList, insertPosts } from "./db.js";
import { getPostId } from "./utils.js";
import { SERVER_BATCH_SIZE } from "./config.js";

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
