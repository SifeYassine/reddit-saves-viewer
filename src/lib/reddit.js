// Reddit stores profile posts in a hidden "u_name" subreddit, though its site shows them under /user/name.
// Returns the profile's name, or null for a regular subreddit
function getProfileName(subreddit) {
  if (!subreddit.startsWith("u_")) {
    return null;
  }

  return subreddit.slice(2);
}

// Like "r/aww", or "u/someone" for a profile
export function getCommunityLabel(subreddit) {
  const profileName = getProfileName(subreddit);

  if (profileName) {
    return `u/${profileName}`;
  }

  return `r/${subreddit}`;
}

export function getCommunityUrl(subreddit) {
  const profileName = getProfileName(subreddit);

  if (profileName) {
    return `https://www.reddit.com/user/${profileName}`;
  }

  return `https://www.reddit.com/r/${subreddit}`;
}
