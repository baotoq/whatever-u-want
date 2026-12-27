import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("switch to English, keep it after a reload, and switch back", async ({ page }) => {
  const name = `Bún chả ${Date.now()}`;

  // Arrange
  await page.goto("/signin");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");

  // Act: choose English before signing in
  await page.getByRole("button", { name: "Switch to English" }).click();
  await page.getByLabel("Passcode").fill("not the passcode");
  await page.getByRole("button", { name: "Sign in" }).click();

  // Assert
  await expect(page.getByText("Wrong passcode.")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  // Act: sign in and add a place
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("link", { name: "Add place" }).click();
  await page.getByLabel("Name *").fill(name);
  await page.getByLabel("Dishes").fill("bún chả, nem");
  await page.getByRole("button", { name: "Save place" }).click();

  // Assert: the app is in English, what they typed is not touched
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("bún chả, nem")).toBeVisible();
  await expect(page.getByRole("button", { name: "Want to try", pressed: true })).toBeVisible();
  await expect(page.getByText(`Added by ${partners.anh.name}`)).toBeVisible();

  // Act: reload
  await page.reload();

  // Assert
  await expect(page.getByRole("button", { name: "Regular", exact: true })).toBeVisible();

  // Act: switch while a form is being filled in
  await page.goto("/places/new");
  await page.getByLabel("Name *").fill("half typed");
  await page.getByRole("button", { name: "Chuyển sang tiếng Việt" }).click();

  // Assert
  await expect(page.getByLabel("Tên quán *")).toHaveValue("half typed");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
});

test("the weekly reminder comes in the chosen language", async ({ request }) => {
  // Act
  const vietnamese = await (await request.get("/calendar/fri-dinner.ics")).text();
  const english = await (await request.get("/calendar/fri-dinner-en.ics")).text();

  // Assert
  expect(vietnamese).toContain("SUMMARY:Kèo tuần này");
  expect(english).toContain("SUMMARY:This week's date");
});
