import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("a place goes from want to try to regular and back, one tap each", async ({ page }) => {
  const name = `Quen ${Date.now()}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const { id } = (await (await page.request.post("/api/places", { data: { name } })).json()) as { id: string };
  const card = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  const level = (label: string) => page.getByRole("group", { name: "Trạng thái" }).getByRole("button", { name: label });
  await page.goto(`/place?id=${id}`);
  await expect(level("Muốn thử")).toHaveAttribute("aria-pressed", "true");

  // Act
  await level("Quán quen").click();

  // Assert
  await expect(level("Quán quen")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(card).toContainText("Quán quen");
  await expect(card).not.toContainText("Đã đi");

  // Act
  await card.getByRole("link").click();
  await level("Đã đi").click();

  // Assert
  await expect(level("Đã đi")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(card).toContainText("Đã đi");
  await expect(card).not.toContainText("Quán quen");
});

test("the list and the picker can be limited to regulars", async ({ page }) => {
  const tag = `quen${Date.now()}`;
  const regular = `Bún ${tag}`;
  const others = [`Cơm ${tag}`, `Phở ${tag}`];

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  for (const name of [regular, ...others]) {
    const { id } = (await (await page.request.post("/api/places", { data: { name, tags: [tag] } })).json()) as { id: string };
    if (name === regular) await page.request.put(`/api/places/${id}/regular`);
  }
  const limitToRegulars = async () => {
    await page.getByRole("button", { name: "Bộ lọc" }).click();
    await page.getByRole("button", { name: tag }).click();
    await page.getByRole("button", { name: "Quán quen" }).click();
    await page.getByRole("button", { name: "Xem kết quả" }).click();
  };

  // Act
  await page.goto("/");
  await limitToRegulars();

  // Assert
  const cards = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem");
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(regular);

  // Act
  await page.goto("/pick");
  await expect(page.getByRole("button", { name: "Đổi quán khác" })).toBeVisible();
  await limitToRegulars();

  // Assert
  await expect(page.getByRole("heading", { level: 2, name: regular })).toBeVisible();
  await page.getByRole("button", { name: "Đổi quán khác" }).click();
  await expect(page.getByText("Không còn quán nào khác")).toBeVisible();
});
