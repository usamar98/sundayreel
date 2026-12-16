import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { append, type Asset } from "../lib/timeline";
import type { Studio } from "../lib/model";
const origin = process.env.BASE || "http://127.0.0.1:3210";

test("a restoration is private, requires approval, survives refresh and can be undone", async ({
  page,
  browser,
}) => {
  test.skip(
    new URL(origin).hostname !== "127.0.0.1" ||
      process.env.REEL_MODE === "cloud",
    "Local fixtures only",
  );
  const post = async <T = Studio>(
    action: string,
    data: object = {},
    status = 200,
  ): Promise<T> => {
    const res = await page.request.post("/api/" + action, {
      headers: { origin },
      data,
    });
    expect(res.status(), action).toBe(status);
    return res.json();
  };
  const initial = await post("state");
  expect(initial.local).toBe(true);
  const bytes = await readFile("public/stills/3.webp");
  const { id } = await post<{ id: string }>("ticket", {
    bytes: bytes.length,
    rights: true,
  });
  expect(
    (
      await page.request.put("/api/upload", {
        data: bytes,
        headers: { origin, "X-Upload": id },
      })
    ).status(),
  ).toBe(200);
  const asset = await post<Asset>("complete", { id });
  const draft = append(
    { ...initial.draft, name: "Sunday" },
    asset.id,
    "Who had the matches?",
  );
  await post("save", { revision: initial.revision, draft });
  await post("played");
  const kept = await post("keep");
  await page.goto("/studio");
  const details = page.getByText("Restore an old photo", { exact: true });
  await details.click();
  await page.getByLabel("Photo shape").selectOption("portrait");
  await page.getByRole("button", { name: /Preview restoration/ }).click();
  await expect(page.getByAltText("Restoration preview")).toBeVisible();
  const state = await post("state");
  expect(state.draft.scenes[0].photo).toBe(asset.id);
  const preview = state.assets.find((a) => a.restoration)!;
  expect(preview.restoration?.approved).toBe(false);
  const media = "/api/media?id=" + preview.id;
  const stranger = await browser.newContext();
  try {
    expect((await stranger.request.get(origin + media)).status()).toBe(404);
  } finally {
    await stranger.close();
  }
  const forged = append(
    { ...initial.draft, name: "Sunday" },
    preview.id,
    "Unapproved",
  );
  await post("save", { revision: kept.revision, draft: forged }, 422);
  const saved=page.waitForResponse(r=>r.url().endsWith("/api/save"),{timeout:15000});
  await page
    .getByRole("button", { name: "Approve and use this photo" })
    .click();
  expect((await saved).status()).toBe(200);
  await expect
    .poll(
      async () => (await post("state")).draft.scenes[0].photo === preview.id,
    )
    .toBe(true);
  await page.reload();
  await details.click();
  await expect(page.getByRole("button", { name: "In use" })).toBeVisible();
  await page
    .getByRole("button", { name: "Restore original", exact: true })
    .click();
  await expect
    .poll(async () => (await post("state")).draft.scenes[0].photo === asset.id)
    .toBe(true);
  await post("delete", { confirm: true });
  expect((await page.request.get(media)).status()).toBe(404);
});
