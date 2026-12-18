import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
test("game rooms are private, one-use, two-member and expire", async (t) => {
  const f = fixture();
  t.after(f.restore);
  const ref = "b".repeat(64);
  const go = (uid, op, packet) => f.run(uid, "gameRoom", { op, ref, packet });
  assert.ok((await go("reader", "read")).error);
  assert.ok((await go("member", "create", "offer")).created);
  assert.ok((await go("member", "join", "self")).error);
  assert.equal((await go("reader", "read")).packet, "offer");
  assert.ok((await go("reader", "join", "answer")).joined);
  assert.ok((await go("third", "join", "other")).error);
  assert.ok((await go("third", "read")).error);
  assert.ok((await go("reader", "poll")).error);
  assert.ok((await go("reader", "close")).error);
  assert.equal((await go("member", "poll")).packet, "answer");
  const row = [...f.tables.competitions.values()].find(
    (r) => r.kind === "GameOffer",
  );
  row.body = JSON.stringify({ until: 0 });
  assert.ok((await go("member", "poll")).error);
  assert.ok((await go("member", "close")).closed);
  assert.ok((await go("reader", "read")).error);
});
