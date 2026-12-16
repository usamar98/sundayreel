import { test, expect } from "@playwright/test";
test("public entry points, an isolated sample, a returning draft and a stranger", async ({
  browser,
}) => {
  for (const [path, label] of [
    ["/", "Preview my film free"],
    ["/pricing", "Preview my film free"],
    ["/", "Start a film"],
    ["/examples/the-long-way-home", "Try editing a copy"],
    ["/examples/the-long-way-home", "Use this story structure"],
    ["/studio"],
    ["/studio?sample=1"],
    ["/studio?occasion=sixty"],
    ["/studio?edition=family"],
    ["/studio#resume"],
  ]) {
    const page = await browser.newPage();
    const state = page.waitForResponse((r) => r.url().endsWith("/api/state"));
    await page.goto(path);
    if (label) await page.getByText(label, { exact: true }).first().click();
    const response = await state;
    expect(response.status(), path).toBe(200);
    expect((await response.json()).draft.scenes).toHaveLength(0);
    if (path.includes("#resume"))
      await page.getByText("Start with one photo").click();
    const isSample = page.url().includes("sample=1");
    await expect(page.getByLabel("Who is the film for?")).toHaveValue(
      isSample ? "Dad" : "",
    );
    expect(
      (await page.context().cookies()).some(
        (c) => c.httpOnly && c.name.startsWith("reel-owner"),
      ),
    ).toBe(true);
    await page.close();
  }
  const p = await browser.newPage();
  const input = p.getByLabel("Who is the film for?");
  await p.goto("/studio");
  await input.fill("Unrelated draft");
  await expect(p.getByText("Saved privately")).toBeVisible();
  await p.goto("/studio?sample=1");
  await expect(input).toHaveValue("Dad");
  await input.fill("Changed copy");
  await expect(p.getByText("Saved privately")).toBeVisible();
  await p.reload();
  await expect(input).toHaveValue("Changed copy");
  await p.goto("/studio");
  await expect(input).toHaveValue("Unrelated draft");
  const stranger = await browser.newPage();
  await stranger.goto("/studio");
  await expect(stranger.getByLabel("Who is the film for?")).toHaveValue("");
  await stranger.close();
  await p.close();
});
