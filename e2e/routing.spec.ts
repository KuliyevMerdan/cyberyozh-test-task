import { expect, test } from "@playwright/test";

/*
 * The routing contract from the task, checked over HTTP against a production server.
 * `maxRedirects: 0` lets us assert redirects themselves instead of their targets.
 */

test.describe("non-standard routes", () => {
  const ok = ["/", "/post-1", "/post-100", "/post-1-comments", "/post-100-comments"];

  for (const path of ok) {
    test(`${path} → 200`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(200);
    });
  }

  const notFound = [
    "/post-0",
    "/post-101",
    "/post-abc",
    "/post-",
    "/post-1-comment",
    "/post-1-comments-extra",
    "/post-1/comments",
    "/posts",
    "/posts/abc",
    "/post-99999999999999999999",
  ];

  for (const path of notFound) {
    test(`${path} → 404`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
    });
  }

  const redirects: Array<[string, string]> = [
    // Internal file-system paths redirect to the canonical public URLs.
    ["/posts/7", "/post-7"],
    ["/posts/7/comments", "/post-7-comments"],
    // Zero-padded ids collapse to one canonical URL.
    ["/post-007", "/post-7"],
    ["/post-007-comments", "/post-7-comments"],
  ];

  for (const [from, to] of redirects) {
    test(`${from} → ${to}`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });
      expect([301, 307, 308]).toContain(response.status());
      expect(new URL(response.headers().location ?? "", "http://x").pathname).toBe(to);
    });
  }

  test("pages declare their public URL as canonical", async ({ page }) => {
    await page.goto("/post-3");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/post-3$/);
  });

  test("security headers are sent", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});
