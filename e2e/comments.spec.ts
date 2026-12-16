import { expect, test } from "@playwright/test";

test.describe("comments page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/post-2-comments");
  });

  test("lists the comments of the post", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 2, name: /\d+ comments/ })).toBeVisible();
    await expect(page.getByTestId("comment-list").getByRole("listitem")).not.toHaveCount(0);
  });

  test("validates the form on the client", async ({ page }) => {
    await page.getByRole("button", { name: "Post comment" }).click();

    await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();
    await expect(page.getByText("Enter a valid email")).toBeVisible();
    await expect(page.getByLabel("Name")).toBeFocused();
    await expect(page.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
  });

  test("a submitted comment appears on the page", async ({ page }) => {
    const list = page.getByTestId("comment-list").getByRole("listitem");
    const before = await list.count();
    const body = `E2E comment ${Date.now()}`;

    await page.getByLabel("Name").fill("Playwright Bot");
    await page.getByLabel("Email").fill("bot@example.com");
    await page.getByLabel("Comment", { exact: true }).fill(body);
    await page.getByRole("button", { name: "Post comment" }).click();

    await expect(list).toHaveCount(before + 1);
    await expect(list.last()).toContainText(body);
    await expect(list.last()).toContainText("New");
    await expect(page.getByTestId("comment-form-status")).toHaveText("Comment published.");
    // The form is cleared for the next comment.
    await expect(page.getByLabel("Comment", { exact: true })).toHaveValue("");
    await expect(
      page.getByRole("heading", { level: 2, name: `${before + 1} comments` }),
    ).toBeVisible();
  });

  test("two comments in a row both stay (the API returns id 501 for each)", async ({ page }) => {
    const list = page.getByTestId("comment-list").getByRole("listitem");
    const before = await list.count();

    for (const n of [1, 2]) {
      await page.getByLabel("Name").fill(`Author ${n}`);
      await page.getByLabel("Email").fill(`author${n}@example.com`);
      await page.getByLabel("Comment", { exact: true }).fill(`Comment number ${n}`);
      await page.getByRole("button", { name: "Post comment" }).click();
      await expect(list).toHaveCount(before + n);
    }
    await expect(list.nth(before)).toContainText("Comment number 1");
    await expect(list.nth(before + 1)).toContainText("Comment number 2");
  });
});
