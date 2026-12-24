import { expect, test, type Browser, type Page } from "@playwright/test";
import { partners } from "./env";
import { shiftBack } from "./shifttime";

async function signIn(page: Page, who: keyof typeof partners) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners[who].passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners[who].name)).toBeVisible();
}

async function otherPhone(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, "em");
  return page;
}

async function addPlace(page: Page, name: string) {
  const res = await page.request.post("/api/places", { data: { name } });
  return ((await res.json()) as { id: string }).id;
}

async function eatYesterday(page: Page, placeId: string) {
  const pick = (await (await page.request.post("/api/picks", { data: { placeId } })).json()) as { id: string };
  shiftBack("pick", pick.id, 1);
}

const face = (page: Page, name: string) => page.getByRole("group", { name: "Chấm điểm" }).getByRole("button", { name });

test("each partner rates yesterday's meal with one tap", async ({ page, browser }) => {
  const name = `Chấm ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  await eatYesterday(page, await addPlace(page, name));
  const em = await otherPhone(browser);
  await page.goto("/");
  await expect(page.getByText(`Hôm qua ăn ${name}`)).toBeVisible();

  // Act
  await face(page, "Ngon").click();

  // Assert
  await expect(face(page, "Ngon")).toHaveAttribute("aria-pressed", "true");
  await em.goto("/");
  const line = em.getByRole("region", { name: "Bữa gần nhất" });
  await expect(line).toContainText(`${partners.anh.name}: 😋 Ngon`);
  await expect(face(em, "Ngon")).toHaveAttribute("aria-pressed", "false");

  // Act
  await face(em, "Ngon").click();

  // Assert
  const card = em.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  await expect(card).toContainText("Cả hai mê");

  // Act
  await face(em, "Ngon").click();

  // Assert
  await expect(card).not.toContainText("Cả hai mê");
  await expect(line).toContainText(`${partners.anh.name}: 😋 Ngon`);
  await em.context().close();
});

test("when both find a place bad, one tap blacklists it", async ({ page, browser }) => {
  const name = `Dở ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  const placeId = await addPlace(page, name);
  const em = await otherPhone(browser);
  await em.request.put(`/api/places/${placeId}/rating`, { data: { value: "bad" } });
  await em.context().close();
  await page.goto(`/place?id=${placeId}`);
  await expect(page.getByText(`${partners.em.name}: 😖 Dở`)).toBeVisible();

  // Act
  await face(page, "Dở").click();
  await page.getByRole("button", { name: "Chê luôn" }).click();

  // Assert
  await expect(page.getByText(`${partners.anh.name} chê lúc`)).toBeVisible();
  await expect(page.getByRole("group", { name: "Chấm điểm" })).toHaveCount(0);
});

test("a place without a meal can be rated and changed in its detail view", async ({ page }) => {
  // Arrange
  await signIn(page, "anh");
  const placeId = await addPlace(page, `Quán cũ ${Date.now()}`);
  await page.goto(`/place?id=${placeId}`);

  // Act
  await face(page, "Tạm").click();
  await expect(face(page, "Tạm")).toHaveAttribute("aria-pressed", "true");
  await face(page, "Ngon").click();
  await expect(face(page, "Ngon")).toHaveAttribute("aria-pressed", "true");
  await page.reload();

  // Assert
  await expect(face(page, "Ngon")).toHaveAttribute("aria-pressed", "true");
  await expect(face(page, "Tạm")).toHaveAttribute("aria-pressed", "false");
});
