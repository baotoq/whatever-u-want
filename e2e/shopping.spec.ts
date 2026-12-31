import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

const mapsUrl = (id: string) =>
  `https://www.google.com/maps/place/Ch%E1%BB%A3+B%E1%BA%BFn+Th%C3%A0nh/@10,106,7z/data=!4m6!3m5!1s0x1:0x${id}!8m2!3d10.777928!4d106.701664`;

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

const add = async (page: Page, data: { kind?: string; name: string; tags?: string[]; mapsUrl?: string }) => {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
};

const shops = (page: Page) => page.getByRole("list", { name: "Danh sách chỗ shopping" }).getByRole("listitem");

test("a shop is saved from the home screen and is about shopping, not meals", async ({ page }) => {
  const name = `Tiệm vải ${Date.now()}`;

  // Arrange
  await signIn(page);

  // Act
  await page.getByRole("navigation", { name: "Đi chơi" }).getByRole("link", { name: "Shopping" }).click();
  await page.getByRole("link", { name: "Thêm chỗ" }).click();

  // Assert
  await expect(page.getByRole("heading", { name: "Thêm chỗ shopping" })).toBeVisible();
  await expect(page.getByLabel("Món", { exact: true })).toHaveCount(0);
  for (const tag of ["quần áo", "đồ Tết", "quà", "mỹ phẩm"]) await expect(page.getByRole("button", { name: tag, exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "cơm", exact: true })).toHaveCount(0);

  // Act
  await page.getByLabel("Tên chỗ *").fill(name);
  await page.getByRole("button", { name: "đồ Tết", exact: true }).click();
  await page.getByRole("button", { name: "Lưu chỗ" }).click();

  // Assert
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("đồ Tết", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Muốn ghé", pressed: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "Chấm điểm" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Chốt/ })).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Đã ghé" }).click();
  await expect(page.getByRole("button", { name: "Đã ghé", pressed: true })).toBeVisible();
  await page.getByRole("link", { name: "Quay lại" }).click();

  // Assert
  await expect(page).toHaveURL(/\/shopping$/);
  await expect(shops(page).filter({ hasText: name })).toContainText("Đã ghé");
});

