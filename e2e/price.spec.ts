import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

const addPlace = async (page: Page, data: { name: string; priceBand?: string; tags?: string[] }) => {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
};

const newBands = ["500k – 1 triệu", "1 – 2 triệu", "Trên 2 triệu"];

test("a place can be given each price above 500k", async ({ page }) => {
  // Arrange
  await signIn(page);
  const id = await addPlace(page, { name: `Giá ${Date.now()}` });

  for (const band of newBands) {
    // Act
    await page.goto(`/places/${id}/edit`);
    await page.getByLabel("Giá / người").click();
    await expect(page.getByRole("option")).toHaveText(["Chưa biết", "Dưới 100k", "100k – 200k", "200k – 500k", ...newBands]);
    await page.getByRole("option", { name: band }).click();
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    // Assert
    await expect(page).toHaveURL(/\/place\?id=/);
    await expect(page.getByText(band, { exact: true })).toBeVisible();
  }
});

test("a place saved as over 500k keeps that price until it is changed", async ({ page }) => {
  // Arrange
  await signIn(page);
  const id = await addPlace(page, { name: `Giá cũ ${Date.now()}`, priceBand: "over_500k" });

  // Act
  await page.goto(`/places/${id}/edit`);

  // Assert
  await expect(page.getByLabel("Giá / người")).toHaveText("Trên 500k");

  // Act
  await page.getByLabel("Giá / người").click();
  await page.getByRole("option", { name: "1 – 2 triệu" }).click();
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  await expect(page).toHaveURL(/\/place\?id=/);
  await expect(page.getByText("1 – 2 triệu", { exact: true })).toBeVisible();
});

test("a filter above 500k also finds places saved as over 500k", async ({ page }) => {
  const tag = `gia${Date.now()}`;

  // Arrange
  await signIn(page);
  await addPlace(page, { name: `Rẻ ${tag}`, priceBand: "from_200k_to_500k", tags: [tag] });
  await addPlace(page, { name: `Vừa ${tag}`, priceBand: "from_500k_to_1m", tags: [tag] });
  await addPlace(page, { name: `Sang ${tag}`, priceBand: "from_1m_to_2m", tags: [tag] });
  await addPlace(page, { name: `Cũ ${tag}`, priceBand: "over_500k", tags: [tag] });
  const cards = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem");
  await page.goto(`/?tag=${tag}`);
  await expect(cards).toHaveCount(4);

  // Act
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await expect(page.getByRole("button", { name: "Trên 500k" })).toHaveCount(0);
  await page.getByRole("button", { name: "500k – 1 triệu" }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();

  // Assert
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: `Vừa ${tag}` })).toBeVisible();
  await expect(cards.filter({ hasText: `Cũ ${tag}` })).toBeVisible();

  // Act: a filter remembered from before the new prices
  await page.goto(`/?tag=${tag}&price=over_500k`);

  // Assert
  await expect(cards).toHaveCount(3);
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  for (const band of newBands) await expect(page.getByRole("button", { name: band })).toHaveAttribute("aria-pressed", "true");
});
