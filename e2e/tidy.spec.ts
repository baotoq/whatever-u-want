import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";
import { shiftBack } from "./shifttime";

type Today = { suggestion: { id: string } | null; exhausted: boolean };

test.use({ geolocation: { latitude: 10.795, longitude: 106.7218 }, permissions: ["geolocation"] });

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function addPlace(page: Page, data: { name: string; note?: string; area?: string; tags?: string[] }) {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

async function openPlace(page: Page, id: string, name: string) {
  await page.goto(`/place?id=${id}`);
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

async function forgetToday(page: Page) {
  const { items, today } = (await (await page.request.get("/api/picks")).json()) as {
    items: { id: string; day: string }[];
    today: string;
  };
  for (const pick of items.filter((p) => p.day === today)) await page.request.delete(`/api/picks/${pick.id}`);
}

async function suggestToday(page: Page, id: string) {
  let today = (await (await page.request.get("/api/today")).json()) as Today;
  while (today.suggestion?.id !== id) {
    const res = today.suggestion
      ? await page.request.post("/api/today/change", { data: { placeId: today.suggestion.id } })
      : await page.request.post("/api/today/restart");
    expect(res.ok()).toBeTruthy();
    today = (await res.json()) as Today;
  }
}

const tag = (page: Page, name: string) => page.getByRole("article").getByText(name, { exact: true });
const area = (page: Page) => page.locator("dl > div").filter({ hasText: /^Khu vực/ }).getByRole("definition");
const turnedDown = (page: Page) => page.getByText(/Bị đổi \d+ ngày gần đây/);

test("a place saved with only a name and a note gets its tag and area", async ({ page }) => {
  const name = `Lẩu Cô Ba ${Date.now()}`;

  // Arrange
  await signIn(page);
  await page.goto("/places/new");

  // Act
  await page.getByLabel("Tên quán *").fill(name);
  await page.getByLabel("Ghi chú").fill("12 Lê Lợi, Quận 1");
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(tag(page, "lẩu")).toBeVisible();
  await expect(area(page)).toHaveText(/^Quận 1$/i);
  await expect(page.getByText("App tự điền tag và khu vực")).toBeVisible();
});

test("what a partner chose stays", async ({ page }) => {
  const name = `Lẩu Tự Chọn ${Date.now()}`;

  // Arrange
  await signIn(page);

  // Act
  const id = await addPlace(page, { name, note: "Quận 1", area: "Khu nhà mình", tags: ["cay"] });
  await openPlace(page, id, name);

  // Assert
  await expect(tag(page, "cay")).toBeVisible();
  await expect(tag(page, "lẩu")).toHaveCount(0);
  await expect(area(page)).toHaveText("Khu nhà mình");
  await expect(page.getByText("App tự điền")).toHaveCount(0);
});

test("a place saved before this feature is filled in when the app opens", async ({ page }) => {
  const name = `Lẩu Quán Cũ ${Date.now()}`;

  // Arrange
  await signIn(page);
  const id = await addPlace(page, { name, note: "Quận 1" });
  shiftBack("untidied", id, 10);

  // Act
  await page.goto("/");

  // Assert
  const item = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  await expect(item.getByText("lẩu", { exact: true })).toBeVisible();
  await expect(item).toContainText(/quận 1/i);
});

test("setting the position fills in the area", async ({ page }) => {
  const name = `Cô Tư ${Date.now()}`;

  // Arrange
  await signIn(page);
  const id = await addPlace(page, { name });
  await openPlace(page, id, name);
  await expect(page.getByText("App tự điền")).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Đang ở quán này" }).click();
  await page.getByRole("button", { name: "Lưu vị trí" }).click();

  // Assert
  await expect(area(page)).toHaveText(/^Bình Thạnh$/i);
  await expect(page.getByText("App tự điền khu vực")).toBeVisible();
});

test("a tag and an area a partner removed do not come back", async ({ page }) => {
  const name = `Lẩu Sai Tag ${Date.now()}`;

  // Arrange
  await signIn(page);
  const id = await addPlace(page, { name, note: "Quận 1" });
  await page.goto(`/places/${id}/edit`);

  // Act
  await page.getByRole("button", { name: "Bỏ tag lẩu" }).click();
  await page.getByLabel("Khu vực").fill("");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(tag(page, "lẩu")).toHaveCount(0);
  await expect(area(page)).toHaveCount(0);
  await expect(page.getByText("App tự điền")).toHaveCount(0);

  // Act
  await page.getByRole("link", { name: "Sửa" }).click();
  await page.getByLabel("Ghi chú").fill("Quận 1, nước lẩu ngon");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  await expect(page.getByText("nước lẩu ngon")).toBeVisible();
  await expect(tag(page, "lẩu")).toHaveCount(0);
  await expect(area(page)).toHaveCount(0);
});

test("a place turned down on three days comes up less until a partner ends that", async ({ page }) => {
  const name = `Hay Bị Đổi ${Date.now()}`;

  // Arrange
  await signIn(page);
  const id = await addPlace(page, { name });
  await forgetToday(page);
  const card = page.getByRole("region", { name: "Hôm nay" });

  // Act
  for (const daysAgo of [2, 1, 0]) {
    await suggestToday(page, id);
    await page.goto("/");
    await expect(card.getByRole("heading")).toHaveText(name);
    await card.getByRole("button", { name: "Đổi" }).click();
    await expect(card.getByText(name, { exact: true })).toHaveCount(0);
    if (daysAgo > 0) {
      shiftBack("turndown", id, daysAgo);
      await openPlace(page, id, name);
      await expect(turnedDown(page)).toHaveCount(0);
    }
  }
  await openPlace(page, id, name);

  // Assert
  await expect(turnedDown(page)).toHaveText("Bị đổi 3 ngày gần đây nên ít được gợi ý hơn.");

  // Act
  await page.getByRole("button", { name: "Gợi ý lại như thường" }).click();

  // Assert
  await expect(turnedDown(page)).toHaveCount(0);
  await openPlace(page, id, name);
  await expect(turnedDown(page)).toHaveCount(0);
});

test("places passed over in the picker count once another is chosen, and choosing one starts it again", async ({ page }) => {
  const run = `luot${Date.now()}`;

  // Arrange
  await signIn(page);
  const ids: Record<string, string> = {};
  for (const name of [`Bún ${run}`, `Cơm ${run}`]) ids[name] = await addPlace(page, { name, tags: [run] });
  await page.goto("/pick");
  await expect(page.getByRole("button", { name: "Đổi quán khác" })).toBeVisible();
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByRole("button", { name: run }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  const suggestion = page.getByRole("heading", { level: 2, name: run });
  await expect(suggestion).toBeVisible();
  const passed = (await suggestion.textContent()) ?? "";
  const chosen = Object.keys(ids).find((n) => n !== passed) ?? "";

  // Act: pass, take it back, pass again, choose the other one
  await page.getByRole("button", { name: "Đổi quán khác" }).click();
  await expect(suggestion).toHaveText(chosen);
  await page.getByRole("button", { name: "Quay lại" }).click();
  await expect(suggestion).toHaveText(passed);
  await page.getByRole("button", { name: "Đổi quán khác" }).click();
  await expect(suggestion).toHaveText(chosen);
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/picks")),
    page.getByRole("button", { name: "Chốt quán này" }).click(),
  ]);

  // Assert
  expect(request.postDataJSON()).toEqual({ placeId: ids[chosen], passed: [ids[passed]] });
  await expect(page.getByRole("button", { name: "Đã chốt hôm nay" })).toBeVisible();

  // Arrange: the same on two more days
  for (const daysAgo of [2, 1]) {
    shiftBack("turndown", ids[passed], daysAgo);
    const again = await page.request.post("/api/picks", { data: { placeId: ids[chosen], passed: [ids[passed]] } });
    expect(again.ok()).toBeTruthy();
  }
  await openPlace(page, ids[passed], passed);
  await expect(turnedDown(page)).toContainText("3 ngày");

  // Act
  await page.goto("/pick");
  await page.getByRole("button", { name: "Quay lại", exact: true }).click();
  await expect(suggestion).toHaveText(passed);
  await page.getByRole("button", { name: "Chốt quán này" }).click();
  await expect(page.getByRole("button", { name: "Đã chốt hôm nay" })).toBeVisible();

  // Assert
  await openPlace(page, ids[passed], passed);
  await expect(turnedDown(page)).toHaveCount(0);
});
