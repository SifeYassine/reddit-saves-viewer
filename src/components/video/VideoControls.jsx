import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { ControlButton } from "@/components/video/ControlButton";
import { VolumeSlider } from "@/components/video/VolumeSlider";
import { formatTime } from "@/lib/media";

// The row of buttons under the timeline. It only displays what it's given and reports clicks:
// the player decides what each click does
export function VideoControls({
  isPlaying,
  isMuted,
  volume,
  currentTime,
  duration,
  speed,
  isFullscreen,
  onTogglePlay,
  onToggleMute,
  onVolumeChange,
  onCycleSpeed,
  onToggleFullscreen,
}) {
  return (
    <div className="video-controls mt-1 flex items-center gap-1.5">
      <div className="rounded-full bg-neutral-700/60 shadow-sm ring-1 ring-white/15 backdrop-blur-md">
        <ControlButton label={isPlaying ? "Pause" : "Play"} onClick={onTogglePlay} shortcut="K" tooltipAlign="start">
          {isPlaying ? (
            <Pause aria-hidden="true" className="size-5 fill-current" />
          ) : (
            <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" />
          )}
        </ControlButton>
      </div>

      <div className="video-volume group/volume flex shrink-0 items-center rounded-full bg-neutral-700/60 shadow-sm ring-1 ring-white/15 backdrop-blur-md">
        <ControlButton label={isMuted ? "Unmute" : "Mute"} onClick={onToggleMute} shortcut="M" tooltipAlign="start">
          {isMuted || volume === 0 ? (
            <VolumeX aria-hidden="true" className="size-5" />
          ) : (
            <Volume2 aria-hidden="true" className="size-5" />
          )}
        </ControlButton>
        <div className="w-0 overflow-hidden transition-[width] duration-200 focus-within:w-[4.375rem] group-hover/volume:w-[4.375rem]">
          <VolumeSlider onChange={onVolumeChange} value={isMuted ? 0 : volume} />
        </div>
      </div>

      <span className="video-time min-w-0 truncate rounded-full bg-neutral-700/60 px-3 py-2 text-xs font-medium leading-5 tabular-nums text-white shadow-sm ring-1 ring-white/15 backdrop-blur-md">
        {formatTime(currentTime)} / {formatTime(duration)}
      </span>

      <div className="flex-1" />

      <div className="flex shrink-0 items-center rounded-full bg-neutral-700/60 shadow-sm ring-1 ring-white/15 backdrop-blur-md">
        <ControlButton
          className="text-xs font-semibold tabular-nums"
          label={`Playback speed ${speed}x`}
          onClick={onCycleSpeed}
          tooltip="Playback speed"
          tooltipAlign="end"
        >
          {speed}x
        </ControlButton>
        <ControlButton
          label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          onClick={onToggleFullscreen}
          shortcut="F"
          tooltipAlign="end"
        >
          {isFullscreen ? (
            <Minimize aria-hidden="true" className="size-5" />
          ) : (
            <Maximize aria-hidden="true" className="size-5" />
          )}
        </ControlButton>
      </div>
    </div>
  );
}
