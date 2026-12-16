import "server-only";

import { notFound, permanentRedirect } from "next/navigation";

import { getPost } from "@/lib/api/queries";
import { parsePostId } from "@/lib/routes";

/**
 * Shared by the post page, the comments page and their metadata: validates the `id` param,
 * redirects non-canonical forms (`/post-007` → `/post-7`) and 404s for unknown posts.
 */
export async function loadPost(rawId: string, canonicalUrl: (id: number) => string) {
  const parsed = parsePostId(rawId);
  if (!parsed) notFound();
  if (!parsed.canonical) permanentRedirect(canonicalUrl(parsed.id));

  const post = await getPost(parsed.id);
  if (!post) notFound();
  return post;
}
