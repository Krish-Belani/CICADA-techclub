import test from "node:test";
import assert from "node:assert/strict";
import {
  world,
  tune,
  step,
  summary,
  validateTime,
  attack,
  flags,
  phase,
} from "../app/divisions/game-dev/physics.ts";
test("each blade hits once and only during active frames", () => {
  for (let i = 0; i < 3; i++) {
    const w = world(i),
      o = tune(),
      a = w.p[0];
    a.x = 100;
    const m = attack(i, 1);
    for (let n = 0; n < m.wind; n++) step(w, n ? 0 : flags.light, 0, o);
    assert.equal(w.p[1].hp, 100);
    step(w, 0, 0, o);
    assert.equal(phase(a), "Active");
    for (let n = 0; n < 25; n++) step(w, 0, 0, o);
    assert.equal(w.p[1].hp, 100 - m.power);
  }
});
test("a fresh parry stops a heavy swing, a held guard breaks", () => {
  for (const fresh of [true, false]) {
    const w = world(),
      o = tune();
    w.p[0].x = 100;
    for (let i = 0; i <= 18; i++)
      step(w, i === 0 ? 16 : 0, !fresh || i >= 17 ? 32 : 0, o);
    assert.equal(w.p[1].hp, fresh ? 100 : 76);
    if (fresh) assert.ok(w.p[0].stun);
  }
});
test("lateral movement escapes a straight spear thrust", () => {
  const w = world(2),
    o = tune();
  w.p[0].x = 30;
  for (let i = 0; i < 26; i++) step(w, i ? 0 : flags.heavy, flags.right, o);
  assert.equal(w.p[1].hp, 100);
  assert.ok(w.p[1].z < -80);
});
test("timer, deterministic simulation, reaction statistics and thresholds", () => {
  const a = world(),
    b = world(),
    o = tune();
  for (let n = 0; n < 3600; n++) {
    step(a, 0, 0, o);
    step(b, 0, 0, o);
  }
  assert.deepEqual(a, b);
  assert.ok(a.over);
  assert.equal(a.seconds, 0);
  assert.deepEqual(summary([500, 200, 220, 240]), {
    mean: 290,
    median: 230,
    min: 200,
  });
  assert.match(validateTime(20), /Rejected/);
  assert.match(validateTime(200), /Within/);
});
