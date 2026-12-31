import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { partners } from "./env";
import { shiftBack } from "./shifttime";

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

async function addPlace(api: APIRequestContext, name: string, tags: string[]) {
  const res = await api.post("/api/places", { data: { name, tags } });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

async function rateThreePlaces(phones: Page[], tag: string, value: "good" | "bad") {
  const ids: string[] = [];
  for (const n of [1, 2, 3]) {
    const id = await addPlace(phones[0].request, `Quán ${tag} ${n}`, [tag]);
    for (const phone of phones) {
      const res = await phone.request.put(`/api/places/${id}/rating`, { data: { value } });
      expect(res.ok()).toBeTruthy();
    }
    ids.push(id);
  }
  return ids;
}

async function shareOf(page: Page, id: string, tag: string) {
  const rounds = 400;
  const drawn = await Promise.all(
    Array.from({ length: rounds }, async () => {
      const res = await page.request.post("/api/picker/suggest", { data: { filters: { tags: [tag] }, exclude: [] } });
      return ((await res.json()) as { place: { id: string } }).place.id;
    }),
  );
  return drawn.filter((d) => d === id).length / rounds;
}

const row = (page: Page, tag: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: tag });

test("new places of a kind both like come up more than those of a kind they dislike", async ({ page, browser }) => {
  const run = Date.now();
  const [liked, disliked, pool] = [`mê${run}`, `ngán${run}`, `mới${run}`];

  // Arrange
  await signIn(page, "anh");
  const em = await otherPhone(browser);
  const likedNew = await addPlace(page.request, `Quán mới ${liked}`, [liked, pool]);
  await addPlace(page.request, `Quán mới ${disliked}`, [disliked, pool]);

  // Act
  await rateThreePlaces([page, em], liked, "good");
  await rateThreePlaces([page, em], disliked, "bad");

  // Assert: about 69% is expected, 50% without learning
  expect(await shareOf(page, likedNew, pool)).toBeGreaterThan(0.55);
  await em.context().close();
});

test("the tag list shows what was learned and either partner can switch it off", async ({ page, browser }) => {
  const run = Date.now();
  const [liked, disliked, few] = [`thích${run}`, `chán${run}`, `ít${run}`];

  // Arrange
  await signIn(page, "anh");
  const em = await otherPhone(browser);
  const [eaten] = await rateThreePlaces([page, em], liked, "good");
  const [refused] = await rateThreePlaces([page, em], disliked, "bad");
  const few1 = await addPlace(page.request, `Quán ${few}`, [few]);
  await page.request.put(`/api/places/${few1}/rating`, { data: { value: "good" } });
  const res = await page.request.post("/api/picks", { data: { placeId: eaten, passed: [refused] } });
  shiftBack("pick", ((await res.json()) as { id: string }).id, 1);

  // Act
  await page.goto("/");
  await page.getByRole("link", { name: "Tag", exact: true }).click();

  // Assert
  await expect(row(page, liked).getByText("Hợp gu", { exact: true })).toBeVisible();
  await expect(row(page, liked)).toContainText("chốt 1 lần, bị đổi 0 ngày");
  await expect(row(page, disliked).getByText("Ít hợp gu", { exact: true })).toBeVisible();
  await expect(row(page, disliked)).toContainText("chốt 0 lần, bị đổi 1 ngày");
  await expect(row(page, few)).toBeVisible();
  await expect(row(page, few)).not.toContainText("gu");

  // Act
  await page.getByRole("button", { name: `Đừng tính gu ${liked}` }).click();

  // Assert
  await expect(row(page, liked)).toContainText("Không tính gu");
  await em.goto("/tags");
  await expect(row(em, liked)).toContainText("Không tính gu");

  // Act
  await em.getByRole("button", { name: `Tính gu lại cho ${liked}` }).click();

  // Assert
  await expect(row(em, liked).getByText("Hợp gu", { exact: true })).toBeVisible();
  await em.context().close();
});
