import { expect, test } from "@playwright/test";
import { partners } from "./env";
import { moveDate } from "./plan";

test("a lock-in shows in the history and can be deleted", async ({ page }) => {
  const tag = `hist${Date.now()}`;
  const name = `Phở ${tag}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await moveDate(page, 0);
  await page.getByRole("link", { name: "Thêm quán" }).click();
  await page.getByLabel("Tên quán *").fill(name);
  await page.getByLabel("Tag").fill(tag);
  await page.getByLabel("Tag").press("Enter");
  await page.getByRole("button", { name: "Lưu quán" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await page.goto("/pick");
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByRole("button", { name: tag }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  await page.getByRole("button", { name: "Chốt quán này" }).click();
  await expect(page.getByText(`Hôm nay ăn ${name}`)).toBeVisible();

  // Act
  await page.getByRole("link", { name: "Lịch sử" }).click();

  // Assert
  const today = page.locator("section").filter({ has: page.getByRole("heading", { name: "Hôm nay" }) });
  const entry = today.getByRole("listitem").filter({ hasText: name });
  await expect(entry).toBeVisible();
  await expect(entry).toContainText(`${partners.anh.name} chốt`);

  // Act
  await entry.getByRole("button", { name: "Xóa lần chốt này" }).click();
  await page.getByRole("button", { name: "Xóa lần chốt", exact: true }).click();

  // Assert
  await expect(page.getByText(`Đã xoá lần chốt ${name}`)).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: name })).toHaveCount(0);
});
