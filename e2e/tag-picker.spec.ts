import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("the tags of a place are buttons that come off with the x and go back on with one tap", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const data = { name: `Tag ${Date.now()}`, tags: ["lẩu"] };
  const { id } = (await (await page.request.post("/api/places", { data })).json()) as { id: string };
  await page.goto(`/places/${id}/edit`);
  // The dishes above the tags offer "lẩu" too.
  const suggested = page.getByRole("button", { name: "lẩu", exact: true }).last();
  const chosen = page.getByRole("button", { name: "Bỏ tag lẩu" });

  // Assert
  await expect(chosen).toHaveCSS("cursor", "pointer");

  // Act
  await chosen.click();

  // Assert
  await expect(chosen).toHaveCount(0);
  await expect(suggested).toHaveCSS("cursor", "pointer");

  // Act
  await suggested.focus();
  await page.keyboard.press("Enter");

  // Assert
  await expect(chosen).toBeVisible();
  await expect(page.getByLabel("Tag", { exact: true })).toBeFocused();
});

test("a tag tapped by accident stays, and one taken off comes back", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await page.goto("/places/new");
  const own = `riêng${Date.now()}`;
  const field = page.getByLabel("Tag", { exact: true });
  const chosen = page.getByRole("button", { name: `Bỏ tag ${own}` });
  await field.fill(own);
  await field.press("Enter");

  // Act
  await field.fill("a");
  await field.press("Backspace");
  await field.press("Backspace");

  // Assert
  await expect(chosen).toBeVisible();

  // Act
  await page.getByText(own, { exact: true }).click();

  // Assert
  await expect(chosen).toBeVisible();

  // Act
  await chosen.click();
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(chosen).toBeVisible();

  // Act
  await chosen.click();
  await page.getByRole("button", { name: own, exact: true }).click();

  // Assert
  await expect(chosen).toBeVisible();
});

test("saving a place without a name goes to the name", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await page.goto("/places/new");
  await page.getByLabel("Ghi chú").fill("chưa có tên");

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByLabel("Tên quán *")).toBeFocused();
});

test("a ready-made tag chosen in the form is on the place", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await page.goto("/places/new");
  const name = `Có sẵn ${Date.now()}`;
  await page.getByLabel("Tên quán *").fill(name);

  // Act
  await page.getByRole("button", { name: "hải sản", exact: true }).click();
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("hải sản", { exact: true })).toBeVisible();
});

test("popular food tags are ready to choose and stay on the place", async ({ page }) => {
  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await page.goto("/places/new");
  const name = `Phổ biến ${Date.now()}`;
  await page.getByLabel("Tên quán *").fill(name);

  // Act
  for (const tag of ["cơm", "món nước", "mì cay", "bánh mì", "gà rán", "pizza", "ốc", "healthy"]) {
    // The dishes above the tags offer some of these too.
    await page.getByRole("button", { name: tag, exact: true }).last().click();
    await expect(page.getByRole("button", { name: `Bỏ tag ${tag}` })).toBeVisible();
  }
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("gà rán", { exact: true })).toBeVisible();
});
