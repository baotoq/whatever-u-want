import { expect, test, type Page } from "./test";
import { partners } from "./env";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

// The name holds a dish, to see that nothing about food is saved with a shop or a cinema.
const mapsLink = (run: string) =>
  `https://www.google.com/maps/place/L%E1%BA%A9u+B%C3%B2+${run}/@10.7,106.6,15z` +
  `/data=!4m6!3m5!1s0x${Date.now().toString(16)}:0x2!8m2!3d10.777928!4d106.701664`;

async function paste(page: Page, link: string) {
  await page.evaluate((text) => navigator.clipboard.writeText(text), link);
  await page.getByRole("button", { name: "Dán link" }).click();
}

const card = (page: Page) => page.getByRole("dialog");
const choose = (page: Page, target: string) =>
  card(page).getByRole("group", { name: "Đây là chỗ gì?" }).getByRole("button", { name: target, exact: true }).click();
const chip = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true });

type Saved = { id: string; name: string; dishes?: string | null; tags: { name: string }[]; area: string; mapsUrl: string; traits: string[] };

async function saved(page: Page, path: string, run: string) {
  const { items } = (await (await page.request.get(path)).json()) as { items: Saved[] };
  return items.filter((item) => item.name.includes(run));
}

const foods = (page: Page, run: string) => saved(page, "/api/places", run);
const shops = (page: Page, run: string) => saved(page, "/api/places?kind=shopping", run);
const cinemas = (page: Page, run: string) => saved(page, "/api/cinemas", run);

test("a pasted link is saved as a shop, without anything about food", async ({ page }) => {
  const run = `tiem${Date.now()}`;

  // Arrange
  await signIn(page);
  await paste(page, mapsLink(run));
  await expect(chip(page, "Quán ăn")).toHaveAttribute("aria-pressed", "true");
  await expect(chip(page, "lẩu")).toBeVisible();

  // Act
  await choose(page, "Shopping");

  // Assert
  await expect(card(page)).toContainText("Đúng chỗ này không?");
  await expect(chip(page, "lẩu")).toHaveCount(0);
  await expect(card(page)).not.toContainText("lẩu bò");

  // Act
  await chip(page, "quần áo").click();
  await card(page).getByRole("button", { name: "Lưu chỗ" }).click();

  // Assert
  await expect(page.getByText(`Đã lưu Lẩu Bò ${run} vào Shopping`)).toBeVisible();
  const [shop] = await shops(page, run);
  expect(shop.tags.map((t) => t.name)).toEqual(["quần áo"]);
  expect(shop.dishes ?? "").toBe("");
  expect(await foods(page, run)).toHaveLength(0);

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(page.getByText("Đã bỏ chỗ vừa lưu")).toBeVisible();
  expect(await shops(page, run)).toHaveLength(0);
});

test("a pasted link is saved as a cinema and recognised the next time", async ({ page }) => {
  const run = `rap${Date.now()}`;
  const link = mapsLink(run);

  // Arrange
  await signIn(page);
  await paste(page, link);

  // Act
  await choose(page, "Rạp phim");
  await card(page).getByLabel("Tên rạp").fill(`CGV ${run}`);
  await chip(page, "Rạp lớn").click();
  await chip(page, "Rạp nhỏ").click();
  await card(page).getByRole("button", { name: "Lưu rạp" }).click();

  // Assert
  await expect(page.getByText(`Đã lưu CGV ${run} vào Rạp phim`)).toBeVisible();
  const [cinema] = await cinemas(page, run);
  expect(cinema).toMatchObject({ name: `CGV ${run}`, area: "Quận 1", mapsUrl: link, traits: ["small"] });
  expect(await foods(page, run)).toHaveLength(0);

  // Act
  await paste(page, link);

  // Assert
  await expect(card(page)).toContainText("Có rồi nè");
  await card(page).getByRole("link", { name: "Mở rạp này" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `CGV ${run}` })).toBeVisible();
});

test("undo takes a cinema just saved away again", async ({ page }) => {
  const run = `borap${Date.now()}`;

  // Arrange
  await signIn(page);
  await paste(page, mapsLink(run));
  await choose(page, "Rạp phim");
  await card(page).getByRole("button", { name: "Lưu rạp" }).click();
  await expect(page.getByText(`Đã lưu Lẩu Bò ${run} vào Rạp phim`)).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(page.getByText("Đã bỏ rạp vừa lưu")).toBeVisible();
  expect(await cinemas(page, run)).toHaveLength(0);
});

test("trying the other kinds loses nothing, and a failed save keeps the card", async ({ page }) => {
  const run = `doi${Date.now()}`;

  // Arrange
  await signIn(page);
  await page.route("**/api/cinemas", (route) => route.fulfill({ status: 500, json: { error: "internal" } }), { times: 1 });
  await paste(page, mapsLink(run));
  await card(page).getByLabel("Tên quán").fill(`Chỗ ${run}`);
  await chip(page, "vỉa hè").click();

  // Act
  await choose(page, "Rạp phim");
  await card(page).getByRole("button", { name: "Lưu rạp" }).click();

  // Assert
  await expect(page.getByText("Chưa lưu được, thử lại nhé.")).toBeVisible();
  await expect(card(page).getByLabel("Tên rạp")).toHaveValue(`Chỗ ${run}`);

  // Act
  await choose(page, "Quán ăn");

  // Assert
  await expect(chip(page, "vỉa hè")).toHaveAttribute("aria-pressed", "true");
  await card(page).getByRole("button", { name: "Lưu quán" }).click();
  await expect(card(page)).toHaveCount(0);
  const [place] = await foods(page, run);
  expect(place.tags.map((t) => t.name).sort()).toEqual(["lẩu", "vỉa hè"].sort());
  expect(await cinemas(page, run)).toHaveLength(0);
});

test("a link saved as a shop is recognised on the home screen", async ({ page }) => {
  const run = `coroi${Date.now()}`;
  const link = mapsLink(run);

  // Arrange
  await signIn(page);
  await page.request.post("/api/places", { data: { kind: "shopping", name: `Chợ ${run}`, mapsUrl: link } });

  // Act
  await paste(page, link);

  // Assert
  await expect(card(page)).toContainText(`Chợ ${run}`);
  await expect(card(page).getByRole("link", { name: "Mở chỗ này" })).toBeVisible();

  // Act
  await card(page).getByRole("button", { name: "Vẫn thêm" }).click();
  await card(page).getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(card(page)).toHaveCount(0);
  expect(await foods(page, run)).toHaveLength(1);
});
