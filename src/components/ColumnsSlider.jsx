import { Slider } from "@/components/ui/slider";
import { MIN_COLUMNS, MAX_COLUMNS } from "@/config";

// Sets how many columns the feed shows on wide screens
export function ColumnsSlider({ columns, onColumnsChange }) {
  // The slider supports several thumbs, so it works with a list of values. This one has a single thumb
  function handleValueChange(values) {
    onColumnsChange(values[0]);
  }

  return (
    <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
      <span>Columns</span>
      <Slider
        aria-label="Columns"
        className="w-20"
        max={MAX_COLUMNS}
        min={MIN_COLUMNS}
        onValueChange={handleValueChange}
        step={1}
        value={[columns]}
      />
      <span className="w-2 font-medium tabular-nums text-foreground">{columns}</span>
    </div>
  );
}
