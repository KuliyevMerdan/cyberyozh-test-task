import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { CommentThread } from "@/features/comments/comment-thread";
import { loadPost } from "@/features/posts/load-post";
import { getComments, getFeedPage } from "@/lib/api/queries";
import { toTitle } from "@/lib/posts";
import { routes } from "@/lib/routes";

/* Served at /post-{id}-comments (see next.config.ts). */

/*
 * The complete page must be static output, also for an id that was not prerendered at build time:
 * Next.js then renders it fully before responding, so notFound() and the /post-007 redirect keep
 * their real 404/308 status. With streaming, the response would already have started with 200.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const { total } = await getFeedPage(1);
  return Array.from({ length: total }, (_, i) => ({ id: String(i + 1) }));
}

export async function generateMetadata({
  params,
}: PageProps<"/posts/[id]/comments">): Promise<Metadata> {
  const { id } = await params;
  const post = await loadPost(id, routes.postComments);
  const title = `Comments · ${toTitle(post.title)}`;
  return {
    title,
    description: `Discussion of post #${post.id} “${toTitle(post.title)}”.`,
    alternates: { canonical: routes.postComments(post.id) },
  };
}

export default async function CommentsPage({ params }: PageProps<"/posts/[id]/comments">) {
  const { id } = await params;
  const post = await loadPost(id, routes.postComments);
  const comments = await getComments(post.id);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={routes.post(post.id)}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-6 -ml-3" })}
      >
        <ArrowLeft aria-hidden />
        Back to the post
      </Link>

      <header className="mb-8">
        <p className="text-sm text-muted-foreground">Comments on post #{post.id}</p>
        <h1 className="mt-2 text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
          {toTitle(post.title)}
        </h1>
      </header>

      <CommentThread postId={post.id} comments={comments} />
    </div>
  );
}
