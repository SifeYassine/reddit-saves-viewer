import { cn } from "@/lib/utils";

// A round control with a tooltip above it. `tooltip` defaults to the label
export function ControlButton({ label, shortcut, tooltip = label, tooltipAlign = "center", className, onClick, children }) {
  return (
    <div className="group/button relative shrink-0">
      <button
        aria-label={label}
        className={cn(
          "flex size-9 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-white/20 focus-visible:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
          className,
        )}
        onClick={onClick}
        type="button"
      >
        {children}
      </button>

      <div
        className={cn(
          "pointer-events-none absolute bottom-full z-30 mb-2 flex items-center gap-2 whitespace-nowrap rounded-md bg-neutral-800/90 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/button:opacity-100",
          tooltipAlign === "start" && "left-0",
          tooltipAlign === "center" && "left-1/2 -translate-x-1/2",
          tooltipAlign === "end" && "right-0",
        )}
      >
        {tooltip}
        {shortcut && (
          <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-sans text-[10px] leading-none">{shortcut}</kbd>
        )}
      </div>
    </div>
  );
}
