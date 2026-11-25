import { useState } from "react";
import { SubredditOption } from "@/components/subreddit-filter/SubredditOption";

// Thousands of rows make the menu slow, so more are added only as the list is scrolled near its end
const ROWS_PER_LOAD = 100;
const LOAD_MORE_DISTANCE = 300;

// The menu's scrolling list. `subreddits` is [{ name, count }], already searched and sorted
export function SubredditList({ subreddits, selectedSubreddits, onToggle }) {
  const [visibleCount, setVisibleCount] = useState(ROWS_PER_LOAD);

  function handleScroll(event) {
    const { scrollTop, clientHeight, scrollHeight } = event.currentTarget;
    const isNearEnd = scrollTop + clientHeight >= scrollHeight - LOAD_MORE_DISTANCE;

    if (isNearEnd && visibleCount < subreddits.length) {
      setVisibleCount(visibleCount + ROWS_PER_LOAD);
    }
  }

  return (
    <div className="max-h-[300px] overflow-y-auto p-1.5 pt-0.5" onScroll={handleScroll}>
      {subreddits.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No subreddits found.</p>}
      {subreddits.slice(0, visibleCount).map(({ name, count }) => (
        <SubredditOption
          count={count}
          key={name}
          name={name}
          onToggle={onToggle}
          selected={selectedSubreddits.includes(name)}
        />
      ))}
    </div>
  );
}
