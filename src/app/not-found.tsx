import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <p className="font-mono text-sm text-primary">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted-foreground">
        There is no such post. Posts live at addresses like <code>/post-1</code>, and their comments
        at <code>/post-1-comments</code>.
      </p>
      <Link href={routes.home()} className={buttonVariants({ className: "mt-8" })}>
        Back to all posts
      </Link>
    </div>
  );
}
