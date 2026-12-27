import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("one tap on a craving gives a place that fits it", async ({ page }) => {
  const stamp = Date.now();
  const soup = `Bánh canh ${stamp}`;
  const other = `Cô Ba ${stamp}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const { items } = (await (await page.request.get("/api/places")).json()) as { items: { id: string }[] };
  for (const { id } of items) await page.request.delete(`/api/places/${id}`);
  for (const name of [soup, other]) await page.request.post("/api/places", { data: { name } });
  await page.evaluate(() => localStorage.setItem("wuw.picker.filters", "price=over_500k"));
  await page.goto("/");

  // Act
  await page.getByRole("region", { name: "Đang thèm gì?" }).getByRole("link", { name: "Món nước" }).click();

  // Assert
  await expect(page.getByRole("heading", { level: 1, name: "Món nước" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: soup })).toBeVisible();
  await page.getByRole("button", { name: "Đổi quán khác" }).click();
  await expect(page.getByText("Không còn quán nào khác")).toBeVisible();

  // Act
  await page.goto("/pick?craving=spicy");

  // Assert
  await expect(page.getByText("Chưa lưu quán nào hợp món này")).toBeVisible();

  // Act
  await page.getByRole("link", { name: "Món nước" }).click();

  // Assert
  await expect(page.getByRole("heading", { level: 1, name: "Món nước" })).toBeVisible();
});
