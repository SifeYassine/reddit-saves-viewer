import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { desc, eq, inArray } from "drizzle-orm";
import { posts as postsTable } from "./schema.js";
import { DB_PATH } from "./config.js";

const sqlite = new Database(DB_PATH);
const db = drizzle(sqlite);

// media_links is stored as JSON text. These convert between a stored row and a post as the app uses it
function toPost(row) {
  return { ...row, media_links: JSON.parse(row.media_links) };
}

// One saved post, or null if it isn't saved
export function getPost(url) {
  const row = db.select().from(postsTable).where(eq(postsTable.url, url)).get();

  if (!row) {
    return null;
  }

  return toPost(row);
}

// The saved posts among these URLs, in the same order as the URLs
export function getPosts(urls) {
  const rows = db.select().from(postsTable).where(inArray(postsTable.url, urls)).all();
  rows.sort((a, b) => urls.indexOf(a.url) - urls.indexOf(b.url));

  return rows.map(toPost);
}

// Every post's url, title, subreddit, and author, newest first
export function getPostList() {
  return db
    .select({
      url: postsTable.url,
      title: postsTable.title,
      subreddit: postsTable.subreddit,
      author: postsTable.author,
    })
    .from(postsTable)
    .orderBy(desc(postsTable.created_at))
    .all();
}

export function closeDb() {
  sqlite.close();
}
