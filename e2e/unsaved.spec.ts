import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

const onDetail = /\/place\?id=/;
const onEdit = /\/edit$/;
const onHome = /:\d+\/$/;

const nameField = (page: Page) => page.getByLabel("Tên quán *");
const noteField = (page: Page) => page.getByLabel("Ghi chú");
const question = (page: Page) => page.getByRole("dialog", { name: "Thoát mà chưa lưu?" });
const kept = (page: Page) => page.getByText("Đây là phần lần trước chưa lưu.");

async function openEditFromHome(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const name = `Chưa lưu ${Date.now()}`;
  const res = await page.request.post("/api/places", { data: { name } });
  const { id } = (await res.json()) as { id: string };
  await page.goto("/");
  await page.getByRole("link", { name }).first().click();
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await expect(nameField(page)).toHaveValue(name);
  return { id, name };
}

test("the back button asks only when something was changed", async ({ page }) => {
  // Arrange
  await openEditFromHome(page);

  // Act
  await page.getByRole("link", { name: "Quay lại" }).click();

  // Assert
  await expect(page).toHaveURL(onDetail);
  await expect(question(page)).toBeHidden();

  // Act
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await noteField(page).fill("gửi xe bên hông");
  await page.getByRole("link", { name: "Quay lại" }).click();
  await question(page).getByRole("button", { name: "Ở lại sửa tiếp" }).click();

  // Assert
  await expect(page).toHaveURL(onEdit);
  await expect(noteField(page)).toHaveValue("gửi xe bên hông");

  // Act
  await page.getByRole("link", { name: "Quay lại" }).click();
  await question(page).getByRole("button", { name: "Thoát, không lưu" }).click();

  // Assert
  await expect(page).toHaveURL(onDetail);
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await expect(noteField(page)).toHaveValue("");
  await expect(kept(page)).toBeHidden();

  // Act
  await page.goBack();
  await expect(page).toHaveURL(onDetail);
  await page.goBack();

  // Assert
  await expect(page).toHaveURL(onHome);
});

test("a swipe back keeps the text, and the other partner's newer changes stay", async ({ page }) => {
  // Arrange
  const { id, name } = await openEditFromHome(page);
  await noteField(page).fill("gửi xe bên hông");

  // Act
  await page.goBack();

  // Assert
  await expect(page).toHaveURL(onDetail);
  await expect(page.getByText("Chưa lưu, nhưng chữ vẫn còn giữ")).toBeVisible();

  // Act
  await page.request.patch(`/api/places/${id}`, { data: { dishes: "bún riêu" } });
  await page.reload();
  await page.getByRole("link", { name: "Sửa", exact: true }).click();

  // Assert
  await expect(kept(page)).toBeVisible();
  await expect(noteField(page)).toHaveValue("gửi xe bên hông");
  await expect(page.getByRole("button", { name: "Bỏ món bún riêu" })).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Bỏ phần này" }).click();
  await expect(noteField(page)).toHaveValue("");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(noteField(page)).toHaveValue("gửi xe bên hông");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  await expect(page).toHaveURL(onDetail);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("gửi xe bên hông")).toBeVisible();
  await expect(page.getByText("bún riêu")).toBeVisible();
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await expect(noteField(page)).toHaveValue("gửi xe bên hông");
  await expect(kept(page)).toBeHidden();
});

test("one tap after a swipe back reopens the form, without a loop in the history", async ({ page }) => {
  // Arrange
  await openEditFromHome(page);
  await noteField(page).fill("quán ở lầu hai");
  await page.goBack();
  await expect(page).toHaveURL(onDetail);

  // Act
  await page.getByRole("button", { name: "Sửa tiếp" }).click();

  // Assert
  await expect(page).toHaveURL(onEdit);
  await expect(noteField(page)).toHaveValue("quán ở lầu hai");

  // Act
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page).toHaveURL(onDetail);
  await page.goBack();

  // Assert
  await expect(page).toHaveURL(onHome);
});

test("a new place survives a reload, and signing out clears it", async ({ page }) => {
  // Arrange
  await openEditFromHome(page);
  await page.goto("/places/new");
  const name = `Quán mới ${Date.now()}`;
  await nameField(page).fill(name);

  // Act
  await page.reload();

  // Assert
  await expect(kept(page)).toBeVisible();
  await expect(nameField(page)).toHaveValue(name);

  // Act
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await question(page).getByRole("button", { name: "Thoát, không lưu" }).click();

  // Assert
  await page.waitForURL("**/signin");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("wuw.draft.")))).toEqual([]);
});
