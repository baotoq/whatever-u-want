import { readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";
import { card, forgetMeals, moveDate, startPlan } from "./plan";

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function addPlaces(page: Page, run: string) {
  const places = [
    { name: `Phở Thìn ${run}`, area: "Quận 1", priceBand: "under_100k", tags: [run, "Cay"] },
    { name: `Bún bò ${run}`, area: "quan 1", priceBand: "from_100k_to_200k", tags: [run] },
    { name: `Cơm tấm ${run}`, area: "Bình Thạnh", dishes: "sườn, phở cuốn", tags: [run, "cay"] },
    { name: `Bò Wagyu ${run}`, priceBand: "over_500k", tags: [run] },
    { name: `Tôm hùm ${run}`, priceBand: "from_1m_to_2m", tags: [run] },
    { name: `Lẩu dê ${run}`, area: "Đà Lạt", tags: [run] },
  ];
  for (const p of places) {
    const res = await page.request.post("/api/places", { data: p });
    expect(res.ok()).toBeTruthy();
  }
  const list = await page.request.get(`/api/places?tag=${encodeURIComponent(run)}&q=${encodeURIComponent("lau de")}`);
  const [lau] = (await list.json()).items as { id: string }[];
  await page.request.post(`/api/places/${lau.id}/blacklist`, { data: { reason: "hôi" } });
}

async function readyOffline(page: Page, run: string) {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect
    .poll(() =>
      page.evaluate((lastAdded) => {
        const snapshot = JSON.parse(localStorage.getItem("wuw.snapshot") ?? "null");
        return snapshot?.places.find((p: { name: string }) => p.name === lastAdded)?.status;
      }, `Lẩu dê ${run}`),
    )
    .toBe("blacklisted");
}

const names = (page: Page) => page.locator('a[href^="/place?id="] p.font-medium').allTextContents();

test("the list, a detail view and disabled changes work offline", async ({ page, context }) => {
  const run = `off${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  await readyOffline(page, run);

  // Act
  await context.setOffline(true);
  await page.reload();

  // Assert
  await expect(page.getByText("Đang offline")).toBeVisible();
  await expect(page.getByRole("list", { name: "Danh sách quán" }).getByText(`Phở Thìn ${run}`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm quán" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Dán link" })).toBeDisabled();

  // Act
  await page.getByRole("list", { name: "Danh sách quán" }).getByText(`Phở Thìn ${run}`).click();

  // Assert
  await expect(page.getByRole("heading", { name: `Phở Thìn ${run}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Chê" })).toBeDisabled();
  await expect(page.getByRole("button", { name: /^(Chốt|Ăn hôm nay)/ }).first()).toBeDisabled();
  await expect(page.getByText("Cần có mạng để lưu thay đổi")).toBeVisible();
});

test("filters give the same places offline as online", async ({ page, context }) => {
  const run = `flt${Date.now().toString(36)}`;
  const combos = [
    `tag=${run}`,
    `tag=${run}&area=${encodeURIComponent("quận 1")}`,
    `tag=${run}&tag=cay`,
    `tag=${run}&price=under_100k`,
    `tag=${run}&price=from_500k_to_1m`,
    `tag=${run}&price=over_500k`,
    `tag=${run}&q=pho`,
    `tag=${run}&includeBlacklisted=true`,
    `tag=${run}&status=been_there`,
    `tag=${run}&regular=true&status=want_to_try`,
    `tag=${run}&regular=true`,
  ];

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  const { items } = (await (await page.request.get(`/api/places?tag=${run}&q=pho`)).json()) as { items: { id: string }[] };
  await page.request.put(`/api/places/${items[0].id}/regular`);
  const online: string[][] = [];
  for (const combo of combos) {
    // The page asks for every price above 500k when the filter is from before those prices.
    const asked = combo.replace("price=over_500k", "price=from_500k_to_1m&price=from_1m_to_2m&price=over_2m");
    const answer = (await (await page.request.get(`/api/places?${asked}`)).json()) as { items: { name: string }[] };
    const found = answer.items.map((p) => p.name).sort();
    await page.goto(`/?${combo}`);
    await expect.poll(async () => (await names(page)).sort(), combo).toEqual(found);
    online.push(found);
  }
  await readyOffline(page, run);

  // Act
  await context.setOffline(true);
  for (const [i, combo] of combos.entries()) {
    await page.goto(`/?${combo}`);
    await expect(page.getByText("Đang offline")).toBeVisible();
    await expect.poll(async () => (await names(page)).sort(), combo).toEqual(online[i]);
  }

  // Assert
  expect(online[0]).toHaveLength(5);
  expect(online[4]).toEqual([`Bò Wagyu ${run}`]);
  expect(online[5]).toEqual([`Bò Wagyu ${run}`, `Tôm hùm ${run}`]);
  expect(online.at(-1)).toHaveLength(1);
});

test("signing out offline leaves no place on the device", async ({ page, context }) => {
  const run = `out${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  await readyOffline(page, run);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("list", { name: "Danh sách quán" }).getByText(`Phở Thìn ${run}`)).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.waitForURL("**/signin");
  await page.goto("/");

  // Assert
  await expect(page.getByText("Cần có mạng để đăng nhập.").first()).toBeVisible();
  await expect(page.getByText(run)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("wuw.snapshot"))).toBeNull();

  // Act
  await context.setOffline(false);
  await page.goto("/");

  // Assert
  await page.waitForURL("**/signin");
  await expect.poll(async () => (await page.request.get("/api/auth/me")).status()).toBe(401);
});

test("the nearby list works offline", async ({ page, context }) => {
  const run = `gan${Date.now().toString(36)}`;

  // Arrange
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 10.771234, longitude: 106.691234 });
  await signIn(page);
  const mapsUrl = "https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d10.7739!4d106.6912";
  expect((await page.request.post("/api/places", { data: { name: `Quán gần ${run}`, mapsUrl } })).ok()).toBeTruthy();
  await addPlaces(page, run);
  await readyOffline(page, run);

  // Act
  await context.setOffline(true);
  await page.goto("/nearby");

  // Assert
  const entry = page.getByRole("list", { name: "Quán gần đây" }).getByRole("listitem").filter({ hasText: run });
  await expect(entry).toContainText("300 m");
});

test("the place for the date shows offline, also on a later day, with its buttons disabled", async ({ page, context }) => {
  const run = `the${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  await forgetMeals(page, "today");
  await startPlan(page);
  await moveDate(page, 1);
  await page.goto("/");
  await expect(card(page)).toContainText("Tối mai");
  await card(page).getByRole("button", { name: "Chốt", exact: true }).click();
  await expect(card(page)).toContainText("chốt lúc");
  await readyOffline(page, run);
  await expect
    .poll(() => page.evaluate(() => Boolean(JSON.parse(localStorage.getItem("wuw.snapshot") ?? "null")?.today.plan.lockedBy)))
    .toBe(true);
  const shown = (await card(page).getByRole("heading").textContent()) ?? "";
  await context.setOffline(true);

  // Act
  await page.reload();

  // Assert
  await expect(page.getByText("Đang offline")).toBeVisible();
  await expect(card(page).getByRole("heading")).toHaveText(shown);
  await expect(card(page)).toContainText("Tối mai");
  await expect(card(page)).toContainText("chốt lúc");
  await expect(card(page).getByRole("button", { name: "Đổi" })).toBeDisabled();

  // Act: the day itself
  await page.clock.setFixedTime(Date.now() + 86_400_000);
  await page.reload();

  // Assert
  await expect(card(page).getByRole("heading")).toHaveText(shown);
  await expect(card(page)).toContainText("Tối nay");
  await expect(card(page)).toContainText("chốt từ hôm qua");

  // Act: the day after
  await page.clock.setFixedTime(Date.now() + 2 * 86_400_000);
  await page.reload();

  // Assert
  await expect(page.getByRole("list", { name: "Danh sách quán" }).getByText(`Phở Thìn ${run}`)).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

test("today's backups show offline, without the tap", async ({ page, context }) => {
  const run = `phong${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  const found = await page.request.get(`/api/places?tag=${run}&q=${encodeURIComponent("pho thin")}`);
  const [pho] = (await found.json()).items as { id: string }[];
  await page.request.post("/api/picks", { data: { placeId: pho.id } });
  const backups = card(page).getByRole("list", { name: "Quán dự phòng" });
  await readyOffline(page, run);
  await expect(backups).toBeVisible();
  const shown = await backups.innerText();
  await context.setOffline(true);

  // Act
  await page.reload();

  // Assert
  await expect(page.getByText("Đang offline")).toBeVisible();
  await expect(card(page).getByRole("heading")).toHaveText(`Hôm nay ăn Phở Thìn ${run}`);
  expect(await backups.innerText()).toBe(shown);
  await expect(backups.getByRole("button").first()).toBeDisabled();
});

test("English stays on with no connection", async ({ page, context }) => {
  const run = `en${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  await readyOffline(page, run);
  await page.getByRole("button", { name: "Switch to English" }).click();

  // Act
  await context.setOffline(true);
  await page.reload();

  // Assert
  await expect(page.getByRole("status").getByText("Offline")).toBeVisible();
  await expect(page.getByRole("link", { name: "Nearby" })).toBeVisible();
});

test("an app left open moves to a new version on the next change of page, not while a form is open", async ({ page }) => {
  const run = `new${Date.now().toString(36)}`;
  const worker = "public/sw.js";
  const before = readFileSync(worker, "utf8");
  const isSameLoad = () => page.evaluate(() => "sameLoad" in window);

  // Arrange
  await signIn(page);
  await addPlaces(page, run);
  await readyOffline(page, run);
  await page.getByRole("link", { name: "Thêm quán" }).click();
  await page.getByLabel("Tên quán *").fill(run);
  await page.evaluate(() => {
    Object.assign(window, { sameLoad: true });
    navigator.serviceWorker.addEventListener("controllerchange", () => Object.assign(window, { newVersion: true }));
  });

  try {
    // Act
    writeFileSync(worker, before.replace(/const BUILD = "[^"]*"/, `const BUILD = "${run}"`));
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

    // Assert
    await expect.poll(() => page.evaluate(() => "newVersion" in window)).toBe(true);
    await expect(page.getByLabel("Tên quán *")).toHaveValue(run);
    expect(await isSameLoad()).toBe(true);

    // Act
    await page.getByRole("link", { name: "Quay lại" }).click();
    await page.getByRole("button", { name: "Thoát, không lưu" }).click();

    // Assert
    await expect.poll(() => isSameLoad().catch(() => true)).toBe(false);
    await expect(page.getByRole("list", { name: "Danh sách quán" })).toBeVisible();
  } finally {
    writeFileSync(worker, before);
  }
});

test("the shopping list works offline and stays out of the list of places to eat at", async ({ page, context }) => {
  const run = `shop${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  const res = await page.request.post("/api/places", { data: { kind: "shopping", name: `Chợ ${run}`, tags: ["quà"] } });
  expect(res.ok()).toBeTruthy();
  await addPlaces(page, run);
  await readyOffline(page, run);

  // Act
  await context.setOffline(true);
  await page.goto(`/shopping?q=${run}`);

  // Assert
  await expect(page.getByText("Đang offline")).toBeVisible();
  await expect.poll(() => names(page)).toEqual([`Chợ ${run}`]);
  await expect(page.getByRole("button", { name: "Thêm chỗ" })).toBeDisabled();

  // Act
  await page.goto(`/?q=${encodeURIComponent(run)}`);

  // Assert
  await expect(page.getByRole("list", { name: "Danh sách quán" }).getByText(`Phở Thìn ${run}`)).toBeVisible();
  expect(await names(page)).not.toContain(`Chợ ${run}`);
});
