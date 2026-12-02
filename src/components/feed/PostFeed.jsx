import { Children, useState, useEffect } from "react";

// The most columns that fit the window: fewer on narrow screens, any number on wide ones
function getColumnLimit() {
  const width = window.innerWidth;

  if (width < 768) {
    return 1;
  }
  if (width < 1024) {
    return 2;
  }
  if (width < 1280) {
    return 3;
  }

  return Infinity;
}

// Masonry layout: the cards are dealt out to the columns in turn, so the first row holds
// the newest posts and the feed reads left to right
export function PostFeed({ columns, children }) {
  const [columnLimit, setColumnLimit] = useState(getColumnLimit());

  function handleResize() {
    setColumnLimit(getColumnLimit());
  }

  useEffect(() => {
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const columnCount = Math.min(columns, columnLimit);
  const cards = Children.toArray(children);

  // One list of cards per column
  const stacks = [];

  for (let column = 0; column < columnCount; column += 1) {
    stacks.push([]);
  }

  cards.forEach((card, index) => {
    const column = index % columnCount;
    stacks[column].push(card);
  });

  return (
    <div className="flex items-start gap-6">
      {stacks.map((stack, index) => (
        <div className="flex min-w-0 flex-1 flex-col gap-6" key={index}>
          {stack}
        </div>
      ))}
    </div>
  );
}
