import type { Post } from "./api/schemas";

export const SNIPPET_LENGTH = 120;

/** What a feed card needs. The feed ships previews, not full post bodies, to the client. */
export type PostPreview = {
  id: number;
  userId: number;
  title: string;
  snippet: string;
};

export type FeedPage = {
  posts: PostPreview[];
  page: number;
  total: number;
  hasMore: boolean;
};

/** Collapses whitespace and cuts at a word boundary, so a snippet never ends mid-word. */
export function toSnippet(text: string, maxLength = SNIPPET_LENGTH): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= maxLength) return flat;
  const cut = flat.slice(0, maxLength + 1);
  const lastSpace = cut.lastIndexOf(" ");
  const head = lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : flat.slice(0, maxLength);
  return `${head.replace(/[\s.,;:!?-]+$/, "")}…`;
}

/** jsonplaceholder titles are lower-case latin; capitalise the first letter for display. */
export function toTitle(text: string): string {
  const trimmed = text.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Splits a post body into paragraphs on its line breaks. */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.charAt(0).toUpperCase() + line.slice(1));
}

export function toPreview(post: Post): PostPreview {
  return {
    id: post.id,
    userId: post.userId,
    title: toTitle(post.title),
    snippet: toSnippet(post.body),
  };
}
