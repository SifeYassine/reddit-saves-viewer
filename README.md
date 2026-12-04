# Reddit Saves Viewer

A fast, searchable web app for browsing your **saved Reddit posts**. Add your saved post links and get a masonry feed of cards with titles, text, images, galleries, and videos, with fuzzy search, subreddit filters, and pagination. A small **Fastify** backend fetches post data from Reddit in batches and caches it in **SQLite**, so each post is only downloaded once.

![Feed](screenshots/feed.jpg)

![Subreddit filter](screenshots/subreddit-filter.jpg)

## Features

- **Masonry feed**, newest posts first along the top row. A slider sets 3–5 columns (narrow windows show fewer), and the choice is remembered
- **Rich media**: images, multi-image galleries (carousel), Reddit-hosted videos, Redgifs embeds, and crossposts
- **Dead-link fallback**: media deleted from its host falls back to Reddit's own preview copy
- **Fuzzy search** (Fuse.js) on titles, with `r:subreddit` and `u:author` flags (e.g. `u:name some words`)
- **Multi-select subreddit filter** with per-subreddit post counts
- **Pagination** (20 posts per page) with first/last and jump-to-page
- **Add posts** from the app: paste Reddit links and they're fetched, cached, and placed by date
- **Recheck or delete a post** from its ⋯ menu. Recheck tests the media again and, if it's gone, falls back to Reddit's own copy (a video is only replaced by a video). Media that's gone for good can be deleted from the database, after a confirmation
- **Batching & caching**: missing posts are fetched in bulk from the [Arctic Shift](https://github.com/ArthurHeitmann/arctic_shift) archive, with Reddit as a fallback for any it lacks, then stored in a local SQLite cache. Both are paced to stay within their rate limits
- Dark UI built with shadcn/ui components and Tailwind CSS

## Tech Stack

| Layer    | Technology                                                                         |
| -------- | ---------------------------------------------------------------------------------- |
| Frontend | React 18, Vite 5, Tailwind CSS, shadcn/ui (Radix UI), lucide-react, Embla Carousel |
| Data     | Fuse.js (fuzzy search), Axios                                                      |
| Backend  | Node.js, Fastify 4 (`@fastify/cors`)                                               |
| Cache DB | SQLite via better-sqlite3 + Drizzle ORM                                            |

## Project Structure

```
reddit-saves-viewer/
├── server/
│   ├── config.js        # Paths and adjustable settings, plus the values read from .env
│   ├── server.js        # Fastify API routes
│   ├── posts.js         # Adding posts and rechecking their media
│   ├── reddit.js        # Post fetching: Arctic Shift archive first, Reddit for the rest
│   ├── media.js         # Turns each post's links into checked file links, with Reddit's preview as fallback
│   ├── db.js            # Database reads and writes
│   ├── schema.js        # Drizzle table schema (posts)
│   ├── http.js          # The HTTP client for outside requests (Reddit, the archive, media hosts)
│   ├── utils.js         # Small shared helpers
│   └── cache.db         # The database: every saved post (git-ignored)
├── src/
│   ├── config.js        # Frontend settings (API address, posts per page, search delay, columns)
│   ├── App.jsx          # Loads the posts, runs search, filters, and pages, and lays out the page
│   ├── lib/
│   │   ├── api.js       # Every backend call
│   │   └── filters.js   # Search (titles, r:subreddit, u:author) and subreddit counts
│   ├── components/      # Header, MediaItem, SearchBar, AddPostsDialog, ColumnsSlider
│   │   ├── feed/        # PostFeed, Pagination, PageJump, EmptyPage, LoadingSkeleton
│   │   ├── post/        # PostCard and its byline, menu, menu items, notice, and delete dialog
│   │   ├── carousel/    # MediaCarousel and its arrows, dots, and slide counter
│   │   ├── subreddit-filter/ # SubredditFilter and its list, rows, sort toggle, and chosen badges
│   │   ├── video/       # VideoPlayer and its cover, timeline, seek preview, controls, buttons, and volume slider
│   │   └── ui/          # shadcn/ui primitives
├── drizzle.config.js
└── package.json
```

## Getting Started

### Prerequisites

- Node.js **20.11+** (uses `import.meta.dirname` and `--env-file`)
- [pnpm](https://pnpm.io/) (or npm)
- A Reddit account

### Installation

```bash
git clone https://github.com/SifeYassine/reddit-saves-viewer.git
cd reddit-saves-viewer
pnpm install
```

### Configuration

Create a `.env` file in the project root:

```env
REDDIT_COOKIE=your_reddit_session_cookie_value
CLIENT_URL=http://localhost:5173
```

| Variable        | Description                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `REDDIT_COOKIE` | Value of your `reddit_session` cookie (browser DevTools → Application → Cookies → reddit.com). Used to fetch post data. |
| `CLIENT_URL`    | Origin of the frontend, allowed by CORS.                                                                                |
| `PORT`          | Optional. Backend port (default 3000).                                                                                  |

File paths and other adjustable settings (batch size, media checks at once) are in `server/config.js`. Frontend settings are in `src/config.js`.

> ⚠️ Your session cookie grants access to your Reddit account. Keep `.env` private; it's already git-ignored.

### Create the cache database

```bash
pnpm db
```

### Add your saved posts

The app shows the posts in the database. Add posts with the **Add Posts** button: paste Reddit post links, and they're fetched, cached, and placed by date.

The database is the only copy of your saved posts, so back up `server/cache.db` now and then (copy it while the server is stopped).

### Run

Start the backend (port **3000**) and the frontend (Vite, port **5173**) in two terminals:

```bash
pnpm server
```

```bash
pnpm dev
```

Then open <http://localhost:5173>.

## API

| Method | Endpoint            | Description                                                                                                                                                                                                                                                 |
| ------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/post-list`    | Every post's url, title, subreddit, and author, newest first. The app searches and filters this list.                                                                                                                                                       |
| POST   | `/api/fetch-posts`  | Body `{ "urls": [...] }`. Returns the full data of these posts, in the requested order.                                                                                                                                                                     |
| POST   | `/api/add-posts`    | Body `{ "urls": [...] }`. Fetches and caches new posts. Returns how many were added, already saved, not found, or not Reddit post links.                                                                                                                    |
| POST   | `/api/recheck-post` | Body `{ "url": "..." }`. Checks a post's media again. Returns `working`, `loaded` (a post saved while a media host was down now has its media), `recovered` (Reddit's copy stands in for dead files), `trimmed` (dead files dropped, the rest still load), `gone`, or `retry`. `loaded`, `recovered`, and `trimmed` include the updated post. |
| POST   | `/api/delete-post`  | Body `{ "url": "..." }`. Deletes a post from the database.                                                                                                                                                                                                  |

## Scripts

| Script         | Description                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm dev`     | Start the Vite dev server                                                                      |
| `pnpm build`   | Build the frontend for production                                                              |
| `pnpm preview` | Preview the production build                                                                   |
| `pnpm server`  | Start the Fastify backend with `.env` loaded. It restarts by itself when a server file changes |
| `pnpm db`      | Push the Drizzle schema to `server/cache.db`                                                   |

## Author

**Sifeddine Yassine** · [@SifeYassine](https://github.com/SifeYassine)
