import { Button } from "@/components/ui/button";
import { PageJump } from "@/components/feed/PageJump";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

// The first, previous, next, and last page buttons, with "Page 2 of 10" between them
export function Pagination({ currentPage, totalPages, onPageChange, isLoading }) {
  const canGoBack = currentPage > 1 && !isLoading;
  const canGoForward = currentPage < totalPages && !isLoading;

  function goToPage(page) {
    onPageChange(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (totalPages === 0) {
    return null;
  }

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center gap-4 py-8">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          aria-label="First page"
          className="hidden sm:inline-flex"
          disabled={!canGoBack}
          onClick={() => goToPage(1)}
          size="icon"
          title="First page"
          variant="outline"
        >
          <ChevronsLeft />
        </Button>
        <Button
          aria-label="Previous page"
          className="pl-3"
          disabled={!canGoBack}
          onClick={() => goToPage(currentPage - 1)}
          variant="outline"
        >
          <ChevronLeft />
          <span className="hidden sm:block">Previous</span>
        </Button>

        <span className="whitespace-nowrap px-3 text-sm font-medium tabular-nums text-muted-foreground">
          Page <span className="text-foreground">{currentPage.toLocaleString()}</span> of {totalPages.toLocaleString()}
        </span>

        <Button
          aria-label="Next page"
          className="pr-3"
          disabled={!canGoForward}
          onClick={() => goToPage(currentPage + 1)}
          variant="outline"
        >
          <span className="hidden sm:block">Next</span>
          <ChevronRight />
        </Button>
        <Button
          aria-label="Last page"
          className="hidden sm:inline-flex"
          disabled={!canGoForward}
          onClick={() => goToPage(totalPages)}
          size="icon"
          title="Last page"
          variant="outline"
        >
          <ChevronsRight />
        </Button>
      </div>

      <PageJump isLoading={isLoading} onJump={goToPage} totalPages={totalPages} />
    </nav>
  );
}
