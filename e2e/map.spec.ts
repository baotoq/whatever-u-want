import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

const pointLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d${lat}!4d${lng}`;

const emptyStyle = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#eeeeee" } }],
};

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function addPlace(page: Page, data: { name: string; area?: string; mapsUrl?: string }) {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
}

test("saved places are on the map, and a pin leads to its place", async ({ page }) => {
  const run = `map${Date.now()}`;
  const estimatedLink = "https://maps.google.com/?q=Nha+hat&ftid=0x31752f4649e7ca29:0x55f531b6120cae3b";
  const map = page.getByRole("region", { name: "Bản đồ quán" });

  // Arrange
  await page.route("https://tiles.openfreemap.org/**", (route) => route.fulfill({ json: emptyStyle }));
  await signIn(page);
  await addPlace(page, { name: `Phở ${run}`, mapsUrl: pointLink(10.8, 106.72) });
  await addPlace(page, { name: `Chè ${run}`, mapsUrl: pointLink(10.76, 106.66) });
  await addPlace(page, { name: `Kem ${run}`, mapsUrl: pointLink(10.76, 106.66) });
  await addPlace(page, { name: `Ốc ${run}`, area: "Quận 1", mapsUrl: estimatedLink });
  await addPlace(page, { name: `Không rõ ${run}` });

  // Act
  await page.goto("/");
  await page.getByRole("link", { name: "Bản đồ" }).click();
  await expect(page.getByRole("heading", { name: "Bản đồ quán" })).toBeVisible();
  await page.getByLabel("Tìm quán").fill(run);

  // Assert
  await expect(map.getByRole("button", { name: `Phở ${run}` })).toBeVisible();
  await expect(map.getByRole("button", { name: `Ốc ${run}, vị trí gần đúng` })).toBeVisible();
  await expect(page.getByRole("heading", { name: "1 quán chưa có trên bản đồ" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Quán chưa có vị trí" })).toContainText(`Không rõ ${run}`);

  // Act
  await map.getByRole("button", { name: "2 quán ở gần nhau" }).click();

  // Assert
  const selected = page.getByRole("list", { name: "Quán đang chọn" });
  await expect(selected.getByRole("listitem")).toHaveCount(2);

  // Act
  await page.getByLabel("Tìm quán").fill(`Phở ${run}`);
  await map.getByRole("button", { name: `Phở ${run}` }).click();
  await expect(selected.getByRole("listitem")).toHaveCount(1);
  await selected.getByRole("link", { name: `Phở ${run}` }).click();

  // Assert
  await expect(page).toHaveURL(/\/place\?id=/);
  await expect(page.getByRole("heading", { name: `Phở ${run}` })).toBeVisible();
});

test("when the map service is down the page says so and still lists what it can", async ({ page }) => {
  const run = `down${Date.now()}`;

  // Arrange
  await page.route("https://tiles.openfreemap.org/**", (route) => route.abort());
  await signIn(page);
  await addPlace(page, { name: `Phở ${run}`, mapsUrl: pointLink(10.8, 106.72) });
  await addPlace(page, { name: `Không rõ ${run}` });

  // Act
  await page.goto("/map");

  // Assert
  await expect(page.getByText("Chưa tải được bản đồ.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Quán chưa có vị trí" })).toContainText(`Không rõ ${run}`);

  // Act
  await page.unroute("https://tiles.openfreemap.org/**");
  await page.route("https://tiles.openfreemap.org/**", (route) => route.fulfill({ json: emptyStyle }));
  await page.getByRole("button", { name: "Thử lại" }).click();
  await page.getByLabel("Tìm quán").fill(run);

  // Assert
  await expect(page.getByRole("button", { name: `Phở ${run}` })).toBeVisible();
});
