import { expect, test, type Page } from "@playwright/test";
import { partners } from "./env";

const embedPage = `<button>Video</button><script>
  const send = (message) => parent.postMessage(JSON.stringify({ signalSource: window.name, ...message }), "*");
  const video = "https://www.tiktok.com" + location.pathname.replace("/embed", "") + "/video/123?pid=creator_embed";
  document.querySelector("button").onclick = () =>
    send({ link: "https://app-va.tiktokv.com/redirect/?redirect_url=snssdk1233%3A%2F%2Faweme&dl=" + encodeURIComponent(video) });
  send({ height: 300 });
</script>`;

async function signIn(page: Page, partner: { name: string; passcode: string }) {
  await page.goto("/signin");
  await page.getByLabel("Passcode").fill(partner.passcode);
  await page.getByRole("button", { name: "Vào" }).click();
  await expect(page.getByRole("banner").getByText(partner.name)).toBeVisible();
}

async function removeAll(page: Page) {
  const { items } = (await (await page.request.get("/api/reviewers")).json()) as { items: { id: string }[] };
  for (const { id } of items) await page.request.delete(`/api/reviewers/${id}`);
}

const video = (page: Page, handle: string) => page.locator(`iframe[title="Video của @${handle} trên TikTok"]`);
const following = (page: Page) => page.getByRole("list", { name: "Reviewer", exact: true }).getByRole("listitem");

test("both partners see the same reviewer this week and can change who is on the list", async ({ page, browser }) => {
  // Arrange
  await page
    .context()
    .route("https://www.tiktok.com/**", (route) => route.fulfill({ contentType: "text/html", body: embedPage }));
  await signIn(page, partners.anh);
  await removeAll(page);
  await page.goto("/");

  // Act
  await page.getByRole("link", { name: /Quán mới tuần này/ }).click();
  const field = page.getByLabel("Reviewer mới");
  await field.fill("https://www.tiktok.com/@Quan.Ngon?_r=1");
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(following(page)).toHaveCount(1);
  await field.fill("@quan_hai");
  await page.getByRole("button", { name: "Thêm", exact: true }).click();

  // Assert
  await expect(following(page)).toHaveCount(2);
  await expect(following(page).first()).toContainText("Tuần này · Anh thêm");
  await expect(video(page, "quan.ngon")).toBeVisible();

  // Act
  await field.fill("Ăn sập Sài Gòn");
  await page.getByRole("button", { name: "Thêm", exact: true }).click();

  // Assert
  await expect(page.getByText("Chưa đúng. Dán link kênh TikTok")).toBeVisible();

  // Act
  await page.getByRole("button", { name: "Xem @quan_hai" }).click();

  // Assert
  await expect(video(page, "quan_hai")).toBeVisible();
  await expect(video(page, "quan.ngon")).toHaveCount(0);

  // Act
  const [opened] = await Promise.all([
    page.context().waitForEvent("page"),
    video(page, "quan_hai").contentFrame().getByRole("button", { name: "Video" }).click(),
  ]);

  // Assert
  await expect(opened).toHaveURL("https://www.tiktok.com/@quan_hai/video/123");

  // Arrange
  const other = await browser.newContext();
  const phone = await other.newPage();
  await signIn(phone, partners.em);

  // Assert
  await expect(phone.getByRole("link", { name: /Quán mới tuần này/ })).toContainText("@quan.ngon");
  await other.close();

  // Act
  await page.getByRole("button", { name: "Bỏ @quan.ngon" }).click();

  // Assert
  await expect(following(page)).toHaveCount(1);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Quán mới tuần này/ })).toContainText("@quan_hai");
});

test("a suggested reviewer is added with one tap, and a blocked TikTok leaves a way there", async ({ page }) => {
  // Arrange
  await page.route("https://www.tiktok.com/**", (route) => route.abort());
  await signIn(page, partners.anh);
  await removeAll(page);
  await page.goto("/new-places");
  const suggested = page.getByRole("list", { name: "Gợi ý reviewer" }).getByRole("listitem").first();
  const handle = ((await suggested.getByText(/^@/).textContent()) ?? "").slice(1);

  // Act
  await page.getByRole("button", { name: `Thêm @${handle}` }).click();

  // Assert
  await expect(following(page)).toContainText(`@${handle}`);
  await expect(page.getByText("TikTok chưa hiện được ở đây")).toBeVisible();
  await expect(page.getByRole("link", { name: `Mở @${handle} trên TikTok` })).toHaveAttribute(
    "href",
    `https://www.tiktok.com/@${handle}`,
  );
});
