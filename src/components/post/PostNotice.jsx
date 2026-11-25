import { Button } from "@/components/ui/button";

// A line under a post after an action, like a recheck's result. `canDelete` adds a "Delete post" link
export function PostNotice({ text, canDelete, onDelete }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary px-3.5 py-2 text-xs text-muted-foreground ring-1 ring-inset ring-white/10">
      <span>{text}</span>
      {canDelete && (
        <Button className="h-auto px-0 text-xs text-red-400" onClick={onDelete} variant="link">
          Delete post
        </Button>
      )}
    </div>
  );
}
