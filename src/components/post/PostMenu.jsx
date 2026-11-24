import { useState } from "react";
import { MoreHorizontal, RefreshCw, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { MenuItem } from "@/components/post/MenuItem";

// The "..." menu on a post card
export function PostMenu({ canRecheck, isBusy, onRecheck, onDelete }) {
  const [open, setOpen] = useState(false);

  // Each item closes the menu, then runs its action
  function handleRecheckClick() {
    setOpen(false);
    onRecheck();
  }

  function handleDeleteClick() {
    setOpen(false);
    onDelete();
  }

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          aria-label="Post actions"
          className="-mr-2 -mt-1 h-8 w-8 shrink-0"
          disabled={isBusy}
          size="icon"
          variant="ghost"
        >
          <MoreHorizontal />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-44 gap-0.5 p-1.5">
        {canRecheck && (
          <MenuItem onClick={handleRecheckClick}>
            <RefreshCw className="size-4 text-muted-foreground" />
            Recheck media
          </MenuItem>
        )}
        <MenuItem className="text-red-400" onClick={handleDeleteClick}>
          <Trash2 className="size-4" />
          Delete post
        </MenuItem>
      </PopoverContent>
    </Popover>
  );
}
