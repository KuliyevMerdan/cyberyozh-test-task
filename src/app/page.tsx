import { Feed } from "@/features/posts/feed";
import { parsePageParam, POSTS_PER_PAGE } from "@/lib/routes";

/*
 * The feed depends on ?page, which is request data. Instead of streaming it into a static shell
 * behind <Suspense>, the route renders blocking: every feed page comes from the cache, so the
 * whole HTML is ready in milliseconds, and it works without JavaScript (streamed content is
 * revealed by an inline script) and gives crawlers the complete list. Show More navigations are
 * still instant: the link prefetches the next page, including its cached data.
 */
export const instant = false;

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { page } = await searchParams;

  return (
    <>
      <header className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Latest posts</h1>
        <p className="mt-3 text-muted-foreground">
          {POSTS_PER_PAGE} posts at a time from JSONPlaceholder. Open a post to read it in full and
          join the discussion.
        </p>
      </header>
      <Feed page={parsePageParam(page)} />
    </>
  );
}
