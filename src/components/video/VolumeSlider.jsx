// `value` goes from 0 to 1. A native range input sits invisibly on top, so dragging and the keyboard just work
export function VolumeSlider({ value, onChange }) {
  const percent = value * 100;

  return (
    <div className="relative ml-0.5 mr-3 flex h-9 w-14 items-center">
      <div className="relative h-1 w-full rounded-full bg-white/35">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${percent}%` }} />
      </div>
      <div
        className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full bg-white shadow"
        style={{ left: `clamp(6px, ${percent}%, calc(100% - 6px))` }}
      />
      <input
        aria-label="Volume"
        className="absolute inset-0 w-full cursor-pointer opacity-0"
        max={1}
        min={0}
        onChange={(event) => onChange(Number(event.target.value))}
        step={0.05}
        type="range"
        value={value}
      />
    </div>
  );
}
