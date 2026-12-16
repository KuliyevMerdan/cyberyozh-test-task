/**
 * Single source of truth for every public URL of the site.
 *
 * The task asks for `/post-{id}` and `/post-{id}-comments`. App Router dynamic segments
 * must take up a whole path segment (`[id]`), so a folder like `app/post-[id]` would be a
 * static segment literally named "post-[id]". Pages therefore live at ordinary internal
 * paths (`app/posts/[id]`, `app/posts/[id]/comments`), and `next.config.ts` maps the public
 * URLs onto them with rewrites — and permanently redirects the internal URLs back to the
 * public ones, so each page has exactly one canonical address. See docs/adr/0001-routing.md.
 *
 * This file is imported by next.config.ts, so it must stay free of framework imports.
 */

export const POSTS_PER_PAGE = 12;

/** Builders for links. Components never concatenate URLs by hand. */
export const routes = {
  home: (page = 1) => (page > 1 ? `/?page=${page}` : "/"),
  post: (id: number) => `/post-${id}`,
  postComments: (id: number) => `/post-${id}-comments`,
} as const;

/**
 * path-to-regexp patterns (the syntax of `rewrites`/`redirects` in next.config.ts).
 * `(\\d+)` makes the router itself reject `/post-abc` before any page code runs.
 */
export const routePatterns = {
  public: {
    post: "/post-:id(\\d+)",
    postComments: "/post-:id(\\d+)-comments",
  },
  internal: {
    post: "/posts/:id",
    postComments: "/posts/:id/comments",
  },
} as const;

/**
 * Parses the `id` route param. Accepts only a positive safe integer.
 * `canonical` is false for forms like `007`, which pages redirect to `/post-7`.
 */
export function parsePostId(raw: string): { id: number; canonical: boolean } | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return { id, canonical: String(id) === raw };
}

/** Parses `?page=` of the home page. Anything invalid falls back to the first page. */
export function parsePageParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}
