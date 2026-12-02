import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SEARCH_DELAY } from "@/config";
import { Search, X } from "lucide-react";

// Shows typing right away, but only searches once typing pauses
export function SearchBar({ value, onChange }) {
  const [text, setText] = useState(value);
  const timer = useRef(null);

  function handleChange(event) {
    const query = event.target.value;

    setText(query);
    clearTimeout(timer.current);

    // Typing that ends where it started, like a letter typed then deleted, changes nothing
    if (query !== value) {
      timer.current = setTimeout(() => onChange(query), SEARCH_DELAY);
    }
  }

  function handleClear() {
    clearTimeout(timer.current);
    setText("");
    onChange("");
  }

  return (
    <div className="relative w-full">
      <Search
        className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-muted-foreground pointer-events-none"
        size={16}
      />
      <Input
        type="text"
        value={text}
        onChange={handleChange}
        placeholder="Search titles, or r:subreddit / u:author..."
        className="pl-10 pr-11"
      />

      {text && (
        <Button
          aria-label="Clear search"
          variant="ghost"
          size="icon"
          className="absolute right-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
          onClick={handleClear}
        >
          <X size={14} />
        </Button>
      )}
    </div>
  );
}
