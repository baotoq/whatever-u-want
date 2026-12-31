import { expect, test } from "@playwright/test";
import { partners } from "./env";
import { moveDate } from "./plan";
import { shiftBack } from "./shifttime";

test("a place not picked for over 60 days comes back in Nhớ quán cũ until it is locked in", async ({ page }) => {
  const run = Date.now();
  const old = `Bún cũ ${run}`;
  const recent = `Bún mới ${run}`;

  // Arrange
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  await moveDate(page, 0);
  for (const [name, days] of [[old, 61], [recent, 60]] as const) {
    const created = await page.request.post("/api/places", { data: { name } });
    const { id } = (await created.json()) as { id: string };
    await page.request.put(`/api/places/${id}/status`, { data: { status: "been_there" } });
    shiftBack("place", id, days);
  }

  // Act
  await page.getByRole("link", { name: "Nhớ quán cũ" }).click();

  // Assert
  const entry = page.getByRole("main").getByRole("listitem").filter({ hasText: old });
  await expect(entry).toContainText("Chưa chốt lần nào");
  await expect(page.getByText(recent)).toHaveCount(0);

  // Act
  await entry.getByRole("button", { name: "Chốt quán này" }).click();

  // Assert
  await expect(page.getByText(`Đã chốt ${old} cho hôm nay`)).toBeVisible();
  await expect(entry).toHaveCount(0);
});
