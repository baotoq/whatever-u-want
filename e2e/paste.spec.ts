import { expect, test, type Page } from "./test";
import { partners } from "./env";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

const copy = (page: Page, text: string) => page.evaluate((t) => navigator.clipboard.writeText(t), text);

const inList = (page: Page, name: string) =>
  page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });

async function savedPlaces(page: Page, name: string) {
  const { items } = (await (await page.request.get("/api/places")).json()) as {
    items: { name: string; tags: { name: string }[] }[];
  };
  return items.filter((p) => p.name.includes(name));
}

const draft = (place: { name: string; note: string }, rest: object = {}) => ({
  place: { ...place, area: null, dishes: null, tags: [] },
  guessedName: false,
  cover: "",
  suggestions: [],
  shopSuggestions: [],
  matches: [],
  cinemas: [],
  reason: null,
  ...rest,
});

function mapsLink(run: string) {
  const id = `0x${Date.now().toString(16)}:0x1`;
  return (
    `https://www.google.com/maps/place/L%E1%BA%A9u+B%C3%B2+${run}/@10.7,106.6,15z` +
    `/data=!4m6!3m5!1s${id}!8m2!3d10.777928!4d106.701664`
  );
}

test("a copied Maps link is saved only with the save button and can be undone", async ({ page }) => {
  const run = `dan${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, `Quán này nè ${mapsLink(run)}`);

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  const card = page.getByRole("dialog");
  await expect(card).toContainText("Đúng quán này không?");
  await expect(card.getByLabel("Tên quán")).toHaveValue(`Lẩu Bò ${run}`);
  await expect(card).toContainText(/quận 1/i);
  await expect(card).toContainText("lẩu bò");
  expect(await savedPlaces(page, run)).toHaveLength(0);

  // Act: a tap next to the card does not lose it
  await page.mouse.click(5, 5);
  await card.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(card).toHaveCount(0);
  await expect(inList(page, run)).toHaveCount(1);

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();

  // Assert
  await expect(page.getByText("Đã bỏ quán vừa lưu")).toBeVisible();
  await expect(inList(page, run)).toHaveCount(0);
});

test("closing the card saves nothing", async ({ page }) => {
  const run = `thoi${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, mapsLink(run));

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Thôi" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await savedPlaces(page, run)).toHaveLength(0);
});

test("suggested tags are added with a tap, and a found tag taken off stays off", async ({ page }) => {
  const run = `goiy${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, mapsLink(run));
  await page.getByRole("button", { name: "Dán link" }).click();
  const kinds = page.getByRole("group", { name: "Quán kiểu gì?" });
  const chip = (name: string) => kinds.getByRole("button", { name, exact: true });
  await expect(chip("lẩu")).toHaveAttribute("aria-pressed", "true");
  await expect(chip("vỉa hè")).toHaveAttribute("aria-pressed", "false");

  // Act
  await chip("vỉa hè").click();
  await chip("rẻ").click();
  await chip("đồ ngọt").click();
  await chip("đồ ngọt").click();
  await chip("lẩu").click();
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(inList(page, run)).toHaveCount(1);
  const [saved] = await savedPlaces(page, run);
  expect(saved.tags.map((t) => t.name).sort()).toEqual(["rẻ", "vỉa hè"].sort());
});

test("taking off every found tag leaves the place without tags", async ({ page }) => {
  const run = `trong${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, mapsLink(run));
  await page.getByRole("button", { name: "Dán link" }).click();

  // Act
  await page.getByRole("dialog").getByRole("button", { name: "lẩu", exact: true }).click();
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(inList(page, run)).toHaveCount(1);
  expect((await savedPlaces(page, run))[0].tags).toEqual([]);
});

