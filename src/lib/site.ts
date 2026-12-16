export const SITE = {
  name: "Placeholder Journal",
  description: "Posts and comments from JSONPlaceholder, rendered with Next.js App Router.",
  /** Absolute origin for canonical URLs and Open Graph images. */
  url: process.env.SITE_URL ?? "http://localhost:3000",
  apiUrl: "https://jsonplaceholder.typicode.com",
} as const;
