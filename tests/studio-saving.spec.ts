import { test, expect } from "@playwright/test";
import type { Studio } from "../lib/model";

const base = process.env.BASE || "http://127.0.0.1:3210";
test.skip(
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(base) ||
    process.env.REEL_MODE === "cloud",
  "Only run the fault-injection tests against isolated local data.",
);

test("browser playback remains usable while MP4 rendering is unavailable", async ({
  page,
}) => {
  let requests = 0;
  page.on("request", (req) => {
    if (req.url().endsWith("/api/preview")) requests++;
  });
  await page.route("**/api/state", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      json: { ...(await response.json()), previewService: "offline" },
    });
  });
  await page.goto("/studio?sample=1");
  await page.getByText(/I’m 18/).click();
  await page.getByRole("button", { name: "Try with sample photos" }).click();
  await expect(page.getByAltText("Your opening")).toBeVisible();
  await page.getByRole("button", { name: "Preview my film free" }).click();
  await expect(page.getByText(/MP4 rendering is unavailable/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Keep this opening" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Play preview", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause preview", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Retry save")).toHaveCount(0);
  expect(requests).toBe(0);
  await page.unroute("**/api/state");
  const request = page.waitForResponse("**/api/preview");
  await page.getByRole("button", { name: "Render these changes" }).click();
  expect((await request).status()).toBe(200);
  await expect(page.getByText(/MP4 rendering is unavailable/)).toHaveCount(0);
  expect(requests).toBe(1);
});

test("a missing owner cookie never creates a replacement during retry or overwrites a different tab", async ({
  page,
  context,
}) => {
  const state = page.waitForResponse("**/api/state");
  await page.goto("/studio");
  const initial: Studio = await (await state).json();
  const original = (await context.cookies()).filter(
    (c) => c.name === "reel-owner",
  );
  expect(original).toHaveLength(1);
  await context.clearCookies({ name: "reel-owner" });
  const field = page.getByLabel("Who is the film for?");
  const denied = page.waitForResponse("**/api/save");
  await field.fill("Mom");
  expect((await denied).status()).toBe(403);
  const alert = page.locator("main [role=alert]");
  await expect(alert).toContainText("Your Studio session has ended");
  await expect(field).toHaveValue("Mom");
  const expired = await page.request.post("/api/state", {
    headers: { origin: base, "X-Reel-Project": initial.id },
    data: {},
  });
  expect(expired.status()).toBe(403);
  expect((await context.cookies()).some((c) => c.name === "reel-owner")).toBe(
    false,
  );

  const other = await context.newPage();
  await other.goto("/studio");
  await expect(other.getByLabel("Who is the film for?")).toHaveValue("");
  const wrong = page.waitForResponse("**/api/save");
  await page.getByText("Retry save").click();
  expect((await wrong).status()).toBe(409);
  await expect(alert).toContainText("A different film is open");
  await other.reload();
  await expect(other.getByLabel("Who is the film for?")).toHaveValue("");
  const attempt = await page.request.post("/api/delete", {
    headers: { origin: base, "X-Reel-Project": initial.id },
    data: { confirm: true },
  });
  expect(attempt.status()).toBe(409);
  await context.addCookies(original);
  await page.getByText("Retry save").click();
  await expect(page.getByText("Saved privately")).toBeVisible();
  await expect(alert).toHaveCount(0);
  await page.reload();
  await expect(field).toHaveValue("Mom");
});

test("a lost save response can be retried without duplicating an upload or revision", async ({
  page,
}) => {
  let uploads = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/ticket")) uploads++;
  });
  await page.goto("/studio");
  await page.getByLabel("Who is the film for?").fill("Mom");
  await expect(page.getByText("Saved privately")).toBeVisible();
  await page.getByText(/I’m 18/).click();
  let saved: Studio | undefined;
  await page.route(
    "**/api/save",
    async (route) => {
      const r = await route.fetch();
      expect(r.status()).toBe(200);
      saved = await r.json();
      await route.abort();
    },
    { times: 1 },
  );
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/stills/0.webp");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  expect(saved?.draft.scenes).toHaveLength(1);
  const retried = page.waitForResponse("**/api/save");
  await page.getByText("Retry save").click();
  const res = await retried;
  expect(res.status()).toBe(200);
  const current: Studio = await res.json();
  expect(current.revision).toBe(saved?.revision);
  expect(current.draft.scenes).toEqual(saved?.draft.scenes);
  expect(current.assets).toHaveLength(1);
  expect(uploads).toBe(1);
  await expect(page.getByText("Saved privately")).toBeVisible();
  const changed = await page.request.post("/api/save", {
    headers: { origin: base },
    data: {
      revision: current.revision - 1,
      draft: { ...current.draft, name: "Other" },
    },
  });
  expect(changed.status()).toBe(409);
});

test("an opening voice note survives a reload before the first photo", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.getByText(/I’m 18/).click();
  const saved = page.waitForResponse("**/api/save");
  await page
    .locator("input[type=file][accept*=audio]")
    .first()
    .setInputFiles("worker/assets/the-long-way-home/0.wav");
  const first: Studio = await (await saved).json();
  expect(first.draft.openingVoice).toBeTruthy();
  await page.reload();
  await expect(page.locator("audio")).toBeVisible();
  const attached = page.waitForResponse("**/api/save");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/stills/1.webp");
  const draft = (await (await attached).json()).draft;
  expect(draft.scenes[0].voice).toBe(first.draft.openingVoice);
  expect(draft.openingVoice).toBeUndefined();
});

test("a failed text-only save recovers on edit and overlapping writes stay in order", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.route(
    "**/api/save",
    (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "Interrupted",
      }),
    { times: 1 },
  );
  const field = page.getByLabel("Who is the film for?");
  await field.fill("M");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await expect(page.locator("main [role=alert]")).toBeVisible();
  const revisions: number[] = [];
  let unlock!: () => void;
  const release = new Promise<void>((resolve) => {
    unlock = resolve;
  });
  await page.route("**/api/save", async (route) => {
    revisions.push(route.request().postDataJSON().revision);
    if (revisions.length === 1) await release;
    await route.continue();
  });
  await field.fill("Mom");
  await expect.poll(() => revisions.length).toBe(1);
  await page
    .locator("textarea")
    .first()
    .fill("She always saved the first one.");
  await page.waitForTimeout(520);
  unlock();
  await expect(page.getByText("Saved privately")).toBeVisible();
  expect(revisions).toEqual([0, 1]);
  await expect(page.locator("main [role=alert]")).toHaveCount(0);
  await page.reload();
  await expect(field).toHaveValue("Mom");
  await expect(page.locator("textarea").first()).toHaveValue(
    "She always saved the first one.",
  );
});
