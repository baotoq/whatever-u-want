import { readFileSync } from "node:fs";
import { expect, test, type Page } from "./test";
import { e2eBucket, partners } from "./env";

const picture = "public/icons/icon-512.png";
const uploads = "**/api/places/*/pictures";

async function filesInBucket(addresses: string[]) {
  const keys = (await (await fetch(e2eBucket.AWS_ENDPOINT_URL_S3)).json()) as string[];
  return keys.filter((key) => addresses.some((address) => key.includes(address.split("/").pop()!))).length;
}

async function ownPictures(page: Page, id: string) {
  const place = (await (await page.request.get(`/api/places/${id}`)).json()) as { ownPictures: string[] };
  return place.ownPictures;
}

async function editNewPlace(page: Page, name: string) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
  const { id } = (await (await page.request.post("/api/places", { data: { name } })).json()) as { id: string };
  await page.goto(`/places/${id}/edit`);
  const section = page.getByRole("region", { name: "Ảnh của quán" });
  await expect(section.getByRole("button", { name: "Chọn ảnh" })).toBeEnabled();
  return { id, section, library: section.getByLabel(`Chọn ảnh cho ${name}`) };
}

test("several photos are added at once, one becomes the cover, one is deleted", async ({ page }) => {
  const name = `Cơm ảnh ${Date.now()}`;

  // Arrange
  const { id, section, library } = await editNewPlace(page, name);
  await page.route(uploads, (route) => route.fulfill({ status: 500, json: { error: "internal" } }), { times: 1 });
  await page.getByLabel("Ghi chú").fill("đang gõ dở");

  // Act
  await library.setInputFiles([picture, "public/icons/icon-192.png", picture]);
  await expect(section.getByRole("alert")).toHaveText("Còn 3 ảnh gửi không được.");
  await expect(section.getByRole("img", { name: "Ảnh vừa chọn" })).toHaveCount(3);
  await section.getByRole("button", { name: "Thử lại" }).click();

  // Assert
  await expect(section.getByRole("button", { name: `Ảnh 3/3 của ${name}` })).toBeVisible();
  await expect(section.getByRole("img", { name: "Ảnh vừa chọn" })).toHaveCount(0);
  await expect(page.getByLabel("Ghi chú")).toHaveValue("đang gõ dở");
  const added = await ownPictures(page, id);
  expect(added).toHaveLength(3);
  expect(await filesInBucket(added)).toBe(6);

  // Act
  await section.getByRole("button", { name: `Ảnh 3/3 của ${name}` }).click();
  await page.getByRole("button", { name: "Đặt làm ảnh bìa" }).click();

  // Assert
  await expect.poll(() => ownPictures(page, id)).toEqual([added[2], added[0], added[1]]);
  await expect(section.getByRole("button", { name: `Ảnh 1/3 của ${name}` }).locator(`img[src*="${added[2]}"]`)).toBeVisible();

  // Act
  await section.getByRole("button", { name: `Ảnh 2/3 của ${name}` }).click();
  await page.getByRole("button", { name: "Xoá ảnh" }).click();
  await page.getByRole("button", { name: "Xoá luôn" }).click();

  // Assert
  await expect(section.getByRole("button", { name: `Ảnh 2/2 của ${name}` })).toBeVisible();
  expect((await page.request.get(added[0])).status()).toBe(404);
  await expect.poll(() => filesInBucket(added)).toBe(4);

  // Act
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  // Assert
  const gallery = page.getByRole("list", { name: `Ảnh của ${name}` });
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(gallery.getByRole("listitem")).toHaveCount(2);
  await gallery.getByRole("button", { name: `Ảnh 2/2 của ${name}` }).click();
  await expect
    .poll(() => page.getByRole("dialog").getByRole("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(192);
  await page.goto("/");
  const inList = page.getByRole("list", { name: "Danh sách quán" }).getByRole("listitem").filter({ hasText: name });
  await expect(inList.locator(`img[src*="${added[2]}"]`)).toBeVisible();
});

test("a photo is taken with the camera", async ({ page }) => {
  const name = `Chè ảnh ${Date.now()}`;

  // Arrange
  const { section } = await editNewPlace(page, name);

  // Act
  await expect(section.getByLabel(`Chụp ảnh cho ${name}`)).toHaveAttribute("capture", "environment");
  const [camera] = await Promise.all([
    page.waitForEvent("filechooser"),
    section.getByRole("button", { name: "Chụp ảnh" }).click(),
  ]);
  await camera.setFiles(picture);

  // Assert
  await expect(section.getByRole("button", { name: `Ảnh 1/1 của ${name}` })).toBeVisible();
});

test("the camera is offered only on touch screens", async ({ browser, baseURL }) => {
  // Arrange
  const context = await browser.newContext({ baseURL, isMobile: false, hasTouch: false, viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  // Act
  const { section } = await editNewPlace(page, `Mì ảnh ${Date.now()}`);

  // Assert
  await expect(section.getByRole("button", { name: "Chọn ảnh" })).toBeVisible();
  await expect(section.getByRole("button", { name: "Chụp ảnh" })).toBeHidden();
  await context.close();
});

test("a photo whose answer got lost is not added twice", async ({ page }) => {
  const name = `Xôi ảnh ${Date.now()}`;

  // Arrange
  const { id, section, library } = await editNewPlace(page, name);
  await page.route(
    uploads,
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );

  // Act
  await library.setInputFiles(picture);
  await section.getByRole("button", { name: "Thử lại" }).click();

  // Assert
  await expect(section.getByRole("img", { name: "Ảnh vừa chọn" })).toHaveCount(0);
  await expect(section.getByRole("button", { name: `Ảnh 1/1 của ${name}` })).toBeVisible();
  expect(await ownPictures(page, id)).toHaveLength(1);
});

test("photos are still sent after the edit page is left", async ({ page }) => {
  const name = `Bánh ảnh ${Date.now()}`;

  // Arrange
  const { section, library } = await editNewPlace(page, name);
  let release = () => {};
  const left = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    uploads,
    async (route) => {
      await left;
      await route.continue();
    },
    { times: 1 },
  );

  // Act
  await library.setInputFiles([picture, picture]);
  await expect(section.getByRole("img", { name: "Ảnh vừa chọn" })).toHaveCount(2);
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  release();

  // Assert
  await expect(page.getByRole("list", { name: `Ảnh của ${name}` }).getByRole("listitem")).toHaveCount(2);
});

test("a nearly full place takes only the photos it has room for", async ({ page }) => {
  const name = `Kem ảnh ${Date.now()}`;

  // Arrange
  const { id, section, library } = await editNewPlace(page, name);
  const nineteen = Array.from({ length: 19 }, (_, i) => `/api/photos/0194a1b2-0000-7000-8000-0000000000${10 + i}`);
  await page.route("**/api/photos/**", (route) => route.fulfill({ path: "public/icons/icon-192.png" }));
  await page.route(`**/api/places/${id}`, async (route) => {
    const response = await route.fetch();
    const place = (await response.json()) as { ownPictures: string[] };
    await route.fulfill({ response, json: { ...place, ownPictures: [...nineteen, ...place.ownPictures] } });
  });
  await page.reload();
  await expect(section.getByRole("button", { name: `Ảnh 19/19 của ${name}` })).toBeVisible();

  // Act
  await library.setInputFiles([picture, picture, picture]);

  // Assert
  await expect(page.getByText("Mỗi chỗ chứa nhiều nhất 20 ảnh.").first()).toBeVisible();
  await expect(section.getByRole("button", { name: `Ảnh 20/20 của ${name}` })).toBeVisible();
  await expect(section.getByRole("button", { name: "Chọn ảnh" })).toBeDisabled();
  expect(await ownPictures(page, id)).toHaveLength(1);
});

test("a file that is not a photo does not stop the others, and unsent photos can be dropped", async ({ page }) => {
  const name = `Nem ảnh ${Date.now()}`;

  // Arrange
  const { id, section, library } = await editNewPlace(page, name);
  const notes = { name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") };
  const photo = { name: "photo.png", mimeType: "image/png", buffer: readFileSync(picture) };

  // Act
  await library.setInputFiles([notes, photo]);

  // Assert
  await expect(page.getByText("Máy này không đọc được ảnh đó, chọn ảnh khác nhé")).toBeVisible();
  await expect(section.getByRole("button", { name: `Ảnh 1/1 của ${name}` })).toBeVisible();

  // Arrange
  await page.route(uploads, (route) => route.abort(), { times: 1 });

  // Act
  await library.setInputFiles(picture);
  await section.getByRole("button", { name: "Bỏ", exact: true }).click();

  // Assert
  await expect(section.getByRole("img", { name: "Ảnh vừa chọn" })).toHaveCount(0);
  await expect(section.getByRole("alert")).toHaveCount(0);
  expect(await ownPictures(page, id)).toHaveLength(1);
});
