import type { NextConfig } from "next";

import { routePatterns } from "./src/lib/routes";

const isDev = process.env.NODE_ENV !== "production";

/*
 * Content Security Policy. Next.js streams the RSC payload through inline <script> tags, so a
 * nonce-based policy would force every page to render dynamically (no static prerendering).
 * This policy keeps static output and still blocks third-party scripts, framing, plugins,
 * <base> hijacking and form posts to other origins. Trade-off described in README.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  /*
   * The non-standard URLs from the task. App Router cannot put "post-" and a dynamic param in
   * one segment, so the router maps public URLs onto ordinary file-system routes:
   *   /post-7           → app/posts/[id]/page.tsx
   *   /post-7-comments  → app/posts/[id]/comments/page.tsx
   * `(\d+)` rejects /post-abc at the routing layer: it falls through to the 404 page.
   */
  async rewrites() {
    return [
      {
        source: routePatterns.public.postComments,
        destination: routePatterns.internal.postComments,
      },
      { source: routePatterns.public.post, destination: routePatterns.internal.post },
    ];
  },

  /* Internal paths stay reachable only as permanent redirects: one canonical URL per page. */
  async redirects() {
    return [
      { source: "/posts/:id(\\d+)/comments", destination: "/post-:id-comments", permanent: true },
      { source: "/posts/:id(\\d+)", destination: "/post-:id", permanent: true },
    ];
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
