// Every call to the backend, one function per endpoint
import axios from "axios";
import { API_URL } from "@/config";

const api = axios.create({ baseURL: API_URL });

// Every saved post's url, title, subreddit, and author, newest first
export async function fetchPostList() {
  const response = await api.get("/api/post-list");
  return response.data;
}

// Full data for these posts, in the same order
export async function fetchPosts(urls) {
  // An empty page needs no request
  if (urls.length === 0) {
    return [];
  }

  const response = await api.post("/api/fetch-posts", { urls });
  return response.data.posts;
}

// Returns counts: { added, alreadySaved, notFound, invalid }
export async function addPosts(urls) {
  const response = await api.post("/api/add-posts", { urls });
  return response.data;
}

// Returns { result, post }, where post is only sent when the media changed
export async function recheckPost(url) {
  const response = await api.post("/api/recheck-post", { url });
  return response.data;
}

export async function deletePost(url) {
  await api.post("/api/delete-post", { url });
}
