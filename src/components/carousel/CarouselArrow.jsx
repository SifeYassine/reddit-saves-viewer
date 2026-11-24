import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// The previous or next button on a carousel's side. Shown while hovering the carousel
export function CarouselArrow({ direction, disabled, onClick }) {
  const isPrevious = direction === "previous";

  return (
    <button
      aria-label={isPrevious ? "Previous slide" : "Next slide"}
      className={cn(
        "absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-neutral-700/60 text-white opacity-0 shadow-sm ring-1 ring-white/15 backdrop-blur-md transition-[opacity,background-color] duration-150 hover:bg-neutral-600/80 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white group-hover/carousel:opacity-100",
        isPrevious ? "left-2.5" : "right-2.5",
        disabled && "invisible",
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {isPrevious ? (
        <ChevronLeft aria-hidden="true" className="size-5" />
      ) : (
        <ChevronRight aria-hidden="true" className="size-5" />
      )}
    </button>
  );
}
