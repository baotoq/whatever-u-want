import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("sign in, add a place, then blacklist it", async ({ page }) => {
  const name = `Pizza smoke ${Date.now()}`;

  // Arrange
  await page.goto("/");
  await expect(page).toHaveURL(/\/signin$/);

  // Act: sign in
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();

  // Assert
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();

  // Act: add a place with a new tag
  await page.getByRole("link", { name: "Thêm quán" }).click();
  await page.getByLabel("Tên quán *").fill(name);
  await page.getByLabel("Món", { exact: true }).fill("pizza 4 cheese");
  await page.getByLabel("Tag").fill("pizza");
  await page.getByLabel("Tag").press("Enter");
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByRole("button", { name: "Muốn thử", pressed: true })).toBeVisible();

  // Act: blacklist it with a reason
  await page.getByRole("button", { name: "Chê", exact: true }).click();
  await page.getByLabel("Lý do (không bắt buộc)").fill("đắt quá");
  await page.getByRole("button", { name: "Chê luôn" }).click();

  // Assert
  await expect(page.getByText(`${partners.anh.name} chê lúc`)).toBeVisible();
  await expect(page.getByText("“đắt quá”")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveCount(0);
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByLabel("Hiện cả quán đã chê").click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
});

test("a passcode typed before the page is ready signs in and stays out of the address", async ({ page }) => {
  const addresses: string[] = [];
  page.on("request", (r) => addresses.push(r.url()));

  // Arrange: the page shows, its scripts wait
  let release = () => {};
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/chunks/**", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("/signin", { waitUntil: "commit" });

  // Act
  const passcode = page.getByLabel("Passcode");
  await passcode.fill(partners.anh.passcode);
  await passcode.press("Enter");

  // Assert
  await expect(page.getByRole("button", { name: "Vào" })).toBeDisabled();
  await expect(passcode).toHaveValue(partners.anh.passcode);

  // Act
  release();
  await page.getByRole("button", { name: "Vào" }).click();

  // Assert
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  expect(addresses.filter((a) => a.includes(partners.anh.passcode))).toEqual([]);
});
