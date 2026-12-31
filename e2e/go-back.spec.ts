import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

async function openEditFromHome(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const name = `Quay lại ${Date.now()}`;
  await page.request.post("/api/places", { data: { name } });
  await page.goto("/");
  await page.getByRole("link", { name }).first().click();
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await expect(page.getByLabel("Tên quán *")).toHaveValue(name);
  return name;
}

const onDetail = /\/place\?id=/;
const onHome = /:\d+\/$/;

test("after the back button of the edit page, going back does not open the edit page again", async ({ page }) => {
  // Arrange
  await openEditFromHome(page);

  // Act
  await page.getByRole("link", { name: "Quay lại" }).click();
  await expect(page).toHaveURL(onDetail);
  await page.goBack();

  // Assert
  await expect(page).toHaveURL(onHome);
});

test("after saving a place, going back leaves the place", async ({ page }) => {
  // Arrange
  const name = await openEditFromHome(page);
  await page.getByLabel("Tên quán *").fill(`${name} mới`);

  // Act
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page).toHaveURL(onDetail);
  await expect(page.getByRole("heading", { name: `${name} mới` })).toBeVisible();
  await page.goBack();

  // Assert
  await expect(page).toHaveURL(onHome);
});

test("the back button of an edit page opened on its own does not leave the edit page behind", async ({ page }) => {
  // Arrange
  await openEditFromHome(page);
  const edit = page.url();
  await page.goto("/tags");
  await page.goto(edit);

  // Act
  await page.getByRole("link", { name: "Quay lại" }).click();
  await expect(page).toHaveURL(onDetail);
  await page.goBack();

  // Assert
  await expect(page).toHaveURL(/\/tags$/);
});

test("the back button of a place leads back to the filtered list", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const tag = `lọc${Date.now()}`;
  const wanted = `Bún ${tag}`;
  const other = `Phở ${Date.now()}`;
  await page.request.post("/api/places", { data: { name: wanted, tags: [tag] } });
  await page.request.post("/api/places", { data: { name: other } });
  const cards = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem");
  await page.goto("/");
  await expect(cards.filter({ hasText: other })).toHaveCount(1);
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByRole("button", { name: tag }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(cards).toHaveCount(1);
  const filtered = page.url();

  // Act
  await cards.getByRole("link").click();
  await expect(page).toHaveURL(onDetail);
  await page.getByRole("link", { name: "Quay lại" }).click();

  // Assert
  await expect(page).toHaveURL(filtered);
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(wanted);
});
