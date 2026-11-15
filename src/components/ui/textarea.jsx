import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-16 w-full rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground outline-none ring-1 ring-inset ring-white/10 transition-colors duration-150 placeholder:text-muted-foreground hover:bg-accent focus-visible:bg-secondary focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
