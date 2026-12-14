import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
import { hash } from "../functions/runtime.mjs";
import { pixels } from "../functions/api/pixels.mjs";
const lines = [[10, 20, 100, 25, 200, 30, 170, 115, 140, 200, 10, 20]];
test("Swarm consent, anonymity, split votes, reporting, review and erasure", async (t) => {
  const f = fixture();
  t.after(f.restore);
  const call = (u, op, o = {}) => f.run(u, "swarm", { op, ...o });
  const v = { label: "Samosa", lines };
  assert.ok((await call("member", "submit", v)).error);
  assert.ok(
    (await call("unverified", "submit", { ...v, consent: true })).error,
  );
  await call("member", "submit", { ...v, consent: true });
  const item = (await call("reader", "desk")).queue[0],
    key = item.key;
  assert.equal(item.owner, undefined);
  assert.ok((await call("member", "vote", { key, yes: true })).error);
  await call("reader", "vote", { key, yes: true });
  assert.ok((await call("reader", "vote", { key, yes: true })).error);
  await call("other", "vote", { key, yes: false, note: "Could be a roof" });
  assert.equal((await call("staff", "desk")).queue[0].state, "Split");
  await call("staff", "vote", { key, yes: true });
  assert.equal((await call("member", "desk")).ranking[0].n, 1);
  assert.ok((await call("reader", "delete", { key })).error);
  await call("reader", "report", { key });
  assert.equal((await call("reader", "desk")).ranking.length, 0);
  assert.ok((await call("member", "resolve", { key, keep: true })).error);
  assert.equal((await call("staff", "desk")).flagged.length, 1);
  await call("member", "delete", { key });
  assert.equal(f.tables.drawings.size, 0);
});
test("Swarm quiz, role enforcement, locked test and showdown", async (t) => {
  const f = fixture();
  t.after(f.restore);
  const call = (u, op, o = {}) => f.run(u, "swarm", { op, ...o });
  assert.ok((await call("member", "train")).error);
  assert.ok((await call("staff", "train")).error);
  const s = (await call("staff", "desk")).settings;
  assert.ok((await call("member", "settings", { settings: s })).error);
  for (let i = 0; i < 2; i++)
    assert.deepEqual(
      (await call("reader", "quiz", { stage: 0, answers: [0, 1, 2] })).correct,
      [true, true, true],
    );
  assert.deepEqual((await call("reader", "desk")).passed, [0]);
  assert.equal(f.tables.lab_progress.size, 1);
  const labels = s.labels.slice(0, 2);
  await call("staff", "settings", { settings: { ...s, labels } });
  for (const [j, ref] of labels.entries())
    for (let n = 0; n < 80; n++)
      f.add("drawings", {
        kind: "Accepted",
        ref,
        owner: "other",
        body: JSON.stringify({
          lines: [[8, n * 3, 128, 10 + 16 * (n % 13), 245, 20 + j * 195]],
        }),
      });
  const packet = await call("staff", "train");
  assert.ok(packet.test.length > 0);
  assert.ok(packet.train.every((x) => !packet.test.includes(x.image)));
  assert.ok((await call("staff", "publish", { signature: "wrong" })).error);
  assert.ok((await call("reader", "start")).error);
  await call("staff", "start");
  const state = await call("reader", "race");
  assert.equal(state.answer, "");
  assert.ok(
    (await call("reader", "guess", { key: state.key, label: labels[0] })).error,
  );
  assert.equal(pixels(lines).length, 64);
  assert.ok(hash(packet).length);
});
