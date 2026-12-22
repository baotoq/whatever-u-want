import { expect, test, type Browser, type Page } from "@playwright/test";
import { partners } from "./env";
import { shiftBack } from "./shifttime";

type Today = { suggestion: { id: string; name: string } | null; exhausted: boolean };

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

async function forgetToday(page: Page) {
  const { items, today } = (await (await page.request.get("/api/picks")).json()) as {
    items: { id: string; day: string }[];
    today: string;
  };
  for (const pick of items.filter((p) => p.day === today)) await page.request.delete(`/api/picks/${pick.id}`);
}

const card = (page: Page) => page.getByRole("region", { name: "Hôm nay" });

async function suggested(page: Page) {
  await expect(card(page).getByRole("button", { name: "Chốt" })).toBeEnabled();
  return (await card(page).getByRole("heading").textContent()) ?? "";
}

test("one tap locks in the suggestion both partners see", async ({ page, browser }) => {
  // Arrange
  await signIn(page, "anh");
  await addPlace(page, `Sẵn ${Date.now()}`);
  await forgetToday(page);
  const em = await otherPhone(browser);

  // Act
  await page.goto("/");
  await em.goto("/");

  // Assert
  const name = await suggested(page);
  await expect(card(em).getByRole("heading")).toHaveText(name);

  // Act
  await card(page).getByRole("button", { name: "Chốt" }).click();

  // Assert
  await expect(card(page).getByRole("heading")).toHaveText(`Hôm nay ăn ${name}`);
  await em.reload();
  await expect(card(em).getByRole("heading")).toHaveText(`Hôm nay ăn ${name}`);
  await expect(card(em)).toContainText(`${partners.anh.name} chốt lúc`);
  await expect(card(em).getByRole("link", { name: "Chọn bữa khác" })).toBeVisible();
  await em.context().close();
});

test("either partner changes the suggestion for both until nothing is left", async ({ page, browser }) => {
  // Arrange
  await signIn(page, "anh");
  await addPlace(page, `Đổi 1 ${Date.now()}`);
  await addPlace(page, `Đổi 2 ${Date.now()}`);
  await forgetToday(page);
  const em = await otherPhone(browser);
  await em.goto("/");
  const first = await suggested(em);

  // Act
  await card(em).getByRole("button", { name: "Đổi" }).click();

  // Assert
  await expect(card(em).getByRole("heading")).not.toHaveText(first);
  const second = (await card(em).getByRole("heading").textContent()) ?? "";
  await page.goto("/");
  await expect(card(page).getByRole("heading")).toHaveText(second);
  await expect(card(page)).toContainText(`${partners.em.name} đổi ${first}`);

  // Arrange: turn down the rest
  let today = (await (await page.request.get("/api/today")).json()) as Today;
  while (today.suggestion) {
    const res = await page.request.post("/api/today/change", { data: { placeId: today.suggestion.id } });
    today = (await res.json()) as Today;
  }
  await page.reload();
  await expect(card(page)).toContainText("Đổi hết quán rồi");

  // Act
  await card(page).getByRole("button", { name: "Xem lại từ đầu" }).click();

  // Assert
  await expect(card(page).getByRole("button", { name: "Chốt" })).toBeVisible();
  await em.context().close();
});

test("a place locked in yesterday is marked by itself and can be taken back", async ({ page }) => {
  const name = `Hôm qua ${Date.now()}`;

  // Arrange
  await signIn(page, "anh");
  const placeId = await addPlace(page, name);
  const pick = (await (await page.request.post("/api/picks", { data: { placeId } })).json()) as { id: string };
  shiftBack("pick", pick.id, 1);
  const status = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });

  // Act
  await page.goto("/");

  // Assert
  await expect(status).toContainText("Đã đi");
  await expect(page.getByText(`Hôm qua ăn ${name}`)).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Không đi" }).click();

  // Assert
  await expect(status).toContainText("Muốn thử");
  await expect(page.getByText(`Hôm qua ăn ${name}`)).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(status).toContainText("Đã đi");
  await expect(page.getByText(`Hôm qua ăn ${name}`)).toBeVisible();
});
