import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { local, token, get } from "../lib/db";
import { newOrder, purge, schedule, settle, update } from "../lib/projects";
import { offers } from "../lib/catalog";
import { append, fitPace } from "../lib/timeline";
import type { Project } from "../lib/model";
import { put } from "../lib/store";
import { attachVoiceFixture } from "./voice-browser";

test("paid finishing reviews the new voice, exports once and keeps the original order", async ({ page, baseURL }) => {
  test.skip(process.env.TEST_FAL_VOICE !== "1" || !local || !baseURL?.startsWith("http://127.0.0.1:"));
  test.setTimeout(230000);
  const response = await page.request.post("/api/state", { headers: { origin: baseURL! }, data: {} });
  const start = await response.json();
  expect(start.local).toBe(true);
  const id = start.id;
  const read = async () => (await get<Project>("project", id))!;
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const calls = await attachVoiceFixture(page, baseURL!);
  try {
    // Enter at the browser's return from payment. Only the initial order and
    // first reviewed proof are seeded. Real saves, encoding and exports follow.
    const photos: string[] = [];
    for (let i = 0; i < 5; i++) {
      const photo = token();
      await put(photo, await readFile("public/stills/" + i + ".webp"), "image/webp");
      photos.push(photo);
    }
    await update(id, p => {
      p.email = "paid-finish@example.test";
      p.kept = true;
      p.rights = Date.now();
      p.draft.name = "Dad";
      p.draft.language = "en";
      p.draft.tier = "short";
      photos.forEach((photo, i) => {
        p.assets.push({ id: photo, kind: "photo", format: "image/webp", seconds: 0 });
        p.draft = append(p.draft, photo, "A day on the lake " + i);
      });
      p.draft = fitPace(p.draft, offers.short)!;
      p.draft.scenes.at(-1)!.chapter = "Dedication";
      p.draft.scenes.forEach(scene => scene.approved = true);
      p.revision++;
      const proof = schedule(p, "proof");
      proof.status = "ready";
      proof.reviewedAt = Date.now();
      const order = newOrder(p);
      order.finishWithAI = true;
      settle(p, order.id, "paid", order.amount, order.currency!);
    });
    await page.goto("/studio#delivery");
    await expect(btn("Export the version I approved at checkout")).toBeVisible();
    await btn("Choose motion & voice").click();
    const voice = page.getByRole("combobox", { name: "AI narrator", exact: true });
    await expect(voice).toHaveValue("female");
    await voice.selectOption("male");
    expect(calls).toHaveLength(0);
    await btn("Preview film with AI voice").click();
    await expect(page.locator("video").first()).toBeVisible({ timeout: 75000 });
    expect(calls).toHaveLength(5);
    await page.locator("video").first().evaluate(v => (v as HTMLVideoElement).play());
    await page.getByText(/I’ve reviewed every line/).click();
    await btn("Export my film").click();
    await expect(page.getByRole("link", { name: "Download MP4" })).toBeVisible({ timeout: 115000 });
    const end = await read();
    expect(end.orders.length).toBe(1);
    const finals = end.jobs.filter(j => j.kind === "final");
    expect(finals.length).toBe(1);
    expect(finals[0].snapshot.scenes.every(s => !!s.voice)).toBe(true);
    expect(calls).toHaveLength(5);
  } finally {
    await page.close();
    await purge(id);
  }
});
