// The HTTP client the server uses for outside requests.
// It never throws on a status code: each caller checks the status itself
import axios from "axios";

export const http = axios.create({
  headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) reddit-saves-browser" },
  timeout: 15000,
  validateStatus: () => true,
});
