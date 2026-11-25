import { cn } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "name", label: "Name" },
  { value: "posts", label: "Most posts" },
];

// Two small buttons that pick the menu's order: by name or by most posts
export function SortToggle({ value, onChange }) {
  return (
    <div
      aria-label="Sort subreddits"
      className="flex items-center gap-0.5 rounded-full bg-secondary p-0.5 ring-1 ring-inset ring-white/10"
      role="radiogroup"
    >
      {SORT_OPTIONS.map((option) => (
        <button
          aria-checked={value === option.value}
          className={cn(
            "rounded-full px-2.5 py-0.5 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
            value === option.value ? "bg-accent text-foreground" : "hover:text-foreground",
          )}
          key={option.value}
          onClick={() => onChange(option.value)}
          role="radio"
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
