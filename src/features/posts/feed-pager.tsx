"use client";

import { Loader2 } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { useEffect, useRef } from "react";

import { buttonVariants } from "@/components/ui/button";
import { POSTS_PER_PAGE, routes } from "@/lib/routes";

type FeedPagerProps = {
  /** How many pages the server has rendered (`?page`). */
  page: number;
  shown: number;
  total: number;
  hasMore: boolean;
};

/**
 * "Show More" is a real link to `/?page=N+1`, so it works without JavaScript, survives a
 * refresh and the Back button, and can be shared. With JavaScript the router fetches only
 * the new RSC payload and React appends the 12 new cards in place: `scroll={false}` keeps
 * the position and `replace` keeps the history clean. See docs/adr/0002-show-more.md.
 */
export function FeedPager({ page, shown, total, hasMore }: FeedPagerProps) {
  const focusFirstNewPost = useRef(false);

  // After the new page arrives, move focus to its first card, as accessible "load more"
  // patterns recommend: keyboard and screen-reader users continue from the new content.
  useEffect(() => {
    if (!focusFirstNewPost.current) return;
    focusFirstNewPost.current = false;
    const firstNew = document.querySelector<HTMLElement>(
      `[data-feed-index="${(page - 1) * POSTS_PER_PAGE}"] a`,
    );
    firstNew?.focus({ preventScroll: true });
  }, [page]);

  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
        Showing {shown} of {total} posts
      </p>
      {hasMore ? (
        <Link
          href={routes.home(page + 1)}
          replace
          scroll={false}
          prefetch
          onClick={() => {
            focusFirstNewPost.current = true;
          }}
          className={buttonVariants({ size: "lg", className: "min-w-40" })}
          data-testid="show-more"
        >
          <PendingSpinner />
          Show More
        </Link>
      ) : (
        <p className="text-sm font-medium">You have reached the end.</p>
      )}
    </div>
  );
}

function PendingSpinner() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 aria-hidden className="animate-spin" /> : null;
}
