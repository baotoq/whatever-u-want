import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

async function signIn(page: Page, who: keyof typeof partners) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners[who].passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners[who].name)).toBeVisible();
}

async function addCinema(page: Page, name: string) {
  const res = await page.request.post("/api/cinemas", { data: { name } });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

async function addSeat(page: Page, cinemaId: string, seat: object) {
  const res = await page.request.post(`/api/cinemas/${cinemaId}/seats`, { data: { distance: "fine", ...seat } });
  expect(res.ok()).toBeTruthy();
}

const tap = (page: Page, group: string | RegExp, name: string) =>
  page.getByRole("group", { name: group }).getByRole("button", { name, exact: true }).click();

const advice = (page: Page) => page.getByRole("region", { name: "Lần sau đặt ghế nào?" });

test("a good seat noted with taps is what the other phone says to book", async ({ page, browser }) => {
  const branch = `Vincom ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  await page.getByRole("navigation", { name: "Đi chơi" }).getByRole("link", { name: "Rạp phim" }).click();
  await page.getByRole("link", { name: "Thêm rạp" }).click();

  // Act
  await tap(page, "Chọn nhanh hệ thống rạp", "CGV");
  await page.getByLabel("Tên rạp").pressSequentially(branch);
  await tap(page, "Rạp này sao?", "Rạp lớn");
  await tap(page, "Rạp này sao?", "Rạp nhỏ");
  await page.getByRole("button", { name: "Lưu rạp" }).click();

  // Assert
  await expect(page.getByRole("heading", { level: 1, name: `CGV ${branch}` })).toBeVisible();
  await expect(page.getByText("Rạp nhỏ")).toBeVisible();
  await expect(page.getByText("Rạp lớn")).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Ghi ghế đã ngồi" }).click();
  await expect(page.getByRole("button", { name: "Lưu ghế" })).toBeDisabled();
  await tap(page, "Hàng ghế", "G");
  await tap(page, /Số ghế/, "8");
  await tap(page, /Số ghế/, "7");
  await tap(page, "Ngồi thấy sao?", "Đẹp");
  await tap(page, /^Phòng/, "3");
  await page.getByRole("button", { name: "Lưu ghế" }).click();

  // Assert
  await expect(advice(page)).toContainText("Đặt lại G7, G8");
  await expect(advice(page)).toContainText("Phòng 3");
  const em = await (await browser.newContext()).newPage();
  await signIn(em, "em");
  await em.goto("/cinemas");
  const card = em.getByRole("list", { name: "Danh sách rạp" }).getByRole("listitem").filter({ has: em.getByRole("heading", { name: `CGV ${branch}` }) });
  await expect(card).toContainText("Đặt lại G7, G8");
  await em.context().close();
});

test("bad seats turn into hints, and a removed one can be brought back", async ({ page }) => {
  // Arrange
  await signIn(page, "anh");
  const id = await addCinema(page, `Galaxy ${Date.now()}`);
  await addSeat(page, id, { row: "K", distance: "too_far" });
  await page.goto(`/cinemas/${id}`);
  await expect(advice(page)).toContainText("Lần sau ngồi gần màn hình hơn hàng K");

  // Act
  await page.getByRole("button", { name: "Ghi ghế đã ngồi" }).click();
  await tap(page, "Hàng ghế", "D");
  await tap(page, /Số ghế/, "1");
  await tap(page, "Ngồi thấy sao?", "Gần quá");
  await tap(page, "Ngồi thấy sao?", "Lệch qua bên");
  await page.getByRole("button", { name: "Lưu ghế" }).click();

  // Assert
  await expect(advice(page)).toContainText("Lần sau ngồi giữa hàng D và hàng K, vào giữa hơn");

  // Act
  await page.getByRole("button", { name: "Xoá ghế D1" }).click();

  // Assert
  await expect(advice(page)).toContainText("gần màn hình hơn hàng K");

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(advice(page)).toContainText("giữa hàng D và hàng K");
});

test("a pasted Maps link fills in the cinema, and an unsaved form is kept", async ({ page }) => {
  // Arrange
  await signIn(page, "anh");
  await page.route("**/api/maps/lookup", (route) =>
    route.fulfill({
      json: { link: "https://maps.app.goo.gl/rap", name: "CGV Aeon Tân Phú", area: "Tân Phú", mapsPlaceId: null, position: null, matches: [], reason: null },
    }),
  );
  await page.goto("/cinemas/new");
  await tap(page, "Chọn nhanh hệ thống rạp", "CGV");

  // Act
  await page.getByLabel("Link Google Maps").focus();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(() => navigator.clipboard.writeText("https://maps.app.goo.gl/rap"));
  await page.keyboard.press("ControlOrMeta+V");

  // Assert
  await expect(page.getByLabel("Tên rạp")).toHaveValue("CGV Aeon Tân Phú");
  await expect(page.getByLabel("Khu vực")).toHaveValue("Tân Phú");

  // Act
  await page.goto("/cinemas");
  await page.getByRole("link", { name: "Thêm rạp" }).click();

  // Assert
  await expect(page.getByText("Đây là phần lần trước chưa lưu.")).toBeVisible();
  await expect(page.getByLabel("Tên rạp")).toHaveValue("CGV Aeon Tân Phú");

  // Act
  await page.getByRole("link", { name: "Quay lại" }).click();
  await page.getByRole("button", { name: "Thoát, không lưu" }).click();
  await page.getByRole("link", { name: "Thêm rạp" }).click();

  // Assert
  await expect(page.getByLabel("Tên rạp")).toHaveValue("");
});

test("a cinema can be changed, removed and brought back, and is never a place to eat", async ({ page }) => {
  const name = `Beta ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  const id = await addCinema(page, name);
  await page.goto("/cinemas");
  const card = page.getByRole("list", { name: "Danh sách rạp" }).getByRole("listitem").filter({ hasText: name });
  await card.getByRole("link").click();

  // Act
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await page.getByLabel("Ghi chú").fill("Gửi xe ở hầm B2");
  await tap(page, "Rạp này sao?", "Xấu, cũ");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  await expect(page).toHaveURL(new RegExp(`/cinemas/${id}$`));
  await expect(page.getByText("Gửi xe ở hầm B2")).toBeVisible();
  await expect(page.getByText("Xấu, cũ")).toBeVisible();
  const places = (await (await page.request.get("/api/places")).json()) as { items: { name: string }[] };
  expect(places.items.map((p) => p.name)).not.toContain(name);

  // Act
  await page.getByRole("button", { name: "Xoá", exact: true }).click();

  // Assert
  await expect(page.getByText(`Đã xoá ${name}`)).toBeVisible();
  await expect(card).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(card).toHaveCount(1);
});
