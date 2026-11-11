// Turns a post's raw links (like a Redgifs page) into checked files ({ url, type }) and a media status:
// available, pending (a host didn't answer), unavailable (gone), or none (no media).
// Each link gives an outcome, { status, links }. A dead link falls back to Reddit's copy (preview_url)
import { http } from "./http.js";

// Network errors that won't fix themselves, like a domain that no longer exists
const PERMANENT_ERRORS = ["ENOTFOUND", "ERR_INVALID_URL", "ERR_TLS_CERT_ALTNAME_INVALID", "CERT_HAS_EXPIRED"];

// Private network addresses, like 192.168.1.1
const LOCAL_ADDRESS = /^(127|10|0|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))\./;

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
