import { Play, RotateCcw } from "lucide-react";

// The thumbnail and big play button, shown before playback and again (as replay) at the end.
// `poster` is optional
export function VideoCover({ poster, hasEnded, onPlay, onPosterLoad, onPosterError }) {
  return (
    <button
      aria-label={hasEnded ? "Replay video" : "Play video"}
      className="group/cover absolute inset-0 flex items-center justify-center focus-visible:outline-none"
      onClick={onPlay}
      type="button"
    >
      {poster && (
        <img
          alt=""
          className="absolute inset-0 h-full w-full object-contain"
          loading="lazy"
          onError={onPosterError}
          onLoad={onPosterLoad}
          src={poster}
        />
      )}
      <span className="relative flex size-16 items-center justify-center rounded-full bg-neutral-700/60 text-white shadow-sm ring-1 ring-white/15 backdrop-blur-md transition-all duration-200 group-hover/cover:scale-105 group-hover/cover:bg-neutral-700/80 group-focus-visible/cover:ring-2 group-focus-visible/cover:ring-white">
        {hasEnded ? (
          <RotateCcw aria-hidden="true" className="size-6" />
        ) : (
          <Play aria-hidden="true" className="ml-1 size-7 fill-current" />
        )}
      </span>
    </button>
  );
}
