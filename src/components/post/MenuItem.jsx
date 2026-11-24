import { cn } from "@/lib/utils";

// One row in the post menu: an icon and a label
export function MenuItem({ className, onClick, children }) {
  return (
    <button
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
        className,
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
