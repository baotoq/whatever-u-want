import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("paste a Maps link, the place fills itself in and a second paste warns", async ({ page }) => {
  const tag = `maps${Date.now()}`;
  const placeId = `0x${Date.now().toString(16)}:0x1`;
  const link =
    `https://www.google.com/maps/place/Ph%E1%BB%9F+${tag}/@10.7,106.6,15z` +
    `/data=!4m6!3m5!1s${placeId}!8m2!3d10.777928!4d106.701664`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await page.getByRole("link", { name: "Thêm quán" }).click();

  // Act
  await page.getByLabel("Link Google Maps").fill(link);

  // Assert
  await expect(page.getByLabel("Tên quán *")).toHaveValue(`Phở ${tag}`);
  await expect(page.getByLabel("Khu vực")).toHaveValue(/quận 1/i);

  // Act: save, then paste the same link into a new form
  await page.getByRole("button", { name: "Lưu quán" }).click();
  await expect(page.getByRole("heading", { name: `Phở ${tag}` })).toBeVisible();
  await page.goto("/places/new");
  await page.getByLabel("Link Google Maps").fill(link);

  // Assert
  await expect(page.getByText("Quán này có trong danh sách rồi")).toBeVisible();
  await expect(page.getByRole("link", { name: "Mở quán này" })).toBeVisible();
});
