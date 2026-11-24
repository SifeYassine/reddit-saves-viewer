import { cn } from "@/lib/utils";

// One dot per slide at the bottom of a carousel. The current slide's dot is larger
export function CarouselDots({ mediaItems, current, onSelect }) {
  return (
    <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-neutral-700/60 px-1.5 py-1 shadow-sm ring-1 ring-white/15 backdrop-blur-md">
      {mediaItems.map((media, index) => (
        <button
          aria-current={index === current}
          aria-label={`Go to slide ${index + 1}`}
          className="flex size-4 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          key={media.url}
          onClick={() => onSelect(index)}
          type="button"
        >
          <span
            className={cn(
              "rounded-full transition-all duration-150",
              index === current ? "size-2 bg-white" : "size-1.5 bg-white/55",
            )}
          />
        </button>
      ))}
    </div>
  );
}
