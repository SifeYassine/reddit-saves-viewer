import { Button } from "@/components/ui/button";

// Shown when a page has no posts: no matches, unreadable posts, or a server error (with a retry button)
export function EmptyPage({ hasMatches, error, onRetry }) {
  let title = "No posts found";
  let message = "Try adjusting your search or filters";

  if (error) {
    title = "Couldn't load posts";
    message = "The server didn't respond. Check that it's running, then try again.";
  } else if (hasMatches) {
    title = "Nothing to show on this page";
    message = "These posts couldn't be read, but other pages may still work.";
  }

  return (
    <div className="py-20 text-center">
      <h2 className="text-2xl font-semibold text-muted-foreground">{title}</h2>
      <p className="mt-2 text-muted-foreground">{message}</p>
      {error && (
        <Button className="mt-6" onClick={onRetry} variant="outline">
          Try again
        </Button>
      )}
    </div>
  );
}
