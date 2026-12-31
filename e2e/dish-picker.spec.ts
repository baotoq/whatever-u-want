import { expect, test, type Page } from "@playwright/test";
import { countDishes, dishes, groupDishes, knownDish, rankDishes, splitDishes } from "@/lib/dishes";
import { partners } from "./env";

const field = (page: Page) => page.getByRole("textbox", { name: "Món", exact: true });
const offered = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const chosen = (page: Page, name: string) => page.getByRole("button", { name: `Bỏ món ${name}`, exact: true });

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function dishesOf(page: Page) {
  await expect(page).toHaveURL(/\/place\?id=/);
  const id = new URL(page.url()).searchParams.get("id");
  return ((await (await page.request.get(`/api/places/${id}`)).json()) as { dishes: string }).dishes;
}

test("dishes are picked with taps only, and the name of the place brings its dish first", async ({ page }) => {
  // Arrange
  await signIn(page);
  await page.goto("/places/new");

  // Act
  await offered(page, "cơm tấm").click();
  await page.getByLabel("Tên quán *").fill(`Bánh canh cua ${Date.now()}`);
  await offered(page, "bánh canh cua").click();

  // Assert
  await expect(chosen(page, "cơm tấm")).toBeVisible();
  await expect(chosen(page, "bánh canh cua")).toBeVisible();
  await expect(offered(page, "cơm tấm")).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  expect(await dishesOf(page)).toBe("cơm tấm, bánh canh cua");
});

test("the full list picks several dishes at once and takes them off again", async ({ page }) => {
  // Arrange
  await signIn(page);
  await page.goto("/places/new");
  await page.getByLabel("Tên quán *").fill(`Danh sách ${Date.now()}`);
  await page.getByRole("button", { name: "Xem tất cả món" }).click();
  const list = page.getByRole("dialog", { name: "Chọn món" });

  // Act
  await list.getByRole("group", { name: "Món Nhật" }).getByRole("button", { name: "udon" }).click();
  await list.getByRole("button", { name: "tiramisu" }).click();
  await list.getByRole("button", { name: "kimbap" }).click();
  await list.getByRole("button", { name: "udon" }).click();

  // Assert
  await expect(list.getByRole("button", { name: "kimbap", pressed: true })).toBeVisible();
  await expect(list.getByRole("button", { name: "udon", pressed: false })).toBeVisible();

  // Act
  await list.getByRole("button", { name: "Xong · 2 món" }).click();

  // Assert
  await expect(list).toBeHidden();
  await expect(chosen(page, "tiramisu")).toBeVisible();
  await expect(chosen(page, "udon")).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  expect(await dishesOf(page)).toBe("tiramisu, kimbap");
});

test("typing finds a dish without accents, and a dish of their own is offered at the next place", async ({ page }) => {
  // Arrange
  const own = `món riêng ${Date.now()}`;
  await signIn(page);
  await page.goto("/places/new");
  await page.getByLabel("Tên quán *").fill(`Gõ món ${Date.now()}`);

  // Act
  await field(page).pressSequentially("bun rieu");
  await offered(page, "bún riêu").click();
  await field(page).fill("banh xeo");
  await field(page).press("Enter");
  await field(page).fill(own);
  await offered(page, `Thêm “${own}”`).click();

  // Assert
  await expect(field(page)).toHaveValue("");
  await expect(chosen(page, "bánh xèo")).toBeVisible();

  // Act
  await field(page).fill("gỏi khô bò");
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert: text still in the box is saved too
  expect(await dishesOf(page)).toBe(`bún riêu, bánh xèo, ${own}, gỏi khô bò`);

  // Act
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("wuw.snapshot"))).toContain(own);
  await page.goto("/places/new");
  await page.getByRole("button", { name: "Xem tất cả món" }).click();

  // Assert
  await expect(page.getByRole("group", { name: "Món đã tự thêm" }).getByRole("button", { name: own })).toBeVisible();
});

test("a dish taken off comes back in its place, and text not yet added survives a reload", async ({ page }) => {
  // Arrange
  await signIn(page);
  const data = { name: `Sửa món ${Date.now()}`, dishes: "phở tái lăn, bún chả, nem" };
  const { id } = (await (await page.request.post("/api/places", { data })).json()) as { id: string };
  await page.goto(`/places/${id}/edit`);

  // Act
  await chosen(page, "bún chả").click();

  // Assert
  await expect(chosen(page, "bún chả")).toHaveCount(0);
  await expect(offered(page, "bún chả")).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(chosen(page, "bún chả")).toBeVisible();
  await field(page).fill("chè");
  await page.reload();

  // Assert
  await expect(chosen(page, "chè")).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  expect(await dishesOf(page)).toBe("phở tái lăn, bún chả, nem, chè");
});

test("too many dishes are refused before saving", async ({ page }) => {
  // Arrange
  await signIn(page);
  await page.goto("/places/new");

  // Act
  await field(page).fill("a".repeat(301));

  // Assert
  await expect(page.getByRole("alert").filter({ hasText: "300" })).toBeVisible();

  // Act
  await field(page).fill("phở");

  // Assert
  await expect(page.getByRole("alert").filter({ hasText: "300" })).toHaveCount(0);
});

test("dishes are ranked by name, then tags, then what is saved often", () => {
  const none = new Map<string, number>();

  expect(rankDishes({ name: "", tags: [] }, none)[0]).toBe("phở bò");
  expect(rankDishes({ name: "Bún Bò Huế Đông Ba", tags: ["lẩu"] }, none)[0]).toBe("bún bò huế");
  expect(rankDishes({ name: "banh xeo ba duong", tags: [] }, none)[0]).toBe("bánh xèo");
  expect(rankDishes({ name: "Phở Hòa", tags: [] }, none).slice(0, 5).every((d) => d.startsWith("phở"))).toBe(true);
  expect(rankDishes({ name: "Quán A", tags: ["Lẩu", "cay"] }, none)[0]).toBe("lẩu gà ớt hiểm");
  expect(rankDishes({ name: "Quán A", tags: [] }, new Map([["cơm hến", 2], ["ốc", 3]])).slice(0, 2)).toEqual(["ốc", "cơm hến"]);
});

test("dish text is split, counted and matched to the known dishes", () => {
  expect(splitDishes(" phở  bò, Phở bò,, nem\nchè ")).toEqual(["phở bò", "nem", "chè"]);
  expect(countDishes([{ dishes: "Phở Bò, nem" }, { dishes: "phở bò" }])).toEqual(new Map([["phở bò", 2], ["nem", 1]]));
  expect(knownDish("Bun Cha", ["bún chả"])).toBe("bún chả");
  expect(knownDish("bún chá", ["bún chả"])).toBe("bún chá");
});

test("every dish is in the full list exactly once", () => {
  const names = groupDishes(["Phở bò", "cơm hến"]).flatMap((g) => g.names);

  expect(new Set(names).size).toBe(names.length);
  expect(names).toHaveLength(dishes.length + 1);
  expect(groupDishes(["cơm hến"])[0]).toEqual({ kind: "own", names: ["cơm hến"] });
});
