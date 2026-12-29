import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

const quan1 = { lat: 10.777928, lng: 106.701664 };
const quan3 = { lat: 10.7803, lng: 106.6857 };

const emptyStyle = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#eeeeee" } }],
};

const mapsLink = (name: string, id: string, { lat, lng }: typeof quan1) =>
  `https://www.google.com/maps/place/${encodeURIComponent(name)}/@10.7,106.6,15z/data=!4m6!3m5!1s${id}!8m2!3d${lat}!4d${lng}`;

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

test.use({ geolocation: { latitude: quan3.lat, longitude: quan3.lng }, permissions: ["geolocation"] });

test("one place with branches in two districts is found, shown and opened by either", async ({ page }) => {
  const run = Date.now();
  const name = `Chả cá ${run}`;
  const first = mapsLink(name, `0x${run.toString(16)}:0x1`, quan1);
  const second = mapsLink(name, `0x${run.toString(16)}:0x3`, quan3);

  // Arrange
  await page.route("https://tiles.openfreemap.org/**", (route) => route.fulfill({ json: emptyStyle }));
  await signIn(page);
  await page.getByRole("link", { name: "Thêm quán" }).click();
  await page.getByLabel("Link Google Maps").fill(first);
  await expect(page.getByLabel("Khu vực")).toHaveValue(/quận 1/i);

  // Act
  await page.getByRole("button", { name: "Thêm chi nhánh" }).click();
  const branch = page.getByRole("group", { name: "Chi nhánh 2" });
  await branch.getByLabel("Link Google Maps").fill(second);

  // Assert
  await expect(branch.getByLabel("Khu vực")).toHaveValue(/quận 3/i);

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert: the place lists both, each with its own link
  await expect(page.getByRole("heading", { name: "2 chi nhánh" })).toBeVisible();
  const links = page.getByRole("list", { name: "Các chi nhánh" }).getByRole("link");
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute("href", first);
  await expect(links.nth(1)).toHaveAttribute("href", second);

  // Act: the area of the second branch finds the place
  const found = await page.request.get(`/api/places?area=${encodeURIComponent("quận 3")}&q=${run}`);

  // Assert
  expect(((await found.json()) as { items: unknown[] }).items).toHaveLength(1);

  // Act: nearby counts from the closest branch
  await page.goto("/nearby");
  await page.getByLabel("Tìm quán").fill(String(run));

  // Assert
  const near = page.getByRole("list", { name: "Quán gần đây" }).getByRole("listitem");
  await expect(near).toHaveCount(1);
  await expect(near).toContainText(/0 m · quận 3/i);

  // Act
  await page.goto("/map");
  await page.getByLabel("Tìm quán").fill(String(run));

  // Assert
  const map = page.getByRole("region", { name: "Bản đồ quán" });
  await expect(map.getByRole("button", { name: new RegExp(`${name}, quận 1`, "i") })).toBeVisible();
  await expect(map.getByRole("button", { name: new RegExp(`${name}, quận 3`, "i") })).toBeVisible();

  // Act: the link of a branch is known when it is pasted for a new place
  await page.goto("/places/new");
  await page.getByLabel("Link Google Maps").fill(second);

  // Assert
  await expect(page.getByText("Quán này có trong danh sách rồi")).toBeVisible();
});

test("a branch can be changed and removed, and an unsaved one is kept", async ({ page }) => {
  const name = `Phở ${Date.now()}`;

  // Arrange
  await signIn(page);
  const res = await page.request.post("/api/places", {
    data: { name, area: "Quận 1", branches: [{ area: "Quận 5" }, { area: "Quận 7" }] },
  });
  const { id } = (await res.json()) as { id: string };
  await page.goto(`/places/${id}/edit`);

  // Act
  await page.getByRole("button", { name: "Bỏ chi nhánh 2" }).click();
  await page.getByRole("group", { name: "Chi nhánh 2" }).getByLabel("Khu vực").fill("Gò Vấp");
  await page.getByRole("button", { name: "Thêm chi nhánh" }).click();
  await page.getByRole("group", { name: "Chi nhánh 3" }).getByLabel("Khu vực").fill("Phú Nhuận");
  await page.reload();

  // Assert
  await expect(page.getByText("Đây là phần lần trước chưa lưu.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Chi nhánh 3" }).getByLabel("Khu vực")).toHaveValue("Phú Nhuận");

  // Act
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  const branches = page.getByRole("list", { name: "Các chi nhánh" }).getByRole("listitem");
  await expect(branches).toHaveCount(3);
  await expect(branches.nth(1)).toContainText("Gò Vấp");
  await expect(branches.nth(2)).toContainText("Phú Nhuận");
});
