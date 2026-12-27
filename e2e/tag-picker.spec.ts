import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("the tags of a place are buttons that add and remove with one tap", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const data = { name: `Tag ${Date.now()}`, tags: ["lẩu"] };
  const { id } = (await (await page.request.post("/api/places", { data })).json()) as { id: string };
  await page.goto(`/places/${id}/edit`);
  const suggested = page.getByRole("button", { name: "lẩu", exact: true });
  const chosen = page.getByRole("button", { name: "Bỏ tag lẩu" });

  // Assert
  await expect(chosen).toHaveCSS("cursor", "pointer");

  // Act
  await chosen.click();

  // Assert
  await expect(chosen).toHaveCount(0);
  await expect(suggested).toHaveCSS("cursor", "pointer");

  // Act
  await suggested.focus();
  await page.keyboard.press("Enter");

  // Assert
  await expect(chosen).toBeVisible();
  await expect(page.getByLabel("Tag", { exact: true })).toBeFocused();
});

test("saving a place without a name goes to the name", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await page.goto("/places/new");
  await page.getByLabel("Ghi chú").fill("chưa có tên");

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByLabel("Tên quán *")).toBeFocused();
});
