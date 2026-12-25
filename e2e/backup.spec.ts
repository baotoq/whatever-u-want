import { expect, test, type Browser, type Page } from "@playwright/test";
import { partners } from "./env";
import { card } from "./plan";

const { anh, em } = partners;

async function signIn(page: Page, who: keyof typeof partners) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners[who].passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners[who].name)).toBeVisible();
}

async function otherPhone(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, "em");
  return page;
}

async function addPlace(page: Page, data: { name: string; area: string; mapsUrl?: string }) {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

const backups = (page: Page) => card(page).getByRole("list", { name: "Quán dự phòng" }).getByRole("listitem");
const meal = (page: Page) => card(page).getByRole("heading");

test("a closed place is swapped for one nearby with one tap on both phones", async ({ page, browser }) => {
  const run = Date.now();
  const area = `Khu ${run}`;
  const north = 14 + (run % 20_000) / 10_000;
  const metresAway = (metres: number) =>
    `https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d${north + metres / 111_195}!4d108.2`;

  // Arrange
  await signIn(page, "anh");
  const phone = await otherPhone(browser);
  const closed = await addPlace(page, { name: `Đóng cửa ${run}`, area, mapsUrl: metresAway(0) });
  await addPlace(page, { name: `Gần ${run}`, area, mapsUrl: metresAway(300) });
  await addPlace(page, { name: `Cùng khu ${run}`, area });
  await addPlace(page, { name: `Xa ${run}`, area, mapsUrl: metresAway(5000) });
  const bad = await addPlace(page, { name: `Dở ${run}`, area, mapsUrl: metresAway(100) });
  await phone.request.put(`/api/places/${bad}/rating`, { data: { value: "bad" } });
  await page.request.post("/api/picks", { data: { placeId: closed } });

  // Act
  await page.goto("/");
  await phone.goto("/");

  // Assert
  for (const p of [page, phone]) {
    await expect(meal(p)).toHaveText(`Hôm nay ăn Đóng cửa ${run}`);
    await expect(backups(p)).toHaveCount(2);
    await expect(backups(p).nth(0)).toContainText(`Gần ${run}`);
    await expect(backups(p).nth(0)).toContainText("cách 300 m");
    await expect(backups(p).nth(1)).toContainText(`Cùng khu ${run}`);
    await expect(backups(p).nth(1)).toContainText(`cùng ${area}`);
  }

  // Act
  await card(phone).getByRole("button", { name: `Qua Gần ${run}` }).click();

  // Assert
  await expect(meal(phone)).toHaveText(`Hôm nay ăn Gần ${run}`);
  await expect(card(phone).getByRole("link", { name: "Mở Google Maps" })).toBeVisible();
  await page.reload();
  await expect(meal(page)).toHaveText(`Hôm nay ăn Gần ${run}`);
  await expect(card(page)).toContainText(`${em.name} chốt lúc`);
  await expect(backups(page)).toHaveCount(1);
  await expect(backups(page)).toContainText(`Cùng khu ${run}`);

  // Act
  await phone.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(meal(phone)).toHaveText(`Hôm nay ăn Đóng cửa ${run}`);
  await expect(card(phone)).toContainText(`${anh.name} chốt lúc`);

  // Act: one without a Maps link
  await card(phone).getByRole("button", { name: `Qua Cùng khu ${run}` }).click();

  // Assert
  await expect(meal(phone)).toHaveText(`Hôm nay ăn Cùng khu ${run}`);
  const way = new URL((await card(phone).getByRole("link", { name: "Mở Google Maps" }).getAttribute("href")) ?? "");
  expect(way.pathname).toBe("/maps/search/");
  expect(way.searchParams.get("query")).toBe(`Cùng khu ${run}, ${area}`);
  await phone.context().close();
});
