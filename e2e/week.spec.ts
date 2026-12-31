import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { partners } from "./env";
import { card, day, dayAndMonth, dayName, forgetMeals, moveDate, readToday, startPlan, suggest, weekday } from "./plan";
import { shiftBack } from "./shifttime";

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

async function addPlace(page: Page, name: string, tags: string[] = []) {
  const res = await page.request.post("/api/places", { data: { name, tags } });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

async function eat(page: Page, placeId: string, daysAgo: number) {
  const pick = (await (await page.request.post("/api/picks", { data: { placeId } })).json()) as { id: string };
  if (daysAgo > 0) shiftBack("pick", pick.id, daysAgo);
}

async function limitPickerTo(page: Page, tag: string) {
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByRole("button", { name: tag }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
}

const inList = (page: Page, name: string) =>
  page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
const sheet = (page: Page) => page.getByRole("dialog");
const lock = (page: Page) => card(page).getByRole("button", { name: "Chốt", exact: true });

test("a place locked in ahead waits for its day and then becomes that day's meal by itself", async ({ page, browser }) => {
  const name = `Kèo đầu ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  const id = await addPlace(page, name);
  await forgetMeals(page, "all");
  await startPlan(page);
  await suggest(page, id);
  const phone = await otherPhone(browser);

  // Act: nobody knows the day yet, so the app asks
  await page.goto("/");
  await expect(card(page)).toContainText("Đi hôm nào?");
  await lock(page).click();
  await sheet(page).getByRole("button", { name: "Mai" }).click();

  // Assert
  await expect(page.getByText(`Chốt ${name}, tối mai!`)).toBeVisible();
  await phone.goto("/");
  await expect(card(phone).getByRole("heading")).toHaveText(name);
  await expect(card(phone)).toContainText(`${anh.name} chốt lúc`);
  await expect(card(phone)).toContainText("Tối mai");
  await expect(inList(phone, name)).toContainText("Muốn thử");
  await phone.goto("/history");
  await expect(phone.getByText("Chưa chốt quán nào.", { exact: true })).toBeVisible();

  // Act: the next day
  shiftBack("plan", "1", 1);
  await phone.goto("/");

  // Assert
  await expect(card(phone).getByRole("heading")).toHaveText(`Hôm nay ăn ${name}`);
  await expect(card(phone)).toContainText(`${anh.name} chốt từ hôm qua`);

  // Act: the day after
  const { pick } = await readToday(page);
  shiftBack("pick", pick?.id ?? "", 1);
  shiftBack("plan", "1", 1);
  await page.goto("/");

  // Assert
  await expect(page.getByText(`Hôm qua ăn ${name}`)).toBeVisible();
  await expect(inList(page, name)).toContainText("Đã đi");
  await expect(card(page)).toContainText(`Tối ${weekday(6)}, ${dayAndMonth(6)}`);

  // Act: from now on one tap is enough
  await lock(page).click();

  // Assert
  await expect(card(page)).toContainText(`${anh.name} chốt lúc`);
  await expect(card(page)).toContainText(`Tối ${weekday(6)}, ${dayAndMonth(6)}`);
  await page.goto("/history");
  const entry = page.locator("section").filter({ has: page.getByRole("heading", { name: "Hôm qua" }) });
  await expect(entry.getByRole("listitem")).toContainText(name);
  await expect(entry.getByRole("listitem")).toContainText("Tối");
  await expect(entry.getByRole("listitem")).toContainText(`${anh.name} chốt từ`);
  await phone.context().close();
});

test("either partner moves, reopens or changes a date that was locked in", async ({ page, browser }) => {
  const run = Date.now();

  // Arrange
  await signIn(page, "anh");
  const id = await addPlace(page, `Hẹn 1 ${run}`);
  await forgetMeals(page, "today");
  await startPlan(page);
  await suggest(page, id);
  // Arrange: one place that suggest cannot have turned down
  await addPlace(page, `Hẹn 2 ${run}`);
  await moveDate(page, 1);
  const phone = await otherPhone(browser);
  await page.goto("/");
  await lock(page).click();
  await expect(card(page)).toContainText(`${anh.name} chốt lúc`);

  // Act
  await phone.goto("/");
  await card(phone).getByRole("button", { name: "Tối mai" }).click();
  await sheet(phone).getByRole("button", { name: "Trưa" }).click();
  await expect(sheet(phone).getByRole("button", { name: "Trưa" })).toHaveAttribute("aria-pressed", "true");
  await sheet(phone).getByRole("button", { name: dayName(3), exact: true }).click();
  await expect(sheet(phone).getByRole("button", { name: dayName(3), exact: true })).toHaveAttribute("aria-pressed", "true");
  await sheet(phone).getByRole("button", { name: "Xong" }).click();

  // Assert
  await page.reload();
  await expect(card(page)).toContainText(`Trưa ${weekday(3)}, ${dayAndMonth(3)}`);
  await expect(card(page)).toContainText(`${anh.name} chốt lúc`);

  // Act
  await card(phone).getByRole("button", { name: `Trưa ${weekday(3)}` }).click();
  await sheet(phone).getByRole("button", { name: "Bỏ chốt" }).click();

  // Assert
  await expect(lock(phone)).toBeVisible();
  await expect(card(phone).getByRole("heading")).toHaveText(`Hẹn 1 ${run}`);

  // Act
  await lock(phone).click();
  await expect(card(phone)).toContainText(`${em.name} chốt lúc`);
  await page.reload();
  await card(page).getByRole("button", { name: "Đổi" }).click();

  // Assert
  await expect(card(page)).toContainText(`(${anh.name} đổi Hẹn 1 ${run})`);
  await expect(lock(page)).toBeVisible();
  await phone.reload();
  await expect(card(phone)).toContainText(`(${anh.name} đổi Hẹn 1 ${run})`);
  await expect(card(phone)).toContainText(`Trưa ${weekday(3)}`);
  await phone.context().close();
});

test("the food of the last date comes up less, and the food fits lunch or dinner", async ({ page }) => {
  const run = Date.now();
  const [varied, fitting] = [`đổi món ${run}`, `hợp bữa ${run}`];
  const share = async (id: string, tag: string, meal: string) => {
    const rounds = 200;
    const drawn = await Promise.all(
      Array.from({ length: rounds }, async () => {
        const res = await page.request.post("/api/picker/suggest", { data: { filters: { tags: [tag] }, exclude: [], meal } });
        return ((await res.json()) as { place: { id: string } }).place.id;
      }),
    );
    return drawn.filter((d) => d === id).length / rounds;
  };

  // Arrange
  await signIn(page, "anh");
  await forgetMeals(page, "all");
  await eat(page, await addPlace(page, `Lẩu tuần trước ${run}`), 6);
  const hotpot = await addPlace(page, `Lẩu ${run}`, [varied]);
  await addPlace(page, `Nướng ${run}`, [varied]);
  const noodles = await addPlace(page, `Phở ${run}`, [fitting]);
  await addPlace(page, `Hải sản ${run}`, [fitting]);

  // Act
  const again = await share(hotpot, varied, "dinner");
  const forLunch = await share(noodles, fitting, "lunch");
  const forDinner = await share(noodles, fitting, "dinner");

  // Assert: about 20%, 69% and 31% are expected; 50% without these rules
  expect(again).toBeLessThan(0.4);
  expect(forLunch).toBeGreaterThan(forDinner);

  // Act: the picker asks for the meal of the date
  await moveDate(page, 2, "lunch");
  await page.goto("/");
  await expect(card(page)).toContainText("Trưa");
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith("/api/picker/suggest")),
    page.getByRole("link", { name: "Hôm nay ăn gì?" }).click(),
  ]);

  // Assert
  expect(request.postDataJSON()).toMatchObject({ meal: "lunch" });
});

test("the last date can still be rated or taken back days later", async ({ page, browser }) => {
  const name = `Mấy hôm trước ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  await forgetMeals(page, "all");
  await eat(page, await addPlace(page, name), 3);
  const phone = await otherPhone(browser);
  const line = (p: Page) => p.getByRole("region", { name: "Bữa gần nhất" });
  const said = new RegExp(`${weekday(-3)} ăn ${name}`, "i");

  // Act
  await page.goto("/");

  // Assert
  await expect(line(page)).toContainText(said);

  // Act
  await line(page).getByRole("button", { name: "Không đi" }).click();

  // Assert
  await expect(inList(page, name)).toContainText("Muốn thử");
  await expect(line(page)).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(line(page)).toContainText(said);
  await line(page).getByRole("button", { name: "Ngon" }).click();
  await expect(line(page).getByRole("button", { name: "Ngon" })).toHaveAttribute("aria-pressed", "true");
  await phone.goto("/");
  await expect(line(phone)).toContainText(`${anh.name}: 😋 Ngon`);
  await line(phone).getByRole("button", { name: "Ngon" }).click();

  // Assert: both have rated, nothing is left to do
  await expect(line(phone)).toHaveCount(0);
  await expect(inList(phone, name)).toContainText("Cả hai mê");
  await phone.context().close();
});

test("a place found in the picker or in Nhớ quán cũ is locked in for the date or for today", async ({ page }) => {
  const now = Date.now();
  const run = `keo${now}`;
  const old = `Quán xưa ${now}`;

  // Arrange
  await signIn(page, "anh");
  await addPlace(page, `Bún ${run}`, [run]);
  await addPlace(page, `Cơm ${run}`, [run]);
  const oldId = await addPlace(page, old);
  await page.request.put(`/api/places/${oldId}/status`, { data: { status: "been_there" } });
  shiftBack("place", oldId, 61);
  await forgetMeals(page, "today");
  await startPlan(page);
  await moveDate(page, 1);
  await page.goto("/pick");
  await limitPickerTo(page, run);
  const shown = page.getByRole("heading", { level: 2, name: run });
  await expect(shown).toBeVisible();
  const first = (await shown.textContent()) ?? "";

  // Act
  await page.getByRole("button", { name: "Chốt tối mai" }).click();

  // Assert
  await expect(page.getByText(`Tối mai ăn ${first}`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Đã chốt tối mai" })).toBeDisabled();

  // Act
  await page.getByRole("button", { name: "Đổi quán khác" }).click();
  await expect(shown).not.toHaveText(first);
  const second = (await shown.textContent()) ?? "";
  await page.getByRole("button", { name: "Ăn hôm nay" }).click();

  // Assert: today's meal does not touch the date
  await expect(page.getByText(`Hôm nay ăn ${second}`)).toBeVisible();
  await page.goto("/");
  await expect(card(page).getByRole("heading")).toHaveText(`Hôm nay ăn ${second}`);
  await expect(card(page)).toContainText(`Tối mai ăn ${first}`);

  // Act
  await forgetMeals(page, "today");
  await page.goto("/missed");
  await page.getByRole("main").getByRole("listitem").filter({ hasText: old }).getByRole("button", { name: "Chốt tối mai" }).click();

  // Assert
  await expect(page.getByText(`Chốt ${old}, tối mai!`)).toBeVisible();
  await page.goto("/");
  await expect(card(page).getByRole("heading")).toHaveText(old);
  await expect(card(page)).toContainText("Tối mai");
});

test.describe("on an iPhone", () => {
  test.use({ userAgent: devices["iPhone 15"].userAgent });

  test("the day sheet offers a weekly event for Apple and Google calendars", async ({ page, playwright, baseURL }) => {
    // Arrange
    await signIn(page, "anh");
    await addPlace(page, `Lịch ${Date.now()}`);
    await forgetMeals(page, "today");
    await moveDate(page, 2);
    await page.goto("/");

    // Act
    await card(page).getByRole("button", { name: `Tối ${weekday(2)}` }).click();

    // Assert
    const date = day(2).replaceAll("-", "");
    const google = new URL((await sheet(page).getByRole("link", { name: "Google Calendar" }).getAttribute("href")) ?? "");
    expect(Object.fromEntries(google.searchParams)).toMatchObject({
      dates: `${date}T113000Z/${date}T133000Z`,
      recur: "RRULE:FREQ=WEEKLY",
      details: expect.stringContaining(baseURL ?? ""),
    });
    const apple = (await sheet(page).getByRole("link", { name: "Lịch Apple" }).getAttribute("href")) ?? "";
    expect(apple).toMatch(/^webcal:/);

    // Act: the calendar app opens it without a session
    const calendarApp = await playwright.request.newContext();
    const res = await calendarApp.get(apple.replace("webcal:", "http:"));

    // Assert
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const event = await res.text();
    expect(event).toContain(`DTSTART:${date}T113000Z\r\n`);
    expect(event).toContain("RRULE:FREQ=WEEKLY\r\n");
    expect(event).toContain("TRIGGER:-PT3H\r\n");
    await calendarApp.dispose();
  });
});

test("elsewhere the day sheet offers Google Calendar only", async ({ page }) => {
  // Arrange
  await signIn(page, "anh");
  await addPlace(page, `Lịch khác ${Date.now()}`);
  await forgetMeals(page, "today");
  await moveDate(page, 2);
  await page.goto("/");

  // Act
  await card(page).getByRole("button", { name: `Tối ${weekday(2)}` }).click();

  // Assert
  await expect(sheet(page).getByRole("link", { name: "Google Calendar" })).toBeVisible();
  await expect(sheet(page).getByRole("link", { name: "Lịch Apple" })).toHaveCount(0);
});
