import { expect, test } from "@playwright/test";
import { partners } from "./env";

test("a place is saved without scrolling down, also with the keyboard open", async ({ page }) => {
  const bottomOf = () =>
    page.getByRole("button", { name: "Lưu thay đổi" }).evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
  const showKeyboard = (height: number) =>
    page.evaluate((h) => {
      const view = window.visualViewport!;
      Object.defineProperty(view, "height", { configurable: true, get: () => window.innerHeight - h });
      view.dispatchEvent(new Event("resize"));
    }, height);

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const name = `Lưu ${Date.now()}`;
  const { id } = (await (await page.request.post("/api/places", { data: { name } })).json()) as { id: string };
  await page.goto(`/places/${id}/edit`);
  const save = page.getByRole("button", { name: "Lưu thay đổi" });

  // Assert
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight))
    .toBeGreaterThan(100);
  await expect(save).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  // Act
  await showKeyboard(300);

  // Assert
  const visible = (await page.evaluate(() => window.innerHeight)) - 300;
  await expect.poll(bottomOf).toBeLessThanOrEqual(visible);
  await expect.poll(bottomOf).toBeGreaterThan(visible - 40);

  // Act
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  // Assert
  await expect.poll(bottomOf).toBeLessThanOrEqual(visible);

  // Act
  await showKeyboard(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByLabel("Món", { exact: true }).fill("bún");
  await save.click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("bún", { exact: true })).toBeVisible();
});
