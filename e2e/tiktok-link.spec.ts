import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

type Answer = { name?: string; dishes?: string; area?: string; tags?: string[]; caption: string };

async function answerLookups(page: Page, answers: Record<string, Answer & { link: string }>) {
  await page.route("**/api/tiktok/lookup", async (route) => {
    const { text } = route.request().postDataJSON() as { text: string };
    const answer = answers[text];
    await route.fulfill({
      json: { name: null, dishes: null, area: null, areasFound: [], tags: [], matches: [], reason: null, ...answer },
    });
  });
}

async function signIn(page: Page) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partners.anh.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partners.anh.name)).toBeVisible();
}

test("a TikTok link fills the form without touching what was typed or picked", async ({ page }) => {
  const run = Date.now();
  const first = `https://vt.tiktok.com/a${run}/`;
  const second = `https://vt.tiktok.com/b${run}/`;
  const secondFull = `https://www.tiktok.com/@a/video/${run}2`;

  // Arrange
  await answerLookups(page, {
    [first]: {
      link: `https://www.tiktok.com/@a/video/${run}1`,
      caption: "Lẩu bò cay",
      name: "Lẩu Cô Ba",
      dishes: "lẩu bò",
      area: "Quận 1",
      tags: ["lẩu", "cay"],
    },
    [second]: { link: secondFull, caption: "Phở ngon", name: "Phở Hai", dishes: "phở", tags: ["việt"] },
  });
  await signIn(page);
  await page.goto("/places/new");
  await page.getByRole("button", { name: "rẻ", exact: true }).click();

  // Act
  await page.getByLabel("Link Google Maps").fill(first);

  // Assert
  await expect(page.getByLabel("Tên quán *")).toHaveValue("Lẩu Cô Ba");
  await expect(page.getByRole("button", { name: "Bỏ món lẩu bò" })).toBeVisible();
  await expect(page.getByLabel("Khu vực")).toHaveValue("Quận 1");
  await expect(page.getByLabel("Ghi chú")).toHaveValue(`Lẩu bò cay\nhttps://www.tiktok.com/@a/video/${run}1`);
  await expect(page.getByText("từ link: lẩu, cay")).toBeVisible();

  // Act
  await page.getByLabel("Tên quán *").fill(`Quán ${run}`);
  await page.getByLabel("Link Google Maps").fill(second);

  // Assert
  await expect(page.getByRole("button", { name: "Bỏ món phở", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bỏ món lẩu bò" })).toHaveCount(0);
  await expect(page.getByLabel("Tên quán *")).toHaveValue(`Quán ${run}`);
  await expect(page.getByLabel("Khu vực")).toHaveValue("");
  await expect(page.getByLabel("Ghi chú")).toHaveValue(`Phở ngon\n${secondFull}`);
  await expect(page.getByRole("button", { name: "Bỏ tag rẻ" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bỏ tag việt" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bỏ tag lẩu" })).toHaveCount(0);

  // Act
  await page.getByRole("button", { name: "Lưu quán" }).click();

  // Assert
  await expect(page.getByRole("heading", { name: `Quán ${run}` })).toBeVisible();
});

test("a video already saved on a blacklisted place warns with who and why", async ({ page }) => {
  const link = `https://www.tiktok.com/@a/video/${Date.now()}`;

  // Arrange
  await page.route("**/api/tiktok/lookup", (route) =>
    route.fulfill({
      json: {
        link,
        caption: null,
        name: null,
        dishes: null,
        area: null,
        areasFound: [],
        tags: [],
        matches: [
          {
            id: "0194a1b2-0000-7000-8000-000000000000",
            name: "Lẩu Cô Ba",
            status: "blacklisted",
            removedAt: null,
            blacklist: { by: { id: 2, displayName: partners.em.name }, reason: "đông quá" },
          },
        ],
        reason: "unreachable",
      },
    }),
  );
  await signIn(page);
  await page.goto("/places/new");

  // Act
  await page.getByLabel("Ghi chú").fill(`Quán này nè ${link}`);

  // Assert
  await expect(page.getByText("Video này lưu ở quán khác rồi")).toBeVisible();
  await expect(page.getByText(`${partners.em.name} chê: đông quá`)).toBeVisible();
  await expect(page.getByLabel("Ghi chú")).toHaveValue(`Quán này nè ${link}`);
  await expect(page.getByRole("button", { name: "Lưu quán" })).toBeEnabled();
});
