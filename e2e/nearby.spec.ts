import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

const here = { latitude: 10.771234, longitude: 106.691234 };
const pointLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d${lat}!4d${lng}`;

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function addPlace(page: Page, data: { name: string; area?: string; mapsUrl?: string; tags?: string[] }) {
  const res = await page.request.post("/api/places", { data });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

function watchLocation(page: Page) {
  const sent: string[] = [];
  page.on("request", (r) => {
    if (`${r.url()} ${r.postData() ?? ""}`.includes("771234")) sent.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  return sent;
}

test.describe("with location", () => {
  test.use({ geolocation: here, permissions: ["geolocation"] });

  test("places are listed nearest first and follow the partner", async ({ page, context }) => {
    const run = `near${Date.now()}`;
    const sent = watchLocation(page);

    // Arrange
    await signIn(page);
    await addPlace(page, { name: `Xa ${run}`, mapsUrl: pointLink(10.8, 106.72) });
    await addPlace(page, { name: `Gần ${run}`, mapsUrl: pointLink(10.7739, 106.6912) });
    await addPlace(page, { name: `Không rõ ${run}` });

    // Act
    await page.getByRole("link", { name: "Gần đây" }).click();
    await expect(page.getByRole("heading", { name: "Gần đây" })).toBeVisible();
    await page.getByLabel("Tìm quán").fill(run);

    // Assert
    const near = page.getByRole("list", { name: "Quán gần đây" }).getByRole("listitem");
    await expect(near).toHaveCount(2);
    await expect(near.nth(0)).toContainText(`Gần ${run}`);
    await expect(near.nth(0)).toContainText("300 m");
    await expect(near.nth(1)).toContainText("4,5 km");
    await expect(page.getByRole("list", { name: "Quán chưa có vị trí" })).toContainText(`Không rõ ${run}`);

    // Act
    await context.setGeolocation({ latitude: 10.8, longitude: 106.72 });
    await page.getByRole("button", { name: "Cập nhật vị trí" }).click();

    // Assert
    await expect(near.nth(0)).toContainText(`Xa ${run}`);
    await expect(near.nth(0)).toContainText("0 m");
    expect(sent).toEqual([]);
  });

  test("a partner sets a place's position and old places get theirs from the link", async ({ page }) => {
    const run = `pos${Date.now()}`;
    const operaLink = "https://maps.google.com/?q=Nha+hat&ftid=0x31752f4649e7ca29:0x55f531b6120cae3b";
    const sent = watchLocation(page);

    // Arrange
    await signIn(page);
    const plain = await addPlace(page, { name: `Tự đặt ${run}` });
    const old = await addPlace(page, { name: `Quán cũ ${run}`, mapsUrl: operaLink });
    await page.request.patch(`/api/places/${old}`, { data: { area: "Quận 7" } });

    // Act
    await page.goto(`/place?id=${plain}`);
    await page.getByRole("button", { name: "Đang ở quán này" }).click();
    await page.getByRole("button", { name: "Lưu vị trí" }).click();

    // Assert
    await expect(page.getByText(`Vị trí do ${partners.anh.name} đặt`)).toBeVisible();
    expect(sent).toEqual([`PUT /api/places/${plain}/position`]);

    // Act
    await page.goto("/nearby");
    await page.getByLabel("Tìm quán").fill(run);
    await expect(page.getByRole("list", { name: "Quán chưa có vị trí" }).getByRole("listitem")).toHaveCount(1);
    await page.getByRole("button", { name: "Tìm vị trí cho quán cũ" }).click();

    // Assert: the place ID points to another district, so nothing is guessed
    await expect(page.getByText("Tìm được 0/1 quán.")).toBeVisible();
    await expect(page.getByText(`Không tìm được: Quán cũ ${run}`)).toBeVisible();

    // Act
    await page.request.patch(`/api/places/${old}`, { data: { area: "Quận 1" } });
    await page.reload();
    await page.getByLabel("Tìm quán").fill(run);

    // Assert
    const estimated = page.getByRole("list", { name: "Quán gần đây" }).getByRole("listitem").filter({ hasText: "Quán cũ" });
    await expect(estimated).toContainText("khoảng 1,4 km · Quận 1");

    // Act
    await estimated.getByRole("link").click();
    await page.getByRole("button", { name: "Sai vị trí" }).click();

    // Assert
    await expect(page.getByText("Chưa có vị trí")).toBeVisible();
  });

  test("the picker stays within the chosen distance", async ({ page }) => {
    const run = `lim${Date.now()}`;
    const sent = watchLocation(page);

    // Arrange
    await signIn(page);
    await addPlace(page, { name: `Gần ${run}`, mapsUrl: pointLink(10.7739, 106.6912), tags: [run] });
    await addPlace(page, { name: `Xa ${run}`, mapsUrl: pointLink(10.8, 106.72), tags: [run] });
    await addPlace(page, { name: `Không rõ ${run}`, tags: [run] });
    await page.goto("/pick");

    // Act
    await page.getByRole("button", { name: "Bộ lọc" }).click();
    await page.getByRole("button", { name: run }).click();
    await page.getByRole("button", { name: "Trong 1 km" }).click();
    await page.getByRole("button", { name: "Xem kết quả" }).click();

    // Assert
    await expect(page.getByRole("heading", { level: 2, name: `Gần ${run}` })).toBeVisible();
    await expect(page.getByText("1 quán chưa có vị trí nên không tính.")).toBeVisible();

    // Act
    await page.getByRole("button", { name: "Đổi quán khác" }).click();

    // Assert
    await expect(page.getByText("Không còn quán nào khác")).toBeVisible();
    expect(sent).toEqual([]);
  });

  test("the picker offers a larger distance when nothing is near", async ({ page }) => {
    const run = `far${Date.now()}`;

    // Arrange
    await signIn(page);
    await addPlace(page, { name: `Xa ${run}`, mapsUrl: pointLink(10.8, 106.72), tags: [run] });
    await page.goto("/pick");
    await page.getByRole("button", { name: "Bộ lọc" }).click();
    await page.getByRole("button", { name: run }).click();
    await page.getByRole("button", { name: "Trong 3 km" }).click();
    await page.getByRole("button", { name: "Xem kết quả" }).click();
    await expect(page.getByText("Không có quán nào trong 3 km")).toBeVisible();

    // Act
    await page.getByRole("button", { name: "Tìm trong 5 km" }).click();

    // Assert
    await expect(page.getByRole("heading", { level: 2, name: `Xa ${run}` })).toBeVisible();
  });
});

test("without permission the nearby list explains itself and leads back", async ({ page }) => {
  // Arrange
  await signIn(page);

  // Act
  await page.getByRole("link", { name: "Gần đây" }).click();

  // Assert
  await expect(page.getByText("App chưa được xem vị trí.")).toBeVisible();
  await page.getByRole("link", { name: "Về danh sách" }).click();
  await expect(page.getByRole("link", { name: "Hôm nay ăn gì?" })).toBeVisible();
});
