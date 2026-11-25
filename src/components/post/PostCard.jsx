import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { MediaCarousel } from "@/components/carousel/MediaCarousel";
import { MediaItem } from "@/components/MediaItem";
import { PostMenu } from "@/components/post/PostMenu";
import { PostByline } from "@/components/post/PostByline";
import { PostNotice } from "@/components/post/PostNotice";
import { DeletePostDialog } from "@/components/post/DeletePostDialog";
import { NewTabLink } from "@/components/post/NewTabLink";
import { recheckPost, deletePost } from "@/lib/api";
import { ExternalLink } from "lucide-react";

const RECHECK_MESSAGES = {
  working: "The media still loads fine.",
  loaded: "Loaded the media.",
  recovered: "Recovered the media from Reddit's own copy.",
  trimmed: "Removed the files that are gone. The rest still load.",
  gone: "This media is gone for good.",
  retry: "Couldn't reach the media host. Try again later.",
};

export function PostCard({ post, onPostUpdated, onPostDeleted }) {
  const [isBusy, setIsBusy] = useState(false);
  // A line under the post after an action: { text, canDelete }
  const [notice, setNotice] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // A pending post (saved while a media host was down) still has raw links, plain strings with no type to display
  const media = post.media_links.filter((link) => link.type);
  const canRecheck = media.length > 0 || post.media_status === "pending";
  // New links after a recheck remount the media, clearing any earlier load error
  const mediaKey = media.map((link) => link.url).join(" ");

  async function handleRecheck() {
    setIsBusy(true);
    setNotice({ text: "Checking the media..." });

    try {
      const { result, post: updatedPost } = await recheckPost(post.url);

      setNotice({ text: RECHECK_MESSAGES[result], canDelete: result === "gone" });

      if (updatedPost) {
        onPostUpdated(updatedPost);
      }
    } catch (err) {
      setNotice({ text: `Recheck failed: ${err.message}` });
    }

    setIsBusy(false);
  }

  async function handleDelete() {
    setConfirmOpen(false);
    setIsBusy(true);

    try {
      await deletePost(post.url);
      onPostDeleted();
    } catch (err) {
      setNotice({ text: `Delete failed: ${err.message}` });
      setIsBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_4px_12px_rgba(0,0,0,0.55),0_16px_40px_rgba(0,0,0,0.55)] hover:ring-white/25">
      <CardHeader className="pb-2">
        <div className="flex items-start gap-2">
          <NewTabLink className="group min-w-0 flex-1" href={post.url}>
            <CardTitle className="text-base font-semibold leading-snug line-clamp-3 group-hover:text-foreground/70 transition-colors duration-150">
              {post.title}
              <ExternalLink
                className="inline-block ml-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                size={14}
              />
            </CardTitle>
          </NewTabLink>
          <PostMenu
            canRecheck={canRecheck}
            isBusy={isBusy}
            onRecheck={handleRecheck}
            onDelete={() => setConfirmOpen(true)}
          />
        </div>

        <PostByline author={post.author} subreddit={post.subreddit} />
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        {post.content.trim() && (
          <p className="text-sm text-muted-foreground line-clamp-5 leading-relaxed">{post.content}</p>
        )}

        {media.length === 1 && (
          <div className="rounded-xl overflow-hidden bg-black">
            <MediaItem key={mediaKey} media={media[0]} />
          </div>
        )}

        {media.length > 1 && <MediaCarousel key={mediaKey} mediaItems={media} />}

        {notice && (
          <PostNotice canDelete={notice.canDelete} onDelete={() => setConfirmOpen(true)} text={notice.text} />
        )}
      </CardContent>

      <DeletePostDialog open={confirmOpen} onOpenChange={setConfirmOpen} onConfirm={handleDelete} />
    </Card>
  );
}
