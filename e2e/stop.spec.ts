import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";
import { card } from "./plan";

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function addPlace(page: Page, data: { name: string; area: string; mapsUrl?: string }) {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

async function draw(page: Page, filters: object) {
  const answers = await Promise.all(
    Array.from({ length: 30 }, () => page.request.post("/api/picker/suggest", { data: { filters, exclude: [] } })),
  );
  const names = await Promise.all(answers.map(async (a) => ((await a.json()) as { place: { name: string } }).place.name));
  return [...new Set(names)].sort();
}

test("after the meal a café close by is named, and cafés are not drawn as the meal", async ({ page }) => {
  const run = Date.now();
  const area = `Phố ${run}`;
  const north = 16.5 + (run % 20_000) / 10_000;
  const metresAway = (metres: number) =>
    `https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d${north + metres / 111_195}!4d107.5`;

  // Arrange
  await signIn(page);
  const hotpot = await addPlace(page, { name: `Lẩu ${run}`, area, mapsUrl: metresAway(0) });
  await addPlace(page, { name: `Phở ${run}`, area, mapsUrl: metresAway(200) });
  await addPlace(page, { name: `Cà Phê ${run}`, area, mapsUrl: metresAway(400) });
  await addPlace(page, { name: `Chè ${run}`, area, mapsUrl: metresAway(2000) });
  await page.request.post("/api/picks", { data: { placeId: hotpot } });

  // Act
  await page.goto("/");
  const drawn = await draw(page, { area });
  const asked = await draw(page, { area, tags: ["cà phê"] });

  // Assert
  const stop = card(page).getByRole("list", { name: "Ăn xong ghé" });
  await expect(card(page).getByRole("heading")).toHaveText(`Hôm nay ăn Lẩu ${run}`);
  await expect(stop).toContainText(`Cà Phê ${run}`);
  await expect(stop).toContainText("cách 400 m");
  await expect(stop.getByRole("link", { name: `Chỉ đường tới Cà Phê ${run}` })).toHaveAttribute("href", metresAway(400));
  const backups = card(page).getByRole("list", { name: "Quán dự phòng" }).getByRole("listitem");
  await expect(backups).toHaveCount(1);
  await expect(backups).toContainText(`Phở ${run}`);
  expect(drawn).toEqual([`Lẩu ${run}`, `Phở ${run}`]);
  expect(asked).toEqual([`Cà Phê ${run}`]);

  // Act: they go to the café instead
  const cafe = await page.request.get(`/api/places?q=${encodeURIComponent(`Cà Phê ${run}`)}`);
  const [{ id }] = ((await cafe.json()) as { items: { id: string }[] }).items;
  await page.request.post("/api/picks", { data: { placeId: id } });
  await page.reload();

  // Assert
  await expect(card(page).getByRole("heading")).toHaveText(`Hôm nay ăn Cà Phê ${run}`);
  await expect(backups).toHaveCount(1);
  await expect(backups).toContainText(`Chè ${run}`);
  await expect(stop).toHaveCount(0);
});
