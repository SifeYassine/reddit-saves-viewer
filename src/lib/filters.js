import Fuse from "fuse.js";

// Fuzzy matching: tolerates typos, and matches anywhere in the text
const FUZZY_OPTIONS = { threshold: 0.3, ignoreLocation: true };

// The items that fuzzy-match `text`, best match first.
// `keys` names the fields to search in objects, and is empty for a list of plain strings
function fuzzySearch(items, text, keys) {
  const fuse = new Fuse(items, { ...FUZZY_OPTIONS, keys });
  const matches = fuse.search(text);

  return matches.map((match) => match.item);
}

// Splits a search into its parts. A search is title words, and can start with a name to match:
//   "cute cats"         -> { field: null, name: "", words: "cute cats" }
//   "r:aww cute cats"   -> { field: "subreddit", name: "aww", words: "cute cats" }
//   "u:someone"         -> { field: "author", name: "someone", words: "" }
function parseSearch(query) {
  const text = query.trim();
  const firstSpace = text.search(/\s/);
  const firstWord = firstSpace === -1 ? text : text.slice(0, firstSpace);
  const rest = firstSpace === -1 ? "" : text.slice(firstSpace).trim();
  const prefix = firstWord.slice(0, 2).toLowerCase();
  const name = firstWord.slice(2);

  if (prefix === "r:" && name) {
    return { field: "subreddit", name, words: rest };
  }

  if (prefix === "u:" && name) {
    return { field: "author", name, words: rest };
  }

  return { field: null, name: "", words: text };
}

// Each subreddit with its post count, sorted by name
export function countSubreddits(rows) {
  const counts = new Map();

  rows.forEach((row) => {
    const count = counts.get(row.subreddit) || 0;
    counts.set(row.subreddit, count + 1);
  });

  const subreddits = Array.from(counts, ([name, count]) => ({ name, count }));
  subreddits.sort((a, b) => a.name.localeCompare(b.name));

  return subreddits;
}

// The rows in the selected subreddits (all of them if none is selected) that match the search
export function filterRows(rows, query, selectedSubreddits) {
  const search = parseSearch(query);
  let result = rows;

  if (selectedSubreddits.length > 0) {
    result = result.filter((row) => selectedSubreddits.includes(row.subreddit));
  }

  if (search.field) {
    // Fuzzy-match the name against each unique subreddit or author once, which is much faster
    // than matching it against every post, then keep the posts with a matching name
    const names = new Set(result.map((row) => row[search.field]));
    const matchedNames = new Set(fuzzySearch([...names], search.name, []));

    result = result.filter((row) => matchedNames.has(row[search.field]));
  }

  if (search.words) {
    result = fuzzySearch(result, search.words, ["title"]);
  }

  return result;
}
