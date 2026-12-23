import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

const copy = (page: Page, text: string) => page.evaluate((t) => navigator.clipboard.writeText(t), text);

const inList = (page: Page, name: string) =>
  page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });

function mapsLink(run: string) {
  const id = `0x${Date.now().toString(16)}:0x1`;
  return (
    `https://www.google.com/maps/place/L%E1%BA%A9u+B%C3%B2+${run}/@10.7,106.6,15z` +
    `/data=!4m6!3m5!1s${id}!8m2!3d10.777928!4d106.701664`
  );
}

test("a copied Maps link is saved with one tap and can be undone", async ({ page }) => {
  const run = `dan${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, `Quán này nè ${mapsLink(run)}`);

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  const card = page.getByRole("dialog");
  await expect(card).toContainText("Đã lưu");
  await expect(card.getByLabel("Tên quán")).toHaveValue(`Lẩu Bò ${run}`);
  await expect(card).toContainText(/quận 1/i);
  await expect(card).toContainText("lẩu bò");

  // Act
  await card.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(page.getByText("Đã bỏ quán vừa lưu")).toBeVisible();
  await expect(inList(page, run)).toHaveCount(0);
});

test("the same link again shows the saved place instead of a second one", async ({ page }) => {
  const run = `trung${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, mapsLink(run));
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await expect(inList(page, run)).toHaveCount(1);

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toContainText("Có rồi nè");
  await expect(page.getByRole("dialog")).toContainText(`Lẩu Bò ${run}`);

  // Act
  await page.getByRole("button", { name: "Vẫn lưu" }).click();
  await page.getByRole("button", { name: "Xong" }).click();

  // Assert
  await expect(inList(page, run)).toHaveCount(2);
});

test("without a link in the clipboard a field opens, and a guessed name can be corrected", async ({ page }) => {
  const run = `ten${Date.now()}`;
  const link = `https://vt.tiktok.com/${run}/`;

  // Arrange
  await signIn(page);
  const created = await page.request.post("/api/places", { data: { name: `Quán ngon ${run}`, note: link } });
  const place = await created.json();
  await page.route("**/api/quick-add", (route) =>
    route.fulfill({ json: { place, guessedName: true, matches: [], reason: null } }),
  );
  await copy(page, "không có link");

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByLabel("Link", { exact: true }).fill(link);
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toContainText("Video không nói rõ tên quán");

  // Act
  await page.getByLabel("Tên quán").fill(`Bún Bò ${run}`);
  await page.getByRole("button", { name: "Xong" }).click();

  // Assert
  await inList(page, `Bún Bò ${run}`).getByRole("link").click();
  await expect(page.getByRole("link", { name: "Xem TikTok" })).toHaveAttribute("href", link);
});

test("a link that cannot be read saves nothing", async ({ page }) => {
  // Arrange
  await signIn(page);
  await copy(page, "https://www.google.com/maps/@10.7,106.6,15z");

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toContainText("Chưa lưu được");
  await expect(page.getByRole("link", { name: "Thêm bằng tay" })).toBeVisible();
});
