import * as React from "react";
import { Slider as SliderPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

function Slider({ className, ...props }) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        "relative flex w-full cursor-pointer touch-none select-none items-center data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-1 w-full grow overflow-hidden rounded-full bg-accent"
      >
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        className="relative block size-3.5 shrink-0 cursor-pointer rounded-full bg-white shadow transition-shadow duration-150 after:absolute after:-inset-2 hover:ring-4 hover:ring-white/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/25"
      />
    </SliderPrimitive.Root>
  );
}

export { Slider };
