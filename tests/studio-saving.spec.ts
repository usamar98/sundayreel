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

test("choosing a photo during autosave waits for the edit and reuses a timed-out ticket", async ({
  page,
}) => {
  let saved = false;
  let tickets = 0;
  let completions = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  // Shorten just the first completion timeout after the server has saved its asset.
  await page.addInitScript(() => {
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    let first = true;
    AbortSignal.timeout = (ms) => {
      if (ms !== 70_000 || !first) return realTimeout(ms);
      first = false;
      const controller = new AbortController();
      window.addEventListener("test-timeout", () => controller.abort(), {
        once: true,
      });
      return controller.signal;
    };
  });
  await page.goto("/studio");
  await page.route(
    "**/api/save",
    async (route) => {
      await gate;
      const response = await route.fetch();
      saved = response.ok();
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  page.on("request", (request) => {
    if (request.url().endsWith("/api/ticket")) {
      expect(saved).toBe(true);
      tickets++;
    }
  });
  await page.route("**/api/complete", async (route) => {
    completions++;
    if (completions > 1) return route.continue();
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event("test-timeout")));
    await route.abort().catch(() => {});
  });
  const saving = page.waitForRequest("**/api/save");
  await page.getByLabel("Who is the film for?").fill("Dad");
  await page.getByText(/I’m 18/).click();
  await saving;
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/stills/0.webp");
  expect(tickets).toBe(0);
  release();
  await expect(page.getByAltText("Your opening")).toBeVisible();
  await expect(page.getByText("Saved privately")).toBeVisible();
  expect(tickets).toBe(1);
  expect(completions).toBe(2);
  const state: Studio = await (
    await page.request.post("/api/state", {
      headers: { origin: base },
      data: {},
    })
  ).json();
  expect(state.assets).toHaveLength(1);
  expect(state.draft.name).toBe("Dad");
  expect(state.draft.scenes[0].photo).toBe(state.assets[0].id);
});

test("a stalled upload confirmation recovers the saved photo through a scoped receipt", async ({ page, browser }) => {
  let attempts = 0;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let ticket = "";
  await page.route("**/api/complete", async route => {
    attempts++;
    ticket = route.request().postDataJSON().id;
    const result = await route.fetch();
    expect(result.ok()).toBe(true);
    await gate;
    await route.fulfill({ response: result }).catch(() => {});
  });
  const other = await browser.newContext({ baseURL: base });
  try {
    await page.goto("/studio");
    await page.getByText(/I’m 18/).click();
    // Simulate losing the first receipt as well as the upload response.
    await page.route("**/api/upload-receipt", route => route.abort(), { times: 1 });
    const receipt = page.waitForResponse("**/api/upload-receipt", { timeout: 35000 });
    await page.locator("input[type=file]").first().setInputFiles("public/stills/0.webp");
    const asset = await (await receipt).json();
    expect(asset.kind).toBe("photo");
    expect(asset.original).toBeUndefined();
    expect(asset.actor).toBeUndefined();
    await expect(page.getByAltText("Your opening")).toBeVisible();
    await expect(page.getByText("Saved privately")).toBeVisible();
    expect(attempts).toBe(1);
    const request = { headers: { origin: base }, data: {} };
    const state = await (await page.request.post("/api/state", request)).json();
    expect(state.assets).toHaveLength(1);
    expect(state.draft.scenes[0].photo).toBe(asset.id);
    await other.request.post("/api/state", request);
    const denied = await other.request.post("/api/upload-receipt", {
      ...request, data: { id: ticket },
    });
    expect(await denied.json()).toEqual({ pending: true });
  } finally {
    release();
    await other.close();
  }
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
  // Uploading first flushes any pending setup edits. Check the actual voice
  // attachment rather than assuming the first write contains its asset id.
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/save") &&
      !!r.request().postDataJSON().draft.openingVoice,
  );
  await page
    .locator("input[type=file][accept*=audio]")
    .first()
    .setInputFiles("worker/assets/the-long-way-home/0.wav");
  const first: Studio = await (await saved).json();
  expect(first.draft.openingVoice).toBeTruthy();
  await page.reload();
  await expect(page.locator("audio")).toBeVisible();
  const attached = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/save") &&
      !!r.request().postDataJSON().draft.scenes[0],
  );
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
