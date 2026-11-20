import { useRef, useEffect } from "react";
import { formatTime } from "@/lib/media";

// A frame from the video, shown above the timeline while hovering it.
// It uses its own video element so hovering never moves the real playback position
export function SeekPreview({ src, time, size, left }) {
  const videoRef = useRef(null);
  // One seek at a time: when it finishes, the next one starts from the latest hovered time
  const isSeekingRef = useRef(false);

  function seekToTime() {
    const video = videoRef.current;

    // Not ready yet, or busy: the loadedmetadata or seeked event calls this again
    if (isSeekingRef.current || video.readyState < 1) {
      return;
    }

    if (Math.abs(video.currentTime - time) > 0.1) {
      isSeekingRef.current = true;
      video.currentTime = time;
    }
  }

  function handleSeeked() {
    isSeekingRef.current = false;
    seekToTime();
  }

  // Seek again whenever the hovered time changes
  useEffect(() => {
    seekToTime();
  }, [time]);

  return (
    <div
      className="pointer-events-none absolute bottom-full z-20 mb-1.5 flex -translate-x-1/2 flex-col items-center gap-2"
      style={{ left }}
    >
      <div
        className="overflow-hidden rounded-lg bg-black shadow-2xl ring-2 ring-white"
        style={{ width: size.width, height: size.height }}
      >
        <video
          className="h-full w-full object-contain"
          muted
          onLoadedMetadata={seekToTime}
          onSeeked={handleSeeked}
          playsInline
          preload="metadata"
          ref={videoRef}
          src={src}
        />
      </div>
      <span className="rounded-full bg-neutral-700/60 shadow-sm ring-1 ring-white/15 backdrop-blur-md px-2.5 py-1 text-xs font-medium tabular-nums text-white">
        {formatTime(time)}
      </span>
    </div>
  );
}
