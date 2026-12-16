import { previousHost } from "../lib/domain";
import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { POST } from "../app/api/[action]/route";

test("an origin rejection on public studio state must not report a broken private link", async () => {
  const res = await POST(
    new NextRequest("https://reel.example/api/state", {
      method: "POST",
      body: "{}",
      headers: {
        host: "reel.example",
        origin: "https://another.example",
        "content-type": "application/json",
      },
    }),
    { params: Promise.resolve({ action: "state" }) },
  );
  assert.equal(res.status, 403);
  assert.match((await res.json()).error, /site address/i);
});
import { trustedSite } from "../lib/origins";
test("project alias works with fallback canonical while unrelated hosts remain blocked", () => {
  const names = [previousHost, "build-123.example"];
  const accepts = (host: string, src = "https://" + host) =>
    trustedSite(src, host, false, "http://127.0.0.1:3210", names);
  assert.ok(accepts(names[0]));
  assert.ok(accepts(names[1]));
  assert.ok(!accepts("foreign.vercel.app"));
  assert.ok(!accepts(names[0], "https://" + names[1]));
  assert.ok(!accepts(names[0], "null"));
  assert.ok(!accepts(names[0], "http://" + names[0]));
});
