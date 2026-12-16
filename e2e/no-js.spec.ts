import { expect, test } from "@playwright/test";

/*
 * Runs in the "no-js" project (javaScriptEnabled: false). Content must be in the HTML itself:
 * anything streamed behind <Suspense> is revealed by an inline script and would stay hidden.
 */

test("Show More works as a plain link", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("list", { name: "Posts" }).getByRole("listitem");
  await expect(cards).toHaveCount(12);

  await page.getByRole("link", { name: "Show More" }).click();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(cards).toHaveCount(24);
});

test("a post and its comments are readable", async ({ page }) => {
  await page.goto("/post-4");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel(/\d+ comments/)).toBeVisible();

  await page.getByTestId("comments-link").click();
  await expect(page).toHaveURL(/\/post-4-comments$/);
  await expect(page.getByTestId("comment-list").getByRole("listitem")).toHaveCount(5);
});

test("the comment form explains that posting needs JavaScript", async ({ page, request }) => {
  // Chromium keeps its HTML parser in scripting mode when Playwright disables JavaScript, so it
  // never renders <noscript>. A real browser without JS does; check the markup itself.
  const html = await (await request.get("/post-4-comments")).text();
  expect(html).toMatch(/<noscript>[^]*?Posting a comment needs JavaScript\.[^]*?<\/noscript>/);

  await page.goto("/post-4-comments");
  await expect(page.getByRole("button", { name: "Post comment" })).toBeDisabled();
});
