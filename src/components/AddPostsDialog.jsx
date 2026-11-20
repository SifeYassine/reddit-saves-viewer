import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addPosts } from "@/lib/api";
import { plural } from "@/lib/utils";
import { Loader2, Plus } from "lucide-react";

// The server's counts in words, like "3 added · 1 already saved".
// "added" is always shown, the rest only when not zero
function formatResult(result) {
  const parts = [`${result.added} added`];

  if (result.alreadySaved > 0) {
    parts.push(`${result.alreadySaved} already saved`);
  }

  if (result.notFound > 0) {
    parts.push(`${result.notFound} couldn't be found`);
  }

  if (result.invalid > 0) {
    parts.push(`${result.invalid} not Reddit post links`);
  }

  return parts.join(" · ");
}

export function AddPostsDialog({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState("");

  // Links can be pasted one per line, or separated by spaces or commas
  const urls = text.split(/[\s,]+/).filter(Boolean);
  const addLabel = urls.length > 0 ? `Add ${plural(urls.length, "post")}` : "Add posts";

  async function handleAdd() {
    setIsAdding(true);
    setMessage("");

    try {
      const result = await addPosts(urls);

      setMessage(formatResult(result));
      setText("");

      if (result.added > 0) {
        onAdded();
      }
    } catch (err) {
      setMessage(`Couldn't add the posts: ${err.message}`);
    }

    setIsAdding(false);
  }

  function handleOpenChange(isOpen) {
    setOpen(isOpen);
    setMessage("");
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Plus size={16} />
          Add Posts
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add posts</DialogTitle>
          <DialogDescription>
            Paste Reddit post links, one per line. They're fetched, saved, and placed by date.
          </DialogDescription>
        </DialogHeader>

        <Textarea
          aria-label="Reddit post links"
          className="min-h-40 font-mono text-xs"
          disabled={isAdding}
          onChange={(event) => setText(event.target.value)}
          placeholder="https://www.reddit.com/r/.../comments/..."
          value={text}
        />

        <DialogFooter>
          {message && <p className="mr-auto text-xs text-muted-foreground">{message}</p>}
          <Button disabled={isAdding || urls.length === 0} onClick={handleAdd} size="sm" className="gap-2">
            {isAdding && <Loader2 className="animate-spin" />}
            {isAdding ? "Adding..." : addLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
