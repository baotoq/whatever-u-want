import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

async function workerReady(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
}

async function share(page: Page, fields: Record<string, string>) {
  const answered = page.waitForResponse((r) => r.url().endsWith("/share") && r.request().method() === "POST");
  await page.evaluate(async (data) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(data)) form.append(key, value);
    const res = await fetch("/share", { method: "POST", body: form });
    window.location.href = res.url;
  }, fields);
  return answered;
}

const mapsLink = (run: string) =>
  `https://www.google.com/maps/place/Ph%E1%BB%9F+${run}/@10.77,106.70,17z/data=!3m1!4b1!4m6!3m5!1s0x31752f4b3330bcc9:0x${Date.now().toString(16)}!8m2!3d10.777928!4d106.701664`;

test("a Google Maps share opens a filled form and saves nothing by itself", async ({ page }) => {
  const run = `shr${Date.now().toString(36)}`;
  const link = mapsLink(run);

  // Arrange
  await signIn(page);
  await workerReady(page);

  // Act
  const response = await share(page, { title: "", text: `Phở ${run}\n13 Lò Đúc, Hai Bà Trưng\n${link}`, url: "" });

  // Assert
  expect((await response).fromServiceWorker()).toBe(true);
  await page.waitForURL("**/places/new?from=share");
  await expect(page.getByText("Từ nội dung được share")).toBeVisible();
  await expect(page.getByLabel("Tên quán *")).toHaveValue(`Phở ${run}`);
  await expect(page.getByLabel("Link Google Maps")).toHaveValue(link);
  await expect(page.getByLabel("Ghi chú")).toHaveValue("13 Lò Đúc, Hai Bà Trưng");
  const list = await page.request.get(`/api/places?q=${run}`);
  expect((await list.json()).items).toHaveLength(0);
});

test("a long social caption keeps its link whole in the note", async ({ page }) => {
  const run = `cap${Date.now().toString(36)}`;
  const link = `https://vt.tiktok.com/${run}/`;
  const caption = `Quán này ngon 🍜🔥 ${run} `.repeat(80);

  // Arrange
  await signIn(page);
  await workerReady(page);

  await page.addInitScript(
    (answer) => {
      const realFetch = window.fetch;
      window.fetch = (input, init) =>
        String(input).endsWith("/api/tiktok/lookup") ? Promise.resolve(Response.json(answer)) : realFetch(input, init);
    },
    {
      link,
      caption,
      name: null,
      dishes: null,
      area: "Quận 3",
      areasFound: [],
      tags: [],
      matches: [],
      reason: null,
    },
  );

  // Act
  await share(page, { text: `${caption}\n${link}` });

  // Assert
  await page.waitForURL("**/places/new?from=share");
  await expect(page.getByText("Đã rút gọn cho vừa.")).toBeVisible();
  await expect(page.getByLabel("Khu vực")).toHaveValue("Quận 3");
  await expect(page.getByLabel("Tên quán *")).toHaveValue("");
  await expect(page.getByLabel("Link Google Maps")).toHaveValue("");
  const note = await page.getByLabel("Ghi chú").inputValue();
  expect(note.endsWith(link)).toBe(true);
  expect(note.length).toBeLessThanOrEqual(1000);

  // Act
  await page.getByLabel("Tên quán *").fill(`Quán TikTok ${run}`);
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("heading", { name: `Quán TikTok ${run}` })).toBeVisible();
});

test("plain text without a link goes to the note", async ({ page }) => {
  // Arrange
  await signIn(page);
  await workerReady(page);

  // Act
  await share(page, { text: "Chè bưởi ngon lắm nha" });

  // Assert
  await page.waitForURL("**/places/new?from=share");
  await expect(page.getByText("Không thấy link nào")).toBeVisible();
  await expect(page.getByLabel("Ghi chú")).toHaveValue("Chè bưởi ngon lắm nha");
});

test("a share sent before signing in fills the form after signing in", async ({ page }) => {
  const run = `sig${Date.now().toString(36)}`;
  const link = mapsLink(run);

  // Arrange
  await page.goto("/signin");
  await workerReady(page);

  // Act
  await share(page, { text: `Bún ${run}\n${link}` });

  // Assert
  await page.waitForURL("**/signin");
  await expect(page.getByText(run)).toHaveCount(0);

  // Act
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();

  // Assert
  await page.waitForURL("**/places/new?from=share");
  await expect(page.getByLabel("Tên quán *")).toHaveValue(`Bún ${run}`);
  await expect(page.getByLabel("Link Google Maps")).toHaveValue(link);
});

test("a share arriving over a half-typed form asks before replacing it", async ({ page }) => {
  const run = `dft${Date.now().toString(36)}`;

  // Arrange
  await signIn(page);
  await workerReady(page);
  await page.goto("/places/new");
  await page.getByLabel("Tên quán *").fill(`Dở dang ${run}`);

  // Act
  await share(page, { text: `Cơm ${run}\n${mapsLink(run)}` });
  await page.waitForURL("**/places/new?from=share");
  await page.getByRole("button", { name: "Không" }).click();

  // Assert
  await expect(page.getByLabel("Tên quán *")).toHaveValue(`Dở dang ${run}`);
});
