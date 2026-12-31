import { expect, test } from "@playwright/test";
import { e2eBucket, partners } from "./env";
import { card, forgetMeals } from "./plan";
import { shiftBack } from "./shifttime";

async function inBucket(address: string) {
  const keys = (await (await fetch(e2eBucket.AWS_ENDPOINT_URL_S3)).json()) as string[];
  const id = address.split("/").pop();
  return keys.filter((key) => key.includes(id!)).length;
}

const picture = "public/icons/icon-512.png";

test("a meal photo is added after a failed try, shown on the place, and removed", async ({ page, playwright, baseURL }) => {
  const name = `Phở ảnh ${Date.now()}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const created = await page.request.post("/api/places", { data: { name } });
  const place = (await created.json()) as { id: string };
  expect((await page.request.post("/api/picks", { data: { placeId: place.id } })).ok()).toBeTruthy();
  await page.route("**/api/picks/*/photo", (route) => route.fulfill({ status: 500, json: { error: "internal" } }), { times: 1 });
  await page.goto("/history");
  const entry = page.getByRole("main").getByRole("listitem").filter({ hasText: name });

  // Act
  await entry.getByLabel(`Chọn ảnh cho ${name}`).setInputFiles(picture);
  await entry.getByRole("button", { name: "Thử lại" }).click();

  // Assert
  const thumbnail = entry.getByRole("img", { name: `Ảnh món ở ${name}` });
  await expect(thumbnail).toBeVisible();
  await expect.poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(320);
  await page.goto(`/place?id=${place.id}`);
  await page.getByRole("button", { name: `Ảnh món ở ${name}` }).click();
  const full = page.getByRole("dialog").getByRole("img");
  await expect.poll(() => full.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(512);
  await expect(page.getByRole("dialog")).toContainText(`${partners.anh.name} thêm ảnh`);

  const address = await full.getAttribute("src");
  expect(await inBucket(address!)).toBe(2);
  const stranger = await playwright.request.newContext({ baseURL });
  expect((await stranger.get(address!)).status()).toBe(401);
  await stranger.dispose();

  await page.goto("/");
  const card = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  await expect.poll(() => card.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(320);

  // Act
  await page.goto("/history");
  await entry.getByRole("button", { name: `Ảnh món ở ${name}` }).click();
  await page.getByRole("button", { name: "Xoá ảnh" }).click();
  await page.getByRole("button", { name: "Xoá luôn" }).click();

  // Assert
  await expect(entry.getByRole("button", { name: "Thêm ảnh" })).toBeVisible();
  expect((await page.request.get(address!)).status()).toBe(404);
  expect(await inBucket(address!)).toBe(0);
});

test("a meal photo is added from the home screen, on the day and the day after", async ({ page }) => {
  const name = `Bún ảnh ${Date.now()}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await forgetMeals(page, "all");
  const place = (await (await page.request.post("/api/places", { data: { name } })).json()) as { id: string };
  const pick = (await (await page.request.post("/api/picks", { data: { placeId: place.id } })).json()) as { id: string };
  const lastMeal = page.getByRole("region", { name: "Bữa gần nhất" });
  await page.goto("/");

  // Act
  await expect(card(page).getByRole("button", { name: "Thêm ảnh" })).toBeEnabled();
  await card(page).getByLabel(`Chọn ảnh cho ${name}`).setInputFiles(picture);

  // Assert
  await expect(card(page).getByRole("img", { name: `Ảnh món ở ${name}` })).toBeVisible();

  // Arrange
  shiftBack("pick", pick.id, 1);
  await page.reload();

  // Act
  await lastMeal.getByRole("button", { name: `Ảnh món ở ${name}` }).click();
  await page.getByRole("button", { name: "Xoá ảnh" }).click();
  await page.getByRole("button", { name: "Xoá luôn" }).click();
  await expect(lastMeal.getByRole("button", { name: "Thêm ảnh" })).toBeEnabled();
  await lastMeal.getByLabel(`Chọn ảnh cho ${name}`).setInputFiles(picture);

  // Assert
  await expect(lastMeal.getByRole("img", { name: `Ảnh món ở ${name}` })).toBeVisible();
});

test("a place gets its own photo on its edit page, without any meal", async ({ page }) => {
  const name = `Cơm ảnh ${Date.now()}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const place = (await (await page.request.post("/api/places", { data: { name } })).json()) as { id: string };
  await page.route("**/api/places/*/picture", (route) => route.fulfill({ status: 500, json: { error: "internal" } }), { times: 1 });
  await page.goto(`/place?id=${place.id}`);
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  const section = page.getByRole("region", { name: "Ảnh của quán" });
  await expect(section.getByRole("button", { name: "Thêm ảnh" })).toBeEnabled();
  await page.getByLabel("Ghi chú").fill("đang gõ dở");

  // Act
  await section.getByLabel(`Chọn ảnh cho ${name}`).setInputFiles(picture);
  await section.getByRole("button", { name: "Thử lại" }).click();

  // Assert
  await expect(section.getByRole("button", { name: "Đổi ảnh" })).toBeVisible();
  await expect.poll(() => section.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(320);
  await expect(page.getByLabel("Ghi chú")).toHaveValue("đang gõ dở");
  const address = (await section.locator("img").getAttribute("src"))!.split("?")[0];
  expect(await inBucket(address)).toBe(2);

  // Act
  await page.getByRole("button", { name: "Lưu" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.locator(`img[src^="${address}"]`)).toBeVisible();
  await page.goto("/");
  const inList = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  await expect(inList.locator(`img[src^="${address}"]`)).toBeVisible();

  // Act
  await page.goto(`/places/${place.id}/edit`);
  await section.getByRole("button", { name: "Xoá ảnh" }).click();
  await section.getByRole("button", { name: "Xoá luôn" }).click();

  // Assert
  await expect(section.getByRole("button", { name: "Thêm ảnh" })).toBeVisible();
  await expect(section.locator("img")).toHaveCount(0);
  expect((await page.request.get(address)).status()).toBe(404);
  expect(await inBucket(address)).toBe(0);
});
