import { NewTabLink } from "@/components/post/NewTabLink";
import { getCommunityLabel, getCommunityUrl } from "@/lib/reddit";

// "u/author · r/subreddit" under a post's title, each linking to Reddit
export function PostByline({ author, subreddit }) {
  const authorLabel = `u/${author}`;
  const communityLabel = getCommunityLabel(subreddit);

  return (
    <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
      <NewTabLink
        className="font-medium transition-colors duration-150 hover:text-foreground"
        href={`https://www.reddit.com/user/${author}`}
      >
        {authorLabel}
      </NewTabLink>
      {/* A post on someone's own profile would otherwise name them twice */}
      {communityLabel !== authorLabel && (
        <>
          <span>·</span>
          <NewTabLink
            className="font-medium transition-colors duration-150 hover:text-foreground"
            href={getCommunityUrl(subreddit)}
          >
            {communityLabel}
          </NewTabLink>
        </>
      )}
    </div>
  );
}
