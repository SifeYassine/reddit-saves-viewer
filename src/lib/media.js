// Redgifs publishes a thumbnail beside each video. Other hosts have no predictable one
export function getPosterUrl(url) {
  return url.includes("media.redgifs.com") ? url.replace(/\.mp4$/i, "-poster.jpg") : undefined;
}

// Like "1:05", or "1:02:05" past an hour
export function formatTime(time) {
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  const hours = Math.floor(safeTime / 3600);
  const minutes = Math.floor((safeTime % 3600) / 60);
  const seconds = String(Math.floor(safeTime % 60)).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`;
  }

  return `${minutes}:${seconds}`;
}
