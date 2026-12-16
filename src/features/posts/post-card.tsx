import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { PostPreview } from "@/lib/posts";
import { routes } from "@/lib/routes";

/**
 * The whole card is clickable through the title link's `::after` overlay, so there is still
 * exactly one link per card for keyboard and screen-reader users.
 */
export function PostCard({ post, index }: { post: PostPreview; index: number }) {
  return (
    <Card
      data-feed-index={index}
      className="group relative h-full gap-4 transition-[box-shadow,border-color] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/40 hover:border-primary/40 hover:shadow-md"
    >
      <CardHeader className="gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary" className="font-mono">
            #{post.id}
          </Badge>
          <span>User {post.userId}</span>
        </div>
        <CardTitle className="text-lg leading-snug">
          <h2>
            <Link
              href={routes.post(post.id)}
              className="outline-none after:absolute after:inset-0 after:rounded-xl"
            >
              {post.title}
            </Link>
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.snippet}</p>
      </CardContent>
      <CardFooter>
        <span
          aria-hidden
          className="inline-flex items-center gap-1 text-sm font-medium text-primary transition-[gap] group-hover:gap-2"
        >
          Read post <ArrowRight className="size-4" />
        </span>
      </CardFooter>
    </Card>
  );
}
