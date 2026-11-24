import { useState } from "react";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { getPosterUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

// How different an image's shape can be from its frame and still fill it, cropping the edges
const FILL_TOLERANCE = 1.2;

function isCloseToFrame(imageRatio, frameRatio) {
  return Math.max(imageRatio / frameRatio, frameRatio / imageRatio) <= FILL_TOLERANCE;
}

// `frameRatio` is the shape of the fixed frame this sits in, like a carousel's. Without one, media sets its own height.
// `onImageRatio` is told an image's shape once it loads
export function MediaItem({ media, frameRatio, onImageRatio }) {
  const [imageRatio, setImageRatio] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  function handleLoad(event) {
    const { naturalWidth, naturalHeight } = event.currentTarget;

    // Some images, like SVGs, have no size of their own
    if (!naturalWidth || !naturalHeight) {
      return;
    }

    const ratio = naturalWidth / naturalHeight;
    setImageRatio(ratio);

    if (onImageRatio) {
      onImageRatio(ratio);
    }
  }

  if (media.type === "video") {
    return <VideoPlayer src={media.url} poster={getPosterUrl(media.url)} fill={Boolean(frameRatio)} />;
  }

  if (hasFailed) {
    return (
      <div
        className={cn(
          "flex w-full items-center justify-center bg-black text-sm text-white/60",
          frameRatio ? "h-full" : "aspect-video",
        )}
      >
        Image unavailable
      </div>
    );
  }

  const shouldFill = frameRatio && imageRatio && isCloseToFrame(imageRatio, frameRatio);

  return (
    <img
      src={media.url}
      alt="Post media"
      loading="lazy"
      draggable={false}
      className={cn("h-full w-full", shouldFill ? "object-cover" : "object-contain")}
      onLoad={handleLoad}
      onError={() => setHasFailed(true)}
    />
  );
}
