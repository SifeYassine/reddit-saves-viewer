import { useState } from "react";
import { BookOpen, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/SearchBar";
import { SubredditFilter } from "@/components/subreddit-filter/SubredditFilter";
import { AddPostsDialog } from "@/components/AddPostsDialog";
import { plural } from "@/lib/utils";

// The title, a line of stats, the add and filter buttons, and the search and subreddit filters
export function Header({
  isLoading,
  matchCount,
  totalCount,
  searchQuery,
  subreddits,
  selectedSubreddits,
  onSearchChange,
  onSubredditsChange,
  onPostsAdded,
}) {
  const [showFilters, setShowFilters] = useState(true);

  let stats = `${matchCount.toLocaleString()} of ${totalCount.toLocaleString()} posts`;

  if (selectedSubreddits.length > 0) {
    stats += ` • Filtered by ${plural(selectedSubreddits.length, "subreddit")}`;
  }

  if (searchQuery) {
    stats += ` • Searching for "${searchQuery}"`;
  }

  return (
    <header className="border-b border-border bg-background">
      <div className="container mx-auto flex flex-col gap-6 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">Reddit Saves</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen size={16} />
              {isLoading ? "Loading..." : stats}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <AddPostsDialog onAdded={onPostsAdded} />
            <Button className="gap-2" onClick={() => setShowFilters(!showFilters)} size="sm" variant="outline">
              <Filter size={16} />
              {showFilters ? "Hide" : "Show"} Filters
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="grid animate-fade-in grid-cols-1 items-start gap-4 md:grid-cols-2">
            <SearchBar onChange={onSearchChange} value={searchQuery} />
            <SubredditFilter
              onChange={onSubredditsChange}
              selectedSubreddits={selectedSubreddits}
              subreddits={subreddits}
            />
          </div>
        )}
      </div>
    </header>
  );
}
