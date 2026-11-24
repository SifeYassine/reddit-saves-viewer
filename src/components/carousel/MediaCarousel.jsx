import { useState, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { MediaItem } from "@/components/MediaItem";
import { CarouselArrow } from "@/components/carousel/CarouselArrow";
import { CarouselDots } from "@/components/carousel/CarouselDots";
import { SlideCounter } from "@/components/carousel/SlideCounter";

// Beyond this many slides dots stop being useful, so only the counter is shown
const MAX_DOTS = 10;
// The frame's shape (width / height) until the first image loads, and its limits after
const DEFAULT_RATIO = 1;
const VIDEO_RATIO = 16 / 9;
const MIN_RATIO = 0.5;
const MAX_RATIO = 2.2;

// Embla asks this before starting a swipe, passing its API first (not needed here) and then the event.
// Dragging a video's timeline or volume must not swipe
function canSwipe(_carousel, event) {
  const isOnVideoControls = event.target.closest("[data-video-controls]");
  return !isOnVideoControls;
}

// A post's images and videos, one slide at a time. Uses Embla for swiping
export function MediaCarousel({ mediaItems }) {
  // `viewportRef` goes on the element Embla scrolls. `carousel` is Embla's API, once it's ready
  const [viewportRef, carousel] = useEmblaCarousel({ watchDrag: canSwipe });
  const [current, setCurrent] = useState(0);
  // The first slide decides the frame's shape, so it always fills it
  const [frameRatio, setFrameRatio] = useState(mediaItems[0].type === "video" ? VIDEO_RATIO : DEFAULT_RATIO);

  const isLastSlide = current === mediaItems.length - 1;
  // A video's own controls sit where the dots would, so the dots step aside on video slides
  const showDots = mediaItems.length <= MAX_DOTS && mediaItems[current].type !== "video";

  // Embla calls this after every slide change, whether from a swipe, an arrow, or a dot
  function handleSelect() {
    setCurrent(carousel.selectedScrollSnap());

    // Pause any video left playing on the other slides
    const videos = carousel.rootNode().querySelectorAll("video");
    videos.forEach((video) => video.pause());
  }

  // Keep the frame from getting too tall or too wide
  function handleFirstImageRatio(ratio) {
    setFrameRatio(Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio)));
  }

  // A focused video handles its own arrow keys and stops them, so these only reach here otherwise
  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      carousel.scrollPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      carousel.scrollNext();
    }
  }

  // Embla's API is ready after the first render. Listen for slide changes from then on
  useEffect(() => {
    if (!carousel) {
      return undefined;
    }

    carousel.on("select", handleSelect);
    return () => carousel.off("select", handleSelect);
  }, [carousel]);

  return (
    <div
      aria-roledescription="carousel"
      className="group/carousel relative overflow-hidden rounded-xl bg-black"
      onKeyDown={handleKeyDown}
      role="region"
      style={{ aspectRatio: frameRatio }}
    >
      <div className="h-full overflow-hidden" ref={viewportRef}>
        <div className="flex h-full">
          {mediaItems.map((media, index) => (
            <div
              aria-roledescription="slide"
              className="h-full min-w-0 shrink-0 grow-0 basis-full"
              key={media.url}
              role="group"
            >
              <MediaItem
                frameRatio={frameRatio}
                media={media}
                onImageRatio={index === 0 ? handleFirstImageRatio : undefined}
              />
            </div>
          ))}
        </div>
      </div>

      <CarouselArrow direction="previous" disabled={current === 0} onClick={() => carousel.scrollPrev()} />
      <CarouselArrow direction="next" disabled={isLastSlide} onClick={() => carousel.scrollNext()} />
      <SlideCounter count={mediaItems.length} current={current} />
      {showDots && (
        <CarouselDots current={current} mediaItems={mediaItems} onSelect={(index) => carousel.scrollTo(index)} />
      )}
    </div>
  );
}
