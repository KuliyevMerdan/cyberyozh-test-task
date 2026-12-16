import { expect, test } from "@playwright/test";

test("post page shows the full post and links to its comments", async ({ page }) => {
  await page.goto("/");
  const firstCard = page.getByRole("list", { name: "Posts" }).getByRole("listitem").first();
  const title = await firstCard.getByRole("heading").innerText();
  await firstCard.getByRole("link").click();

  await expect(page).toHaveURL(/\/post-1$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page).toHaveTitle(new RegExp(title));

  const commentsLink = page.getByTestId("comments-link");
  await expect(commentsLink).toContainText("View comments");
  await expect(commentsLink.getByLabel(/\d+ comments/)).toBeVisible();

  await commentsLink.click();
  await expect(page).toHaveURL(/\/post-1-comments$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
});

test("previous and next post links", async ({ page }) => {
  await page.goto("/post-2");
  await page.getByRole("link", { name: "Post #3" }).click();
  await expect(page).toHaveURL(/\/post-3$/);
  await page.getByRole("link", { name: "Post #2" }).click();
  await expect(page).toHaveURL(/\/post-2$/);
});

test("unknown post renders the 404 page", async ({ page }) => {
  const response = await page.goto("/post-101");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
