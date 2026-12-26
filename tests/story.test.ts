import test from "node:test";
import assert from "node:assert/strict";
import { checkedCut, storyInput } from "../lib/story";
import { sampleLines } from "../lib/catalog";
import { append, empty } from "../lib/timeline";
import Stripe from "stripe";
import { signedEvent } from "../lib/commerce";
test("only grounded, unlocked written excerpts enter a suggested cut", () => {
  let d = empty();
  for (let i = 0; i < 8; i++) d = append(d, "id" + i, sampleLines[i % 3]);
  d.scenes[2].locked = true;
  d.scenes[3].voice = "voice";
  const input = storyInput(d);
  const cut = {
    scenes: input.map((s, i) => ({
      ...s,
      line: s.memory,
      // 15s opening, two fixed 6s shots and 33s across five editable scenes.
      hold: s.scene === d.scenes[3].id ? s.hold : i === 0 ? 5 : 7,
    })),
  };
  const out = checkedCut(d, cut);
  assert.equal(out.changed, 5);
  for (const i of [0, 2, 3]) assert.deepEqual(out.scenes[i], d.scenes[i]);
  cut.scenes[1].source = "invalid";
  assert.equal(checkedCut(d, cut).changed, 0);
  cut.scenes[1].source = input[1].source;
  cut.scenes[2].line = "A new memory";
  assert.equal(checkedCut(d, cut).changed, 0);
});
test("reject modified payment payloads before dispatch", () => {
  const sdk = new Stripe("sk_test_fixture_only");
  const body = JSON.stringify({
    type: "checkout.session.completed",
    data: { object: { payment_status: "paid" } },
  });
  const secret = "whsec_fixture_only";
  const signature = sdk.webhooks.generateTestHeaderString({
    payload: body,
    secret,
  });
  assert.equal(
    signedEvent(sdk, body, signature, secret).type,
    "checkout.session.completed",
  );
  assert.throws(() => signedEvent(sdk, body + " ", signature, secret));
  assert.throws(() => signedEvent(sdk, body, signature, "wrong"));
});
