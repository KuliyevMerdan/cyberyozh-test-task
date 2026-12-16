import { getFeedPage } from "@/lib/api/queries";
import { POSTS_PER_PAGE } from "@/lib/routes";

import { FeedPager } from "./feed-pager";
import { PostCard } from "./post-card";

/**
 * Renders pages 1..`page` of the feed. Each page is cached separately (see getFeedPage),
 * so "Show More" to page N fetches only page N from the upstream API; the rest is a cache hit.
 */
export async function Feed({ page: requestedPage }: { page: number }) {
  const first = await getFeedPage(1);
  const lastPage = Math.max(1, Math.ceil(first.total / POSTS_PER_PAGE));

  // `?page=999` would otherwise fan out into hundreds of upstream requests. It shows the whole
  // feed instead of redirecting: this route renders at request time, after the 200 status is
  // sent, so a redirect could only happen in the browser (see docs/adr/0003-rendering.md).
  const page = Math.min(requestedPage, lastPage);

  const rest = await Promise.all(Array.from({ length: page - 1 }, (_, i) => getFeedPage(i + 2)));
  const pages = [first, ...rest];
  const posts = pages.flatMap((p) => p.posts);
  const hasMore = pages.at(-1)?.hasMore ?? false;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Posts">
        {posts.map((post, index) => (
          <li key={post.id}>
            <PostCard post={post} index={index} />
          </li>
        ))}
      </ul>
      <FeedPager page={page} shown={posts.length} total={first.total} hasMore={hasMore} />
    </>
  );
}
