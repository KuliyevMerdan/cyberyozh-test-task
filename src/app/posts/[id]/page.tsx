import { ArrowLeft, ChevronLeft, ChevronRight, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getComments, getFeedPage } from "@/lib/api/queries";
import { loadPost } from "@/features/posts/load-post";
import { toParagraphs, toSnippet, toTitle } from "@/lib/posts";
import { routes } from "@/lib/routes";

/*
 * Served at /post-{id} (see next.config.ts). The folder is an ordinary [id] segment because
 * App Router cannot express "post-" + param inside one segment.
 */

/*
 * The complete page must be static output, also for an id that was not prerendered at build time:
 * Next.js then renders it fully before responding, so notFound() and the /post-007 redirect keep
 * their real 404/308 status. With streaming, the response would already have started with 200.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  // Prerender every post at build time; jsonplaceholder ids are 1..total.
  const { total } = await getFeedPage(1);
  return Array.from({ length: total }, (_, i) => ({ id: String(i + 1) }));
}

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const { id } = await params;
  const post = await loadPost(id, routes.post);
  const title = toTitle(post.title);
  const description = toSnippet(post.body, 160);
  return {
    title,
    description,
    alternates: { canonical: routes.post(post.id) },
    openGraph: { type: "article", title, description, url: routes.post(post.id) },
  };
}

export default async function PostPage({ params }: PageProps<"/posts/[id]">) {
  const { id } = await params;
  const post = await loadPost(id, routes.post);

  return (
    <article className="mx-auto max-w-3xl">
      <Link
        href={routes.home()}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-6 -ml-3" })}
      >
        <ArrowLeft aria-hidden />
        All posts
      </Link>

      <header className="mb-8">
        <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary" className="font-mono">
            #{post.id}
          </Badge>
          <span>User {post.userId}</span>
        </div>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
          {toTitle(post.title)}
        </h1>
      </header>

      <div className="space-y-4 text-lg leading-relaxed text-foreground/90">
        {toParagraphs(post.body).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t pt-8">
        <Link
          href={routes.postComments(post.id)}
          className={buttonVariants({ size: "lg" })}
          data-testid="comments-link"
        >
          <MessageSquare aria-hidden />
          View comments
          <Suspense fallback={<Skeleton className="h-5 w-6 bg-primary-foreground/30" />}>
            <CommentCount postId={post.id} />
          </Suspense>
        </Link>
      </div>

      <Suspense fallback={null}>
        <PostPager id={post.id} />
      </Suspense>
    </article>
  );
}

/** Streams in after the article: the comment count is a separate, non-blocking request. */
async function CommentCount({ postId }: { postId: number }) {
  const comments = await getComments(postId);
  return (
    <Badge
      variant="secondary"
      className="ml-1 tabular-nums"
      aria-label={`${comments.length} comments`}
    >
      {comments.length}
    </Badge>
  );
}

async function PostPager({ id }: { id: number }) {
  const { total } = await getFeedPage(1);
  const previous = id > 1 ? id - 1 : null;
  const next = id < total ? id + 1 : null;

  return (
    <nav aria-label="Other posts" className="mt-10 flex justify-between gap-3 text-sm">
      {previous ? (
        <Link href={routes.post(previous)} className={buttonVariants({ variant: "outline" })}>
          <ChevronLeft aria-hidden />
          Post #{previous}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={routes.post(next)} className={buttonVariants({ variant: "outline" })}>
          Post #{next}
          <ChevronRight aria-hidden />
        </Link>
      )}
    </nav>
  );
}
