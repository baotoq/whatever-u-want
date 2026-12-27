import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("a place is marked as a regular with one tap and unmarked with another", async ({ page }) => {
  const name = `Quen ${Date.now()}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const { id } = (await (await page.request.post("/api/places", { data: { name } })).json()) as { id: string };
  const card = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  await page.goto(`/place?id=${id}`);

  // Act
  await page.getByRole("button", { name: "Đánh dấu quán quen" }).click();

  // Assert
  const marked = page.getByRole("button", { name: "Quán quen", exact: true });
  await expect(marked).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(card).toContainText("Quán quen");

  // Act
  await card.getByRole("link").click();
  await marked.click();

  // Assert
  await expect(page.getByRole("button", { name: "Đánh dấu quán quen" })).toHaveAttribute("aria-pressed", "false");
  await page.goto("/");
  await expect(card).toBeVisible();
  await expect(card).not.toContainText("Quán quen");
});
