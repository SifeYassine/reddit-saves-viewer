import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// "Jump to [ page ] Go" under the page buttons. Page numbers that don't exist are ignored
export function PageJump({ totalPages, isLoading, onJump }) {
  const [pageInput, setPageInput] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const page = Number(pageInput);

    if (Number.isInteger(page) && page >= 1 && page <= totalPages) {
      onJump(page);
    }

    setPageInput("");
  }

  return (
    <form className="hidden items-center gap-2 md:flex" noValidate onSubmit={handleSubmit}>
      <span className="text-sm font-medium text-muted-foreground">Jump to</span>
      <Input
        aria-label="Page number"
        className="h-9 w-24 text-center"
        disabled={isLoading}
        max={totalPages}
        min="1"
        onChange={(event) => setPageInput(event.target.value)}
        placeholder={`1-${totalPages}`}
        type="number"
        value={pageInput}
      />
      <Button disabled={!pageInput || isLoading} size="sm" type="submit" variant="outline">
        Go
      </Button>
    </form>
  );
}
