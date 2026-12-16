import { test, expect, request } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { append, type Asset } from "../lib/timeline";
import type { Studio } from "../lib/model";
const base = process.env.BASE || "http://127.0.0.1:3210";
test("invitees can contribute without reading project files, approval is explicit, disconnected edits retry", async ({
  page,
  context,
}) => {
  const owner = page.request;
  const guest = await request.newContext({
    baseURL: base,
    extraHTTPHeaders: { origin: base },
  });
  const post = async (action: string, data: object = {}) => {
    const response = await owner.post("/api/" + action, {
      data,
      headers: { origin: base },
    });
    expect(response.ok(), action + " " + response.status()).toBe(true);
    return response.json();
  };
  const p: Studio = await post("state");
  const bytes = await readFile("public/stills/2.webp");
  const { id } = await post("ticket", { bytes: bytes.length, rights: true });
  expect(
    (
      await owner.put("/api/upload", {
        headers: { origin: base, "X-Upload": id },
        data: bytes,
      })
    ).ok(),
  ).toBe(true);
  const asset: Asset = await post("complete", { id });
  const d = append(
    { ...p.draft, name: "Mom", occasion: "anniversary" },
    asset.id,
    "Every summer at the shore.",
  );
  await post("save", { draft: d, revision: 0 });
  await post("played");
  await post("keep");
  const { key } = await post("grant", {
    kind: "invite",
    message: "What did you hear?",
  });
  expect((await guest.post("/api/open", { data: { key } })).ok()).toBe(true);
  const reply = await (
    await guest.post("/api/view", { data: { scope: "invite" } })
  ).json();
  expect(Object.keys(reply)).toEqual(["message"]);
  expect(
    (
      await guest.post("/api/save", { data: { scope: "invite", draft: d } })
    ).ok(),
  ).toBe(false);
  expect((await guest.get("/api/media?id=" + asset.id)).status()).toBe(404);
  expect(
    (
      await guest.post("/api/contribute", {
        data: { scope: "invite", text: "The gulls." },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await guest.post("/api/contribute", {
        data: { scope: "invite", rights: true, text: "The gulls." },
      })
    ).ok(),
  ).toBe(true);
  let state: Studio = await post("state");
  expect(state.queue[0].state).toBe("pending");
  expect(state.draft.scenes.length).toBe(1);
  await page.goto("/studio");
  await expect(page.getByText(/Anniversary · Your storyboard/)).toBeVisible();
  await page.getByText(/Invite family \(optional\)/).click();
  await page.getByText("Approve and add scene").click();
  await expect(page.locator(".thumb")).toHaveCount(2);
  await expect(page.getByText("Saved privately")).toBeVisible();
  state = await post("state");
  expect(state.draft.scenes[1].line).toBe("The gulls.");
  expect(state.draft.scenes[1].photo).toBe(asset.id);
  await context.setOffline(true);
  await page.getByLabel("Film title").fill("Mum");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await context.setOffline(false);
  await page.getByText("Retry save").click();
  await expect(page.getByText("Saved privately")).toBeVisible();
  expect((await post("state")).draft.name).toBe("Mum");
  await post("revoke", { kind: "invite" });
  expect(
    (await guest.post("/api/view", { data: { scope: "invite" } })).ok(),
  ).toBe(false);
  await post("delete", { confirm: true });
  await guest.dispose();
});
