import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          {SITE.name} — a test task built with Next.js App Router, React Server Components and
          shadcn/ui.
        </p>
        <p>
          Content by{" "}
          <a
            href={SITE.apiUrl}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            jsonplaceholder.typicode.com
          </a>
        </p>
      </div>
    </footer>
  );
}
