import { useState, useRef } from "react";
import { SeekPreview } from "@/components/video/SeekPreview";

// The hover preview's largest size, as a share of the player and in pixels
const PREVIEW_MAX_SHARE = 0.52;
const PREVIEW_MAX_WIDTH = 350;
const PREVIEW_MAX_HEIGHT = 260;
// Room for the preview's time label and the controls beneath it, so it never leaves the player
const PREVIEW_RESERVED_HEIGHT = 100;
const PREVIEW_EDGE_GAP = 8;

// How far `value` is along `max`, from 0 to 100
function toPercent(value, max) {
  if (max <= 0) {
    return 0;
  }

  return Math.min(100, (value / max) * 100);
}

// The largest preview that keeps the video's shape and fits in the player
function getPreviewSize(player, aspectRatio) {
  const maxWidth = Math.min(player.width * PREVIEW_MAX_SHARE, PREVIEW_MAX_WIDTH);
  const fittingHeight = Math.min(
    player.height * PREVIEW_MAX_SHARE,
    player.height - PREVIEW_RESERVED_HEIGHT,
    PREVIEW_MAX_HEIGHT,
  );
  const maxHeight = Math.max(0, fittingHeight);
  const width = Math.min(maxWidth, maxHeight * aspectRatio);

  return { width, height: width / aspectRatio };
}

// The seek bar: played and buffered parts, a hover highlight, and a frame preview over the hovered time
export function VideoTimeline({ currentTime, duration, buffered, onSeek, src, playerRef, aspectRatio }) {
  const trackRef = useRef(null);
  // While the mouse is over the bar: { x, time, previewLeft, previewSize }. Otherwise null
  const [hover, setHover] = useState(null);

  function handleMouseMove(event) {
    const track = trackRef.current.getBoundingClientRect();
    const player = playerRef.current.getBoundingClientRect();
    const x = Math.min(track.width, Math.max(0, event.clientX - track.left));
    const previewSize = getPreviewSize(player, aspectRatio);

    // Center the preview over the mouse, but keep it inside the player near either end
    const halfWidth = previewSize.width / 2 + PREVIEW_EDGE_GAP;
    const minLeft = player.left + halfWidth - track.left;
    const maxLeft = player.right - halfWidth - track.left;
    const previewLeft = Math.min(maxLeft, Math.max(minLeft, x));

    setHover({ x, time: (x / track.width) * duration, previewLeft, previewSize });
  }

  // The preview needs the video's length, which is unknown until it loads
  const showPreview = hover && duration > 0;

  return (
    <div
      className="group/timeline relative flex h-4 items-center"
      onMouseLeave={() => setHover(null)}
      onMouseMove={handleMouseMove}
      ref={trackRef}
    >
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-neutral-500/70 shadow-[0_0_2px_rgba(0,0,0,0.4)] transition-[height] duration-100 group-hover/timeline:h-1.5">
        <div
          className="absolute inset-y-0 left-0 bg-neutral-300/80"
          style={{ width: `${toPercent(buffered, duration)}%` }}
        />
        {hover && <div className="absolute inset-y-0 left-0 bg-neutral-200/90" style={{ width: hover.x }} />}
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ff0033] to-[#ff2d78]"
          style={{ width: `${toPercent(currentTime, duration)}%` }}
        />
      </div>

      <div
        className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full bg-[#ff0033] shadow transition-transform duration-100 group-hover/timeline:scale-125"
        style={{ left: `${toPercent(currentTime, duration)}%` }}
      />

      {showPreview && <SeekPreview left={hover.previewLeft} size={hover.previewSize} src={src} time={hover.time} />}

      {/* An invisible native range input keeps it draggable and keyboard accessible */}
      <input
        aria-label="Seek"
        className="absolute inset-0 w-full cursor-pointer opacity-0"
        max={duration}
        min={0}
        onChange={(event) => onSeek(Number(event.target.value))}
        step="any"
        type="range"
        value={currentTime}
      />
    </div>
  );
}
