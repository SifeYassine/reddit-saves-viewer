// "2 / 5" in a carousel's top-right corner
export function SlideCounter({ current, count }) {
  return (
    <span className="pointer-events-none absolute right-2.5 top-2.5 z-10 rounded-full bg-neutral-700/60 px-2.5 py-1 text-xs font-medium tabular-nums text-white shadow-sm ring-1 ring-white/15 backdrop-blur-md">
      {current + 1} / {count}
    </span>
  );
}
