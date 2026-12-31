import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";
import { card, forgetMeals, moveDate, readToday, startPlan, weekday } from "./plan";

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function addPlace(page: Page, name: string) {
  const res = await page.request.post("/api/places", { data: { name } });
  return ((await res.json()) as { id: string }).id;
}

async function planFor(page: Page, offset: number) {
  await forgetMeals(page, "today");
  await startPlan(page);
  await moveDate(page, offset);
}

const lockButtons = (page: Page) => page.getByRole("button", { name: /^(Chốt|Đã chốt|Ăn hôm nay)/ });

test("with a date planned for later, a place is locked in for that day or eaten at today", async ({ page }) => {
  // Arrange
  await signIn(page);
  const id = await addPlace(page, `Hẹn trước ${Date.now()}`);
  await planFor(page, 2);
  await page.goto(`/place?id=${id}`);

  // Act
  await page.getByRole("button", { name: `Chốt tối ${weekday(2)}` }).click();

  // Assert
  await expect(page.getByRole("button", { name: `Đã chốt tối ${weekday(2)}` })).toBeDisabled();
  const planned = await readToday(page);
  expect(planned.suggestion?.id).toBe(id);
  expect(planned.plan.lockedBy?.displayName).toBe(partners.anh.name);
  expect(planned.pick).toBeNull();

  // Act
  await page.getByRole("button", { name: "Ăn hôm nay" }).click();

  // Assert
  await expect(page.getByRole("button", { name: "Đã chốt hôm nay" })).toBeDisabled();
  expect((await readToday(page)).pick?.place.id).toBe(id);
});

test("a rejected place cannot be locked in, also when it was rejected meanwhile", async ({ page }) => {
  // Arrange
  await signIn(page);
  const id = await addPlace(page, `Bị chê ${Date.now()}`);
  await planFor(page, 0);
  await page.goto(`/place?id=${id}`);
  await expect(page.getByRole("button", { name: "Chốt quán này" })).toBeEnabled();
  await page.request.post(`/api/places/${id}/blacklist`, { data: { reason: "" } });

  // Act
  await page.getByRole("button", { name: "Chốt quán này" }).click();

  // Assert
  await expect(page.getByText("Quán này vừa bị chê hoặc xoá, chọn quán khác nhé.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bỏ chê" })).toBeVisible();
  await expect(lockButtons(page)).toHaveCount(0);
  expect((await readToday(page)).pick).toBeNull();
});

test("a partner finds the place they have in mind and locks it in for today", async ({ page }) => {
  const name = `Thèm đúng quán ${Date.now()}`;

  // Arrange
  await signIn(page);
  await addPlace(page, name);
  await planFor(page, 0);
  await page.goto("/");

  // Act
  await page.getByRole("button", { name: "Chọn quán" }).click();

  // Assert
  const search = page.getByRole("searchbox", { name: "Tìm quán" });
  await expect(search).toBeFocused();
  await expect(search).toBeInViewport();

  // Act
  await page.keyboard.type(name);
  await expect(page).toHaveURL(/[?&]q=/);
  await page.getByRole("list", { name: "Danh sách quán" }).getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Chốt quán này" }).click();

  // Assert
  await expect(page.getByRole("button", { name: "Đã chốt hôm nay" })).toBeDisabled();
  await page.goto("/");
  await expect(card(page).getByRole("heading")).toHaveText(`Hôm nay ăn ${name}`);
});
