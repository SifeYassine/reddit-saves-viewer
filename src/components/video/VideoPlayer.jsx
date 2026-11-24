import { useState, useRef, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { VideoCover } from "@/components/video/VideoCover";
import { VideoTimeline } from "@/components/video/VideoTimeline";
import { VideoControls } from "@/components/video/VideoControls";
import { cn } from "@/lib/utils";

const SPEEDS = [1, 1.25, 1.5, 2];
const HIDE_CONTROLS_DELAY = 2500;
const DEFAULT_ASPECT_RATIO = 16 / 9;
// Seconds skipped by the left and right keys, and volume changed by the up and down keys
const SEEK_STEP = 5;
const VOLUME_STEP = 0.1;

// A video with custom controls. It starts muted.
// `fill` makes the player take its parent's shape, for slides in a carousel, instead of the video's own.
//
// How it works: the buttons act on the <video> element directly (play, pause, seek, volume).
// The video then fires events (play, pause, timeupdate, ...), and those handlers update the state
// the controls display. So the <video> is the single source of truth, and the state only mirrors it.
export function VideoPlayer({ src, poster, fill = false }) {
  const playerRef = useRef(null);
  const videoRef = useRef(null);
  const hideTimerRef = useRef(null);

  // "ready" before the first play, then "playing", "paused", or "ended"
  const [status, setStatus] = useState("ready");
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isControlsVisible, setIsControlsVisible] = useState(true);
  const [aspectRatio, setAspectRatio] = useState(DEFAULT_ASPECT_RATIO);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(true);
  const [speed, setSpeed] = useState(1);

  const isPlaying = status === "playing";
  // The thumbnail and big play button, shown before playback and again at the end
  const showCover = status === "ready" || status === "ended";
  // With a thumbnail nothing is downloaded until play. Without one, load just enough to show the first frame
  const hasPoster = Boolean(poster) && !posterFailed;

  // ---- Controls: they act on the video ----

  // Show the controls, then hide them again after a while if the video is playing
  function showControls() {
    setIsControlsVisible(true);
    clearTimeout(hideTimerRef.current);

    hideTimerRef.current = setTimeout(() => {
      // The video may be gone by then, replaced by the error message
      if (videoRef.current && !videoRef.current.paused) {
        setIsControlsVisible(false);
      }
    }, HIDE_CONTROLS_DELAY);
  }

  function togglePlay() {
    const video = videoRef.current;

    if (video.paused) {
      // Play fails harmlessly when the browser blocks it
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function toggleMute() {
    videoRef.current.muted = !videoRef.current.muted;
  }

  function changeVolume(newVolume) {
    videoRef.current.volume = newVolume;
    videoRef.current.muted = newVolume === 0;
  }

  function seek(time) {
    videoRef.current.currentTime = time;
    // Move the timeline now, instead of waiting for the next timeupdate event
    setCurrentTime(time);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      playerRef.current.requestFullscreen();
    }
  }

  function cycleSpeed() {
    const nextIndex = (SPEEDS.indexOf(speed) + 1) % SPEEDS.length;
    const nextSpeed = SPEEDS[nextIndex];

    videoRef.current.playbackRate = nextSpeed;
    setSpeed(nextSpeed);
  }

  // ---- Keyboard and mouse ----

  function handleKeyDown(event) {
    const video = videoRef.current;
    // Volume steps are rounded so they land on clean values like 0.7
    const louder = Math.min(1, Math.round((video.volume + VOLUME_STEP) * 10) / 10);
    const quieter = Math.max(0, Math.round((video.volume - VOLUME_STEP) * 10) / 10);

    switch (event.key) {
      case " ":
      case "k":
        togglePlay();
        break;
      case "m":
        toggleMute();
        break;
      case "f":
        toggleFullscreen();
        break;
      case "ArrowLeft":
        seek(Math.max(0, video.currentTime - SEEK_STEP));
        break;
      case "ArrowRight":
        seek(Math.min(video.duration || 0, video.currentTime + SEEK_STEP));
        break;
      case "ArrowUp":
        changeVolume(louder);
        break;
      case "ArrowDown":
        changeVolume(quieter);
        break;
      default:
        // Any other key keeps its usual behavior
        return;
    }

    // Keep the key from also scrolling the page or moving a surrounding carousel
    event.preventDefault();
    event.stopPropagation();
    showControls();
  }

  function handleMouseLeave() {
    if (isPlaying) {
      clearTimeout(hideTimerRef.current);
      setIsControlsVisible(false);
    }
  }

  // ---- Video events: they update what the controls show ----

  function handlePlay() {
    setStatus("playing");
    showControls();
  }

  function handlePause() {
    setStatus("paused");
    setIsControlsVisible(true);
    clearTimeout(hideTimerRef.current);
  }

  // Fires after pause when the video reaches its end
  function handleEnded() {
    setStatus("ended");
    setIsControlsVisible(true);
  }

  function handleLoadedMetadata(event) {
    const video = event.currentTarget;

    setDuration(video.duration || 0);

    if (video.videoWidth && video.videoHeight) {
      setAspectRatio(video.videoWidth / video.videoHeight);
    }
  }

  function handleDurationChange(event) {
    setDuration(event.currentTarget.duration || 0);
  }

  function handleTimeUpdate(event) {
    setCurrentTime(event.currentTarget.currentTime);
  }

  function handleVolumeChange(event) {
    setVolume(event.currentTarget.volume);
    setIsMuted(event.currentTarget.muted);
  }

  // How far the video has downloaded, shown as a lighter bar on the timeline
  function handleProgress(event) {
    const ranges = event.currentTarget.buffered;

    if (ranges.length > 0) {
      setBuffered(ranges.end(ranges.length - 1));
    }
  }

  // The thumbnail sets the player's shape until the video's own size is known
  function handlePosterLoad(event) {
    const image = event.currentTarget;

    if (image.naturalWidth && image.naturalHeight && status === "ready") {
      setAspectRatio(image.naturalWidth / image.naturalHeight);
    }
  }

  function handleFullscreenChange() {
    setIsFullscreen(document.fullscreenElement === playerRef.current);
  }

  // Fullscreen can also be left with Esc, so listen for the change itself
  useEffect(() => {
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (hasError) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-black text-sm text-white/60"
        style={{ aspectRatio: DEFAULT_ASPECT_RATIO }}
      >
        Video unavailable
      </div>
    );
  }

  return (
    <div
      aria-label="Video player"
      className={cn(
        "group/player relative w-full overflow-hidden bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white",
        !isFullscreen && (fill ? "h-full" : "max-h-[75vh] rounded-xl"),
      )}
      onKeyDown={handleKeyDown}
      onMouseLeave={handleMouseLeave}
      onMouseMove={showControls}
      ref={playerRef}
      role="region"
      style={isFullscreen || fill ? undefined : { aspectRatio }}
      tabIndex={0}
    >
      <video
        className="absolute inset-0 h-full w-full object-contain"
        muted
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onDurationChange={handleDurationChange}
        onEnded={handleEnded}
        onError={() => setHasError(true)}
        onLoadedMetadata={handleLoadedMetadata}
        onPause={handlePause}
        onPlay={handlePlay}
        onPlaying={() => setIsBuffering(false)}
        onProgress={handleProgress}
        onTimeUpdate={handleTimeUpdate}
        onVolumeChange={handleVolumeChange}
        onWaiting={() => setIsBuffering(true)}
        playsInline
        preload={hasPoster ? "none" : "metadata"}
        ref={videoRef}
        src={hasPoster ? src : `${src}#t=0.1`}
      />

      {showCover && (
        <VideoCover
          hasEnded={status === "ended"}
          onPlay={togglePlay}
          onPosterError={() => setPosterFailed(true)}
          onPosterLoad={handlePosterLoad}
          poster={hasPoster ? poster : null}
        />
      )}

      {isBuffering && isPlaying && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 aria-hidden="true" className="size-10 animate-spin text-white drop-shadow-lg" />
        </div>
      )}

      {!showCover && (
        // data-video-controls tells a surrounding carousel not to swipe when dragging here
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent px-3 pb-2.5 pt-14 transition-opacity duration-200",
            isControlsVisible ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          data-video-controls
        >
          <VideoTimeline
            aspectRatio={aspectRatio}
            buffered={buffered}
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
            playerRef={playerRef}
            src={src}
          />

          <VideoControls
            currentTime={currentTime}
            duration={duration}
            isFullscreen={isFullscreen}
            isMuted={isMuted}
            isPlaying={isPlaying}
            onCycleSpeed={cycleSpeed}
            onToggleFullscreen={toggleFullscreen}
            onToggleMute={toggleMute}
            onTogglePlay={togglePlay}
            onVolumeChange={changeVolume}
            speed={speed}
            volume={volume}
          />
        </div>
      )}
    </div>
  );
}
