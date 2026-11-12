// The HTTP API. The work itself lives in posts.js and db.js
import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import { addPosts, recheckPost } from "./posts.js";
import { getPost, getPosts, getPostList, deletePost, closeDb } from "./db.js";
import { PORT, CLIENT_URL, DB_PATH } from "./config.js";

const fastify = Fastify({ logger: true });
await fastify.register(fastifyCors, { origin: CLIENT_URL });

async function gracefulShutdown(signal) {
  fastify.log.info(`Received ${signal}, closing server...`);
  await fastify.close();
  closeDb();
  process.exit(0);
}

// Every post's url, title, subreddit, and author, newest first. The app searches and filters this list
fastify.get("/api/post-list", async () => getPostList());

// Full data for the posts on a page, in the requested order. Body: { urls }
fastify.post("/api/fetch-posts", async (request) => {
  const posts = getPosts(request.body.urls);
  return { posts };
});

// Add new links: fetch, check, and save them. Body: { urls }
fastify.post("/api/add-posts", async (request) => {
  const counts = await addPosts(request.body.urls);
  request.log.info(counts, "Added posts");

  return counts;
});

// Check one post's media again. Body: { url }
fastify.post("/api/recheck-post", async (request, reply) => {
  const { url } = request.body;
  const post = getPost(url);

  if (!post) {
    return reply.code(404).send({ error: "Post not found" });
  }

  const outcome = await recheckPost(post);
  request.log.info(`Rechecked ${url}: ${outcome.result}`);

  return outcome;
});

// Delete one post from the database. Body: { url }
fastify.post("/api/delete-post", async (request) => {
  const { url } = request.body;

  deletePost(url);
  request.log.info(`Deleted ${url}`);

  return { deleted: true };
});

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

try {
  await fastify.listen({ port: PORT });
  fastify.log.info(`Database: ${DB_PATH}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
