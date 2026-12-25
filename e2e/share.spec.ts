import { devices, expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

test.use({ userAgent: devices["iPhone 15"].userAgent, permissions: ["clipboard-read", "clipboard-write"] });

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.em.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.em.name)).toBeVisible();
}

const mapsLink = (run: number) =>
  `https://www.google.com/maps/place/L%E1%BA%A9u+B%C3%B2+${run}/@10.7,106.6,15z` +
  `/data=!4m6!3m5!1s0x${run.toString(16)}:0x5!8m2!3d10.777928!4d106.701664`;

const inList = (page: Page, name: string) =>
  page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });

test("a link shared from another app is saved without opening the app", async ({ page, playwright, baseURL }) => {
  const run = Date.now();
  const name = `Lẩu Bò ${run}`;

  // Arrange
  await signIn(page);
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByRole("link", { name: "Lưu thẳng từ nút Chia sẻ" }).click();
  await page.getByRole("button", { name: "Chép khoá" }).click();
  await expect(page.getByText("Đã chép khoá")).toBeVisible();
  await expect(page.getByText("chưa dùng lần nào")).toBeVisible();
  const key = await page.evaluate(() => navigator.clipboard.readText());
  const phone = await playwright.request.newContext({ baseURL });
  const shortcut = await phone.get((await page.getByRole("link", { name: "Mở phím tắt" }).getAttribute("href")) ?? "");
  const shareSheet = (text: string) => phone.post("/api/share", { data: { key, text } });

  // Act: the shortcut has a key but no session
  const first = await shareSheet(`${name}\n${mapsLink(run)}`);
  const again = await shareSheet(mapsLink(run));
  const other = await shareSheet("trời đẹp ghê");

  // Assert
  expect(shortcut.headers()).toMatchObject({
    "content-type": "application/x-apple-shortcut",
    "content-disposition": expect.stringMatching(/^inline;/),
  });
  expect((await shortcut.body()).subarray(0, 4).toString()).toBe("AEA1");
  expect(await first.text()).toMatch(new RegExp(`^Đã lưu ${name}, quận 1\\.$`, "i"));
  expect(await again.text()).toBe(`${name} có trong danh sách rồi.`);
  expect(await other.text()).toBe("Không thấy link TikTok hay Google Maps nào.");
  await page.goto("/");
  await expect(inList(page, name)).toHaveCount(1);
  await expect(inList(page, name)).toContainText(`${partners.em.name} thêm`);

  // Act
  await page.goto("/share");
  await expect(page.getByText(/dùng lần cuối lúc \d/)).toBeVisible();
  await page.getByRole("button", { name: "Tắt" }).click();
  await expect(page.getByText("Đã tắt")).toBeVisible();
  const late = await shareSheet(mapsLink(run + 1));

  // Assert
  expect(late.status()).toBe(401);
  expect(await late.text()).toBe("Phím tắt này hết dùng được rồi, mở app cài lại nha.");
  await expect(page.getByText("Đang bật từ")).toHaveCount(0);
  await phone.dispose();
});
