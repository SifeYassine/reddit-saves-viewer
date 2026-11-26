import { useState } from "react";
import { ChevronDown, ListFilter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SubredditList } from "@/components/subreddit-filter/SubredditList";
import { SortToggle } from "@/components/subreddit-filter/SortToggle";
import { SelectedSubreddits } from "@/components/subreddit-filter/SelectedSubreddits";
import { getCommunityLabel } from "@/lib/reddit";
import { plural } from "@/lib/utils";

// A button that opens a searchable menu of subreddits, with the chosen ones listed under it.
// `subreddits` is [{ name, count }], sorted by name
export function SubredditFilter({ subreddits, selectedSubreddits, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name");

  // The subreddits matching the menu's search box, in the chosen order
  const query = search.trim().toLowerCase();
  const shownSubreddits = subreddits.filter((subreddit) => {
    const label = getCommunityLabel(subreddit.name).toLowerCase();
    return label.includes(query);
  });

  if (sortBy === "posts") {
    shownSubreddits.sort((a, b) => b.count - a.count);
  }

  function toggleSubreddit(name) {
    if (selectedSubreddits.includes(name)) {
      onChange(selectedSubreddits.filter((subreddit) => subreddit !== name));
    } else {
      onChange([...selectedSubreddits, name]);
    }
  }

  return (
    <div className="w-full space-y-3">
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger asChild>
          <Button
            aria-expanded={open}
            className="group w-full justify-between pl-4 pr-3 font-normal text-muted-foreground data-[state=open]:ring-1 data-[state=open]:ring-ring"
            role="combobox"
            variant="outline"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <ListFilter className="text-muted-foreground" />
              <span className="truncate">Filter by subreddit</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {selectedSubreddits.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-semibold tabular-nums text-background">
                  {selectedSubreddits.length}
                </span>
              )}
              <ChevronDown className="transition-transform duration-150 group-data-[state=open]:rotate-180" />
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="gap-0 overflow-hidden p-0"
          sideOffset={8}
          style={{ width: "var(--radix-popover-trigger-width)" }}
        >
          <div className="p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search subreddits"
                className="h-9 pl-9"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search subreddits..."
                value={search}
              />
            </div>
          </div>

          <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pb-1.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="tabular-nums">{plural(shownSubreddits.length, "subreddit")}</span>
              {selectedSubreddits.length > 0 && (
                <button
                  className="rounded-sm transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  onClick={() => onChange([])}
                  type="button"
                >
                  Clear all
                </button>
              )}
            </div>
            <SortToggle onChange={setSortBy} value={sortBy} />
          </div>

          {/* A new search or order gives a fresh list, back at the top */}
          <SubredditList
            key={`${sortBy} ${query}`}
            onToggle={toggleSubreddit}
            selectedSubreddits={selectedSubreddits}
            subreddits={shownSubreddits}
          />
        </PopoverContent>
      </Popover>

      {selectedSubreddits.length > 0 && (
        <SelectedSubreddits
          onClear={() => onChange([])}
          onRemove={toggleSubreddit}
          selectedSubreddits={selectedSubreddits}
          subreddits={subreddits}
        />
      )}
    </div>
  );
}
