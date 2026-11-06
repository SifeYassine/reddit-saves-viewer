import path from "path";

const rootDir = path.join(import.meta.dirname, "..");

// Secrets and per-machine values
export const PORT = Number(process.env.PORT) || 3000;
export const CLIENT_URL = process.env.CLIENT_URL;
export const REDDIT_COOKIE = process.env.REDDIT_COOKIE;

// The database, the only copy of your saved posts. Back this file up
export const DB_PATH = path.join(rootDir, "server", "cache.db");

// Posts that adding fetches from Reddit at a time
export const SERVER_BATCH_SIZE = 60;
// Posts whose media is checked at once
export const MEDIA_CONCURRENCY = 10;