test("shops and places to eat at do not mix", async ({ page }) => {
  const run = `lan${Date.now()}`;

  // Arrange
  await signIn(page);
  const shopId = await add(page, { kind: "shopping", name: `Chợ ${run}`, tags: [run] });
  await add(page, { name: `Phở ${run}`, tags: [run] });

  // Act and assert: the two lists
  await page.goto(`/?q=${run}`);
  await expect(page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem")).toHaveText([new RegExp(`Phở ${run}`)]);
  await page.goto(`/shopping?q=${run}`);
  await expect(shops(page)).toHaveText([new RegExp(`Chợ ${run}`)]);

  // Act and assert: the picker has only the place to eat at
  await page.goto("/pick");
  await expect(page.getByRole("button", { name: "Đổi quán khác" })).toBeVisible();
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.getByRole("button", { name: run }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(page.getByRole("heading", { level: 2, name: `Phở ${run}` })).toBeVisible();
  await page.getByRole("button", { name: "Đổi quán khác" }).click();
  await expect(page.getByText("Không còn quán nào khác")).toBeVisible();
  expect((await page.request.post("/api/picks", { data: { placeId: shopId } })).status()).toBe(404);
});

test("the shopping list is filtered by its own tags", async ({ page }) => {
  const run = `tag${Date.now()}`;

  // Arrange
  await signIn(page);
  await add(page, { kind: "shopping", name: `Áo ${run}`, tags: ["quần áo"] });
  await add(page, { kind: "shopping", name: `Son ${run}`, tags: ["mỹ phẩm"] });
  await page.goto(`/shopping?q=${run}`);
  await expect(shops(page)).toHaveCount(2);

  // Act
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await expect(page.getByRole("button", { name: "cơm", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "mỹ phẩm", exact: true }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();

  // Assert
  await expect(shops(page)).toHaveText([new RegExp(`Son ${run}`)]);
});

test("a pasted Maps link fills in a shop, and only another shop there counts as already saved", async ({ page }) => {
  const id = Date.now().toString(16);

  // Arrange
  await signIn(page);
  await add(page, { name: `Bún trong chợ ${id}`, mapsUrl: mapsUrl(id) });
  await page.goto("/places/new?kind=shopping");

  // Act
  await page.getByLabel("Link Google Maps").fill(mapsUrl(id));

  // Assert
  await expect(page.getByLabel("Tên chỗ *")).toHaveValue("Chợ Bến Thành");
  await expect(page.getByLabel("Khu vực")).toHaveValue("Quận 1");
  await expect(page.getByText("Chỗ này có trong danh sách rồi")).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Lưu chỗ" }).click();
  await expect(page.getByRole("heading", { name: "Chợ Bến Thành" })).toBeVisible();
  await page.goto("/places/new?kind=shopping");
  await page.getByLabel("Link Google Maps").fill(mapsUrl(id));

  // Assert
  await expect(page.getByText("Chỗ này có trong danh sách rồi")).toBeVisible();
});

test("editing and deleting a shop stay in the shopping corner", async ({ page }) => {
  const name = `Quà ${Date.now()}`;

  // Arrange
  await signIn(page);
  const id = await add(page, { kind: "shopping", name });
  await page.goto("/shopping");
  await shops(page).filter({ hasText: name }).getByRole("link").click();

  // Act
  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sửa chỗ shopping" })).toBeVisible();
  await page.getByRole("button", { name: "quà", exact: true }).click();
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  await expect(page).toHaveURL(new RegExp(`/place\\?id=${id}`));
  await expect(page.getByText("quà", { exact: true })).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Xoá", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xoá", exact: true }).click();

  // Assert
  await expect(page).toHaveURL(/\/shopping$/);
  await expect(shops(page).filter({ hasText: name })).toHaveCount(0);
  await page.goto("/removed");
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: name })).toContainText("Shopping");
});

test("an unsaved shop does not turn up in the form for a place to eat at", async ({ page }) => {
  // Arrange
  await signIn(page);
  await page.goto("/places/new?kind=shopping");
  await page.getByLabel("Tên chỗ *").fill("Tiệm chưa lưu");

  // Act and assert
  await page.goto("/places/new");
  await expect(page.getByLabel("Tên quán *")).toHaveValue("");
  await page.goto("/places/new?kind=shopping");
  await expect(page.getByLabel("Tên chỗ *")).toHaveValue("Tiệm chưa lưu");
});

test("the map and the tags of the shopping corner show only shops", async ({ page }) => {
  const run = `Map ${Date.now()}`;

  // Arrange
  await signIn(page);
  await add(page, { kind: "shopping", name: `Chợ ${run}` });
  await add(page, { name: `Phở ${run}` });
  await page.goto("/shopping");

  // Act
  await page.getByRole("link", { name: "Bản đồ" }).click();

  // Assert
  await expect(page.getByRole("heading", { name: "Bản đồ shopping" })).toBeVisible();
  const missing = page.getByRole("list", { name: "Chỗ chưa có vị trí" });
  await expect(missing.getByText(`Chợ ${run}`)).toBeVisible();
  await expect(missing.getByText(`Phở ${run}`)).toHaveCount(0);

  // Act
  await page.getByRole("link", { name: "Quay lại" }).click();
  await expect(page).toHaveURL(/\/shopping$/);
  await page.getByRole("link", { name: "Tag", exact: true }).click();
  await page.getByLabel("Tên tag mới").fill(run);
  await page.getByRole("button", { name: "Thêm" }).click();

  // Assert
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: run })).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "đồ Tết" })).toBeVisible();
  await page.goto("/tags");
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "hẹn hò" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: run })).toHaveCount(0);
});
