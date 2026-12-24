import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";
import { moveDate } from "./plan";

async function addPlace(page: Page, name: string, tag: string) {
  await page.getByRole("link", { name: "Thêm quán" }).click();
  await page.getByLabel("Tên quán *").fill(name);
  await page.getByLabel("Tag").fill(tag);
  await page.getByLabel("Tag").press("Enter");
  await page.getByRole("button", { name: "Lưu quán" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await page.goto("/");
}

test("pick a place, skip it, undo, then lock it in", async ({ page }) => {
  const tag = `pick${Date.now()}`;
  const names = [`Bún ${tag}`, `Cơm ${tag}`];

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.em.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.em.name)).toBeVisible();
  await moveDate(page, 0);
  for (const name of names) {
    await addPlace(page, name, tag);
  }

  // Act: open the picker limited to the two new places
  await page.getByRole("link", { name: "Hôm nay ăn gì?" }).click();
  await expect(page.getByRole("button", { name: "Đổi quán khác" })).toBeVisible();
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByRole("button", { name: tag }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();

  // Assert
  const suggestion = page.getByRole("heading", { level: 2, name: tag });
  await expect(suggestion).toHaveText(new RegExp(names.join("|")));
  const first = (await suggestion.textContent()) ?? "";

  // Act: skip, then undo
  await page.getByRole("button", { name: "Đổi quán khác" }).click();

  // Assert
  const second = names.find((n) => n !== first) ?? "";
  await expect(suggestion).toHaveText(second);
  await expect(page.getByText(`${partners.em.name} bỏ qua`)).toBeVisible();

  await page.getByRole("button", { name: "Quay lại" }).click();
  await expect(suggestion).toHaveText(first);

  // Act: lock it in
  await page.getByRole("button", { name: "Chốt quán này" }).click();

  // Assert
  await expect(page.getByText(`Hôm nay ăn ${first}`)).toBeVisible();
  await expect(page.getByText(`${partners.em.name} chốt lúc`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Đã chốt hôm nay" })).toBeDisabled();
});