test("when saving fails the card stays with what was changed", async ({ page }) => {
  const run = `loi${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, mapsLink(run));
  await page.route("**/api/quick-add/save", (route) => route.fulfill({ status: 500, json: { error: "internal" } }), { times: 1 });
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByLabel("Tên quán").fill(`Quán ${run}`);

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByText("Chưa lưu được, thử lại nhé.")).toBeVisible();
  await expect(page.getByLabel("Tên quán")).toHaveValue(`Quán ${run}`);

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(inList(page, `Quán ${run}`)).toHaveCount(1);
});

test("the same link again shows the saved place instead of a second one", async ({ page }) => {
  const run = `trung${Date.now()}`;

  // Arrange
  await signIn(page);
  await copy(page, mapsLink(run));
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByRole("button", { name: "Lưu quán" }).click();
  await expect(inList(page, run)).toHaveCount(1);

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toContainText("Có rồi nè");
  await expect(page.getByRole("dialog")).toContainText(`Lẩu Bò ${run}`);

  // Act
  await page.getByRole("button", { name: "Vẫn thêm" }).click();
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(inList(page, run)).toHaveCount(2);
});

test("without a link in the clipboard a field opens, and a guessed name can be corrected", async ({ page }) => {
  const run = `ten${Date.now()}`;
  const link = `https://vt.tiktok.com/${run}/`;

  // Arrange
  await signIn(page);
  await page.route("**/api/quick-add/read", (route) =>
    route.fulfill({ json: draft({ name: `Quán ngon ${run}`, note: link }, { guessedName: true }) }),
  );
  await copy(page, "không có link");

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();
  await page.getByLabel("Link", { exact: true }).fill(link);
  await page.getByRole("button", { name: "Đọc link" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toContainText("Video không nói rõ tên quán");

  // Act
  await page.getByLabel("Tên quán").fill(`Bún Bò ${run}`);
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await inList(page, `Bún Bò ${run}`).getByRole("link").click();
  await expect(page.getByRole("link", { name: "Xem TikTok" })).toHaveAttribute("href", link);
});

test("a link that cannot be read saves nothing", async ({ page }) => {
  // Arrange
  await signIn(page);
  await copy(page, "https://www.google.com/maps/@10.7,106.6,15z");

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  await expect(page.getByRole("dialog")).toContainText("Chưa lưu được");
  await expect(page.getByRole("link", { name: "Thêm bằng tay" })).toBeVisible();
});

test("the cover of a saved video shows in the list, on its page and disappears when it cannot load", async ({ page }) => {
  const run = `hinh${Date.now()}`;
  const link = `https://www.tiktok.com/@a/video/${Date.now()}`;
  const picture = "/api/pictures/0194a1b2-0000-7000-8000-000000000000";

  // Arrange
  await signIn(page);
  const created = await page.request.post("/api/places", { data: { name: `Lẩu ${run}`, note: link } });
  const place = { ...(await created.json()), picture };
  const withPicture = (p: { id: string }) => (p.id === place.id ? { ...p, picture } : p);
  await page.route(/\/api\/places(\?.*)?$/, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as { items: { id: string }[] };
    await route.fulfill({ response, json: { items: body.items.map(withPicture) } });
  });
  await page.route(`**/api/places/${place.id}`, (route) => route.fulfill({ json: place }));
  const cover = "https://p16.tiktokcdn.com/bia.jpg";
  await page.route(cover, (route) => route.fulfill({ path: "public/icons/icon-192.png" }));
  await page.route("**/api/quick-add/read", (route) =>
    route.fulfill({ json: draft({ name: place.name, note: link }, { cover }) }),
  );
  await page.route("**/api/quick-add/save", async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ cover, place: { name: place.name, note: link } });
    await route.fulfill({ status: 201, json: place });
  });
  await page.route("**/api/pictures/**", (route) => route.fulfill({ path: "public/icons/icon-192.png" }));
  await copy(page, link);
  const loaded = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  await expect.poll(() => page.getByRole("dialog").locator("img").evaluate(loaded)).toBe(true);
  await page.getByRole("button", { name: "Lưu quán" }).click();
  await expect.poll(() => inList(page, run).locator("img").evaluate(loaded)).toBe(true);
  await inList(page, run).getByRole("link").click();
  await expect(page.getByRole("heading", { name: `Lẩu ${run}` })).toBeVisible();
  await expect.poll(() => page.locator("article img").evaluate(loaded)).toBe(true);

  // Arrange
  await page.unroute("**/api/pictures/**");

  // Act: the picture does not exist on the server
  await page.goto("/");

  // Assert
  await expect(inList(page, run)).toBeVisible();
  await expect(inList(page, run).locator("img")).toHaveCount(0);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("a link of a blacklisted place shows who did it and why", async ({ page }) => {
  const run = `che${Date.now()}`;
  const link = mapsLink(run);

  // Arrange
  await signIn(page);
  const created = await page.request.post("/api/places", { data: { name: `Lẩu Bò ${run}`, mapsUrl: link } });
  const { id } = (await created.json()) as { id: string };
  await page.request.post(`/api/places/${id}/blacklist`, { data: { reason: "đông quá" } });
  await copy(page, link);

  // Act
  await page.getByRole("button", { name: "Dán link" }).click();

  // Assert
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Có rồi nè");
  await expect(dialog).toContainText(`${partners.anh.name} chê: đông quá`);
  await dialog.getByRole("button", { name: "Thôi" }).click();
  await expect(inList(page, run)).toHaveCount(0);
});
