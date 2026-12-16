import { expect, type Page, test } from "@playwright/test";

const cards = (page: Page) => page.getByRole("list", { name: "Posts" }).getByRole("listitem");

test("home shows 12 posts with snippets and loads 12 more on Show More", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Latest posts" })).toBeVisible();
  await expect(cards(page)).toHaveCount(12);
  await expect(page.getByRole("status").filter({ hasText: "Showing 12 of 100" })).toBeVisible();

  // Snippets are short: whitespace collapsed, cut with an ellipsis.
  const snippet = await cards(page).first().locator("p").first().innerText();
  expect(snippet.length).toBeLessThanOrEqual(121);

  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.getByRole("link", { name: "Show More" }).click();

  await expect(cards(page)).toHaveCount(24);
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(page.getByRole("status").filter({ hasText: "Showing 24 of 100" })).toBeVisible();
  // The list grows in place: no jump to the top.
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(scrollBefore);
  // Focus moves to the first new post for keyboard and screen-reader users.
  await expect(cards(page).nth(12).getByRole("link")).toBeFocused();
});

test("loaded posts survive opening a post and going back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Show More" }).click();
  await expect(cards(page)).toHaveCount(24);

  await cards(page).nth(20).getByRole("link").click();
  await expect(page).toHaveURL(/\/post-21$/);

  await page.goBack();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(cards(page)).toHaveCount(24);
});

test("the last page hides Show More", async ({ page }) => {
  await page.goto("/?page=9");
  await expect(cards(page)).toHaveCount(100);
  await expect(page.getByRole("link", { name: "Show More" })).toHaveCount(0);
  await expect(page.getByText("You have reached the end.")).toBeVisible();
});

test("a page beyond the end shows the whole feed", async ({ page }) => {
  const response = await page.goto("/?page=999");
  expect(response?.status()).toBe(200);
  await expect(cards(page)).toHaveCount(100);
  await expect(page.getByText("You have reached the end.")).toBeVisible();
});
