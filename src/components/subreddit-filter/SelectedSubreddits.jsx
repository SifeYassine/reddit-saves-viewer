import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCommunityLabel } from "@/lib/reddit";

// The chosen subreddits under the filter button, each with its post count and a remove button.
// `subreddits` is every subreddit as [{ name, count }], to look up the counts
export function SelectedSubreddits({ subreddits, selectedSubreddits, onRemove, onClear }) {
  function getPostCount(name) {
    const subreddit = subreddits.find((item) => item.name === name);
    return subreddit ? subreddit.count : 0;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selectedSubreddits.map((name) => (
        <Badge className="gap-1.5 pr-1.5" key={name} variant="secondary">
          {getCommunityLabel(name)}
          <span className="font-normal tabular-nums text-muted-foreground">{getPostCount(name).toLocaleString()}</span>
          <button
            aria-label={`Remove ${getCommunityLabel(name)}`}
            className="flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            onClick={() => onRemove(name)}
            type="button"
          >
            <X size={12} />
          </button>
        </Badge>
      ))}
      <Button className="h-auto px-1 text-xs" onClick={onClear} variant="link">
        Clear all
      </Button>
    </div>
  );
}
