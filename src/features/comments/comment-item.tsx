import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type CommentItemProps = {
  name: string;
  email: string;
  body: string;
  variant?: "default" | "new" | "pending";
};

function initials(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

/** Stable hue per author, so avatars are distinguishable without images. */
function hue(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

export function CommentItem({ name, email, body, variant = "default" }: CommentItemProps) {
  return (
    <article
      className={cn(
        "flex gap-3 rounded-xl border bg-card p-4 transition-colors",
        variant === "new" && "border-primary/50 bg-accent/40",
        variant === "pending" && "opacity-60",
      )}
      aria-busy={variant === "pending" || undefined}
    >
      <div
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
        style={{ backgroundColor: `oklch(0.6 0.13 ${hue(email || name)})` }}
      >
        {initials(name)}
      </div>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="font-medium first-letter:uppercase">{name}</h3>
          {variant === "new" && <Badge>New</Badge>}
          {variant === "pending" && <Badge variant="secondary">Sending…</Badge>}
        </header>
        <p className="truncate text-xs text-muted-foreground">{email}</p>
        <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line">{body}</p>
      </div>
    </article>
  );
}
