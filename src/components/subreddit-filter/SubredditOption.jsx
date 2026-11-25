import { Check } from "lucide-react";
import { getCommunityLabel } from "@/lib/reddit";
import { cn } from "@/lib/utils";

// One row in the menu: a round checkbox, the subreddit's name, and its post count
export function SubredditOption({ name, count, selected, onToggle }) {
  return (
    <button
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
        selected ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
      onClick={() => onToggle(name)}
      type="button"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            "flex size-4 shrink-0 items-center justify-center rounded-full transition-colors duration-150",
            selected ? "bg-foreground text-background" : "ring-1 ring-inset ring-white/25",
          )}
        >
          {selected && <Check className="size-3" strokeWidth={3} />}
        </span>
        <span className="truncate">{getCommunityLabel(name)}</span>
      </span>
      <span className="shrink-0 text-xs font-normal tabular-nums text-muted-foreground">{count.toLocaleString()}</span>
    </button>
  );
}
