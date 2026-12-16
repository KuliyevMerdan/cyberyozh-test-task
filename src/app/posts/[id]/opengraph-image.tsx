import { ImageResponse } from "next/og";

import { getPost } from "@/lib/api/queries";
import { toSnippet, toTitle } from "@/lib/posts";
import { parsePostId } from "@/lib/routes";
import { SITE } from "@/lib/site";

/* A social preview card per post, generated at build time from the post itself. */

export const alt = "Post preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = parsePostId(id);
  const post = parsed ? await getPost(parsed.id) : null;
  const title = post ? toTitle(post.title) : SITE.name;
  const snippet = post ? toSnippet(post.body, 140) : SITE.description;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "linear-gradient(135deg, #0a0a0a 0%, #052e22 100%)",
        color: "#fafafa",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#6ee7b7" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 52,
            height: 52,
            borderRadius: 12,
            background: "#10b981",
            color: "#052e22",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          {"{}"}
        </div>
        {SITE.name}
        {post && <span style={{ marginLeft: "auto", color: "#a3a3a3" }}>Post #{post.id}</span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }}>
          {title}
        </div>
        <div style={{ fontSize: 30, lineHeight: 1.4, color: "#d4d4d4" }}>{snippet}</div>
      </div>
    </div>,
    size,
  );
}
