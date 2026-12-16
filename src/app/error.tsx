"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { routes } from "@/lib/routes";

/** Shown when rendering fails, e.g. jsonplaceholder is down or answers with garbage. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Server Component errors arrive as Error with a digest that matches the server log entry;
  // values thrown on the client may be anything.
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <p className="font-mono text-sm text-destructive">Something went wrong</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        We couldn&apos;t load this page
      </h1>
      <p className="mt-3 text-muted-foreground">
        The posts service did not respond as expected. It is usually a temporary problem.
      </p>
      {digest && (
        <p className="mt-2 font-mono text-xs text-muted-foreground">Reference: {digest}</p>
      )}
      <div className="mt-8 flex gap-3">
        {/* retry() re-fetches the segment's data; reset() would only re-render the stale tree. */}
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
        <Link href={routes.home()} className={buttonVariants({ variant: "outline" })}>
          All posts
        </Link>
      </div>
    </div>
  );
}
