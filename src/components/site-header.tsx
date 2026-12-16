import Link from "next/link";

import { routes } from "@/lib/routes";
import { SITE } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href={routes.home()}
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground"
          >
            {"{}"}
          </span>
          {SITE.name}
        </Link>
        <a
          href={SITE.apiUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Data: JSONPlaceholder
        </a>
      </div>
    </header>
  );
}
