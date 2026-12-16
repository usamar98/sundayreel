import { test, expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
const base = process.env.BASE || "http://127.0.0.1:3210";
test("tracking is off by default, allowlisted and never stores raw campaign strings or private content", async ({
  page,
}) => {
  test.skip(
    new URL(base).hostname !== "127.0.0.1" || process.env.REEL_MODE === "cloud",
    "Local database verification only",
  );
  const db = new DatabaseSync(
    path.resolve(process.env.REEL_DATA || ".private", "reel.sqlite"),
    { readOnly: true },
  );
  try {
    const marker = "redaction-probe-" + Date.now();
    const events = () =>
      db
        .prepare("select body from records where kind='event'")
        .all()
        .map((row) => String(row.body));
    const before = events().length;
    await page.goto("/60th-birthday-video?utm_content=party&name=" + marker, {
      waitUntil: "networkidle",
    });
    expect(events().length).toBe(before);
    await page
      .getByLabel("Allow optional analytics and ad measurement")
      .check();
    await expect.poll(() => events().length).toBeGreaterThan(before);
    await page.request.post("/api/event", {
      headers: { origin: base },
      data: {
        consent: true,
        name: "preview_played",
        path: "/gift#" + marker,
        campaign: marker,
        filename: marker,
        email: marker,
      },
    });
    expect(events().join(" ")).not.toContain(marker);
    const found = events().map((row) => JSON.parse(row));
    expect(
      found.some(
        (row) =>
          row.campaign === "party" &&
          row.event === "public_visit" &&
          row.scope === "test",
      ),
    ).toBeTruthy();
    expect(found.every((row) => row.scope !== "paid")).toBeTruthy();
    const response = await page.request.post("/api/event", {
      headers: { origin: "https://example.invalid" },
      data: { consent: true, name: "payment" },
    });
    expect(response.status()).toBe(403);
    await page
      .getByLabel("Allow optional analytics and ad measurement")
      .uncheck();
  } finally {
    db.close();
  }
});
test("sample photos can start a genuine draft and retain the exact answer", async ({
  page,
}) => {
  await page.goto("/studio?sample=1");
  await expect(page.locator("textarea").first()).toHaveValue(
    /That’s when you’d tell me about your day./,
  );
  await page.getByText(/I’m 18/).click();
  await page.getByRole("button", { name: "Try with sample photos" }).click();
  await expect(page.getByAltText("Your opening")).toBeVisible();
  await page.getByRole("button", { name: "Preview my film free" }).click();
  await expect(page.getByLabel("Opening line")).toHaveValue(
    /That’s when you’d tell me about your day./,
  );
  await page.getByRole("button", { name: "Start over" }).click();
  await page
    .getByRole("button", { name: "Permanently delete film & links" })
    .click();
  await expect(page.getByLabel("Occasion")).toBeVisible();
});
