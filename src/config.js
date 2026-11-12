// Adjustable Frontend settings

// Backend address. Set VITE_API_URL in .env to change it
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
export const POSTS_PER_PAGE = 20;
// Search once typing pauses this long, in milliseconds
export const SEARCH_DELAY = 500;

// Feed columns on wide screens. Narrow windows show fewer
export const MIN_COLUMNS = 3;
export const MAX_COLUMNS = 5;
