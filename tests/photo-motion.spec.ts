import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { local, token } from "../lib/db";
import { put } from "../lib/store";
import { purge, update } from "../lib/projects";
import { append } from "../lib/timeline";
import { normalizeClip } from "../lib/clip-media";
import type { Studio } from "../lib/model";

test("Studio requires consent, polls the chosen photo, saves an approved motion shot and can detach it", async ({
  page,
  baseURL,
  browser,
}) => {
  test.skip(
    !local || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL || ""),
    "Local fixtures only",
  );
  const response = await page.request.post("/api/state", {
    headers: { origin: baseURL! },
    data: {},
  });
  const p: Studio = await response.json();
  expect(p.local).toBe(true);
  const photo = token(),
    asset = token(),
    job = token();
  const still = await readFile("public/stills/0.webp");
  const { video, seconds } = await normalizeClip(
    await readFile("public/long-way.mp4"),
    true,
  );
  const stranger = await browser.newContext({ baseURL });
  let calls = 0;
  try {
    await put(photo, still, "image/webp");
    await update(p.id, (v) => {
      v.kept = true;
      v.rights = Date.now();
      v.draft = append(
        { ...v.draft, name: "Dad" },
        photo,
        "We kept the old car.",
      );
      v.assets.push({
        id: photo,
        kind: "photo",
        format: "image/webp",
        seconds: 0,
      });
      v.revision++;
    });
    // Simulate only provider availability and the generation step. Real owner
    // sessions, media reads, approval, saving, reloading and detachment run locally.
    await page.route("**/api/state", async (route) => {
      const real = await route.fetch();
      await route.fulfill({
        response: real,
        json: { ...(await real.json()), motionEnabled: true, motionModels: ["minimax", "muse"] },
      });
    });
    await page.route("**/api/motion", async (route) => {
      const data = route.request().postDataJSON();
      if (data.operation === "approve") return route.continue();
      expect(data).toMatchObject({
        operation: "animate",
        model: "muse",
        photo,
        permission: true,
      });
      calls++;
      await update(p.id, (v) => {
        v.motions = [
          {
            id: job,
            scene: data.scene,
            photo,
            created: Date.now(),
            status: "running",
            lease: Date.now() + 120000,
          },
        ];
      });
      await route.fulfill({ json: { id: job } });
    });
    await page.goto("/studio");
    const box = page.locator(".photoMotion");
    await box.locator("summary").click();
    await expect(box).toContainText("Confirm your recovery email");
    await update(p.id, (v) => {
      v.email = "motion@example.test";
    });
    await page.reload();
    await box.locator("summary").click();
    const create = box.getByRole("button", { name: "Create a 5-second clip" });
    await expect(create).toBeDisabled();
    const models = box.getByLabel("Motion style");
    await expect(models).toHaveValue("minimax");
    await box.getByRole("checkbox").check();
    await models.selectOption("muse");
    await expect(create).toBeDisabled();
    await box.getByRole("checkbox").check();
    await create.click();
    await expect(box).toContainText("Creating a silent clip");
    expect(calls).toBe(1);
    await put(asset, video, "video/mp4");
    await update(p.id, (v) => {
      v.assets.push({
        id: asset,
        format: "video/mp4",
        kind: "video",
        seconds,
        animation: { photo, approved: false },
      });
      Object.assign(v.motions![0], { asset, status: "ready" });
    });
    await expect(box.getByLabel("AI motion preview")).toBeVisible();
    expect((await stranger.request.get("/api/media?id=" + asset)).ok()).toBe(
      false,
    );
    await box
      .locator("video")
      .evaluate((el) => (el as HTMLVideoElement).play());
    await expect
      .poll(() =>
        box
          .locator("video")
          .evaluate((el) => (el as HTMLVideoElement).currentTime),
      )
      .toBeGreaterThan(0);
    await box.getByText("Keep the still photo").click();
    await expect(box.getByLabel("AI motion preview")).not.toBeVisible();
    await expect
      .poll(() =>
        box.locator("video").evaluate((el) => (el as HTMLVideoElement).paused),
      )
      .toBe(true);
    await box.locator("summary").click();
    await box.getByText("Use this animation").click();
    await expect(page.getByLabel("Scene video", { exact: true })).toBeVisible();
    await expect(page.getByText("Saved privately")).toBeVisible();
    await page.reload();
    await page.getByText("Detach scene video").click();
    await expect(box).toContainText("Review");
    await expect(page.getByText("Saved privately")).toBeVisible();
    await page.reload();
    await expect(page.locator(".photoMotion")).toContainText("Review");
    expect(calls).toBe(1);
  } finally {
    await stranger.close();
    await purge(p.id);
  }
});
