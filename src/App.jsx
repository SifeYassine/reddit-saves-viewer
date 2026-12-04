import { useState, useEffect, useRef } from "react";
import { Header } from "@/components/Header";
import { ColumnsSlider } from "@/components/ColumnsSlider";
import { PostCard } from "@/components/post/PostCard";
import { PostFeed } from "@/components/feed/PostFeed";
import { LoadingSkeleton } from "@/components/feed/LoadingSkeleton";
import { EmptyPage } from "@/components/feed/EmptyPage";
import { Pagination } from "@/components/feed/Pagination";
import { Button } from "@/components/ui/button";
import { fetchPostList, fetchPosts } from "@/lib/api";
import { countSubreddits, filterRows } from "@/lib/filters";
import { MIN_COLUMNS, POSTS_PER_PAGE } from "@/config";

export default function App() {
  // Every saved post's url, title, subreddit, and author. Search and filters work on this list
  const [allRows, setAllRows] = useState([]);
  const [subreddits, setSubreddits] = useState([]);
  const [listError, setListError] = useState(null);

  // What the user picked
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubreddits, setSelectedSubreddits] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  // The page on screen: the full data of its posts
  const [posts, setPosts] = useState([]);
  const [matchCount, setMatchCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  // Remembered between visits
  const [columns, setColumns] = useState(() => Number(localStorage.getItem("columns")) || MIN_COLUMNS);

  // Counts page requests, so an older request that answers late is ignored
  const lastPageRequest = useRef(0);

  const totalPages = Math.ceil(matchCount / POSTS_PER_PAGE);

  // Filter the saved posts, then fetch the full data of one page of the matches
  async function showPage(rows, query, subredditNames, page) {
    const matches = filterRows(rows, query, subredditNames);
    const start = (page - 1) * POSTS_PER_PAGE;
    const pageUrls = matches.slice(start, start + POSTS_PER_PAGE).map((row) => row.url);

    lastPageRequest.current += 1;
    const requestNumber = lastPageRequest.current;

    setMatchCount(matches.length);
    setCurrentPage(page);
    setIsLoading(true);
    setPageError(null);

    let pagePosts = [];
    let error = null;

    try {
      pagePosts = await fetchPosts(pageUrls);
    } catch (err) {
      console.error(err);
      error = err.message;
    }

    // A newer request started while this one ran, so it shows its own page instead
    if (requestNumber !== lastPageRequest.current) {
      return;
    }

    setPosts(pagePosts);
    setPageError(error);
    setIsLoading(false);
  }

  // Fetch the list of saved posts, then show the current page of it
  async function loadPostList() {
    setIsLoading(true);

    let rows;

    try {
      rows = await fetchPostList();
    } catch (err) {
      console.error(err);
      setListError(err.message);
      return;
    }

    setAllRows(rows);
    setSubreddits(countSubreddits(rows));
    await showPage(rows, searchQuery, selectedSubreddits, currentPage);
  }

  // A new search or filter starts again from page 1
  function handleSearchChange(query) {
    setSearchQuery(query);
    showPage(allRows, query, selectedSubreddits, 1);
  }

  function handleSubredditsChange(subredditNames) {
    setSelectedSubreddits(subredditNames);
    showPage(allRows, searchQuery, subredditNames, 1);
  }

  function handlePageChange(page) {
    showPage(allRows, searchQuery, selectedSubreddits, page);
  }

  function handleColumnsChange(count) {
    setColumns(count);
    localStorage.setItem("columns", count);
  }

  // Show a post's new data, like recovered media, without reloading the page.
  // A recheck can finish after the page changed, so update the posts on screen at that moment
  function handlePostUpdated(updatedPost) {
    setPosts((currentPosts) => currentPosts.map((post) => (post.url === updatedPost.url ? updatedPost : post)));
  }

  // Runs once, when the app opens
  useEffect(() => {
    loadPostList();
  }, []);

  if (listError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="space-y-4 text-center">
          <h1 className="text-3xl font-bold text-destructive">Error</h1>
          <p className="text-muted-foreground">{listError}</p>
          <Button onClick={() => window.location.reload()}>Reload Page</Button>
        </div>
      </div>
    );
  }

  // The first load shows placeholder cards. Later loads keep the old page on screen until the new one arrives
  const isFirstLoad = isLoading && posts.length === 0;
  let feed;

  if (isFirstLoad) {
    const placeholders = [];

    for (let index = 0; index < POSTS_PER_PAGE; index += 1) {
      placeholders.push(<LoadingSkeleton index={index} key={index} />);
    }

    feed = <PostFeed columns={columns}>{placeholders}</PostFeed>;
  } else if (posts.length > 0) {
    feed = (
      <PostFeed columns={columns}>
        {posts.map((post) => (
          <PostCard key={post.url} onPostDeleted={loadPostList} onPostUpdated={handlePostUpdated} post={post} />
        ))}
      </PostFeed>
    );
  } else {
    feed = <EmptyPage error={pageError} hasMatches={matchCount > 0} onRetry={() => handlePageChange(currentPage)} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        isLoading={isLoading}
        matchCount={matchCount}
        onPostsAdded={loadPostList}
        onSearchChange={handleSearchChange}
        onSubredditsChange={handleSubredditsChange}
        searchQuery={searchQuery}
        selectedSubreddits={selectedSubreddits}
        subreddits={subreddits}
        totalCount={allRows.length}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex justify-end">
          <ColumnsSlider columns={columns} onColumnsChange={handleColumnsChange} />
        </div>

        {feed}

        {/* Pagination stays available, so an empty page never traps you */}
        {!isFirstLoad && (
          <Pagination
            currentPage={currentPage}
            isLoading={isLoading}
            onPageChange={handlePageChange}
            totalPages={totalPages}
          />
        )}
      </main>
    </div>
  );
}
