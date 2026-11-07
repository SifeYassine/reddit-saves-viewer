export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The post id in a Reddit link, like "1abc2de" in /r/sub/comments/1abc2de/title/. Null if there's none
export function getPostId(url) {
  const match = url.match(/\/comments\/([a-z0-9]+)/i);

  if (!match) {
    return null;
  }

  return match[1].toLowerCase();
}
