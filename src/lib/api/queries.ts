import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { type FeedPage, toPreview } from "@/lib/posts";
import { POSTS_PER_PAGE } from "@/lib/routes";

import { fetchComments, fetchPost, fetchPostsPage } from "./jsonplaceholder";

/*
 * Caching policy for upstream data (Cache Components, `cacheComponents: true`).
 * jsonplaceholder is effectively immutable, so results are cached for hours and tagged:
 * a webhook or admin action could call `revalidateTag("posts")` to drop them.
 * Every function returns plain serialisable data, as `use cache` requires.
 */

export async function getFeedPage(page: number): Promise<FeedPage> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `posts-page-${page}`);

  const { posts, total, hasMore } = await fetchPostsPage(page, POSTS_PER_PAGE);
  return { posts: posts.map(toPreview), page, total, hasMore };
}

export async function getPost(id: number) {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `post-${id}`);

  return fetchPost(id);
}

export async function getComments(postId: number) {
  "use cache";
  cacheLife("hours");
  cacheTag("comments", `comments-${postId}`);

  return fetchComments(postId);
}
