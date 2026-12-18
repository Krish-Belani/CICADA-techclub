import test from "node:test";
import assert from "node:assert/strict";
import {
  world,
  maxHp,
  roundSeconds,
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
    assert.equal(w.p[1].hp, maxHp);
    step(w, 0, 0, o);
    assert.equal(phase(a), "Active");
    for (let n = 0; n < 25; n++) step(w, 0, 0, o);
    assert.equal(w.p[1].hp, maxHp - m.power);
  }
});
test("a fresh parry stops a heavy swing, a held guard breaks", () => {
  for (const fresh of [true, false]) {
    const w = world(),
      o = tune();
    w.p[0].x = 100;
    for (let i = 0; i <= 18; i++)
      step(w, i === 0 ? 16 : 0, !fresh || i >= 17 ? 32 : 0, o);
    assert.equal(w.p[1].hp, fresh ? maxHp : maxHp - 24);
    if (fresh) assert.ok(w.p[0].stun);
  }
});
test("lateral movement escapes a straight spear thrust", () => {
  const w = world(2),
    o = tune();
  w.p[0].x = 30;
  for (let i = 0; i < 26; i++) step(w, i ? 0 : flags.heavy, flags.right, o);
  assert.equal(w.p[1].hp, maxHp);
  assert.ok(w.p[1].z < -80);
});
test("timer, deterministic simulation, reaction statistics and thresholds", () => {
  const a = world(),
    b = world(),
    o = tune();
  for (let n = 0; n < roundSeconds * 60; n++) {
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
test("both players start at 200 health and a round can pass 60 seconds", () => {
  const w = world(),
    o = tune();
  assert.deepEqual(
    w.p.map((p) => p.hp),
    [200, 200],
  );
  for (let i = 0; i < 3600; i++) step(w, 0, 0, o);
  assert.equal(w.over, false);
  assert.equal(w.seconds, 30);
});
test("footwork has momentum and braking, with no diagonal speed boost", () => {
  const w = world(),
    o = tune(),
    p = w.p[0];
  step(w, flags.forward, 0, o);
  assert.ok(p.vx > 0 && p.vx < 2);
  for (let i = 0; i < 8; i++) step(w, flags.forward, 0, o);
  assert.equal(p.vx, 7);
  step(w, flags.back, 0, o);
  assert.ok(p.vx > 0 && p.vx < 7);
  for (let i = 0; i < 6; i++) step(w, 0, 0, o);
  assert.equal(p.vx, 0);
  for (let i = 0; i < 10; i++) step(w, flags.forward | flags.left, 0, o);
  assert.ok(Math.hypot(p.vx, p.vz) <= 7);
});
test("timed sidestep clears a spear, late dodge takes damage", () => {
  for (const start of [0, 7]) {
    const w = world(2),
      o = tune();
    w.p[0].x = 60;
    for (let i = 0; i < 11; i++)
      step(
        w,
        i === 0 ? flags.light : 0,
        i === start ? flags.right | flags.dash : 0,
        o,
      );
    assert.equal(w.p[1].hp, start === 0 ? 200 : 191);
  }
});
test("ground dodge accelerates, recovers and cannot repeat in air or on cooldown", () => {
  const w = world(),
    o = tune(),
    p = w.p[0],
    v = [];
  for (let i = 0; i < 15; i++) {
    step(w, i === 0 ? flags.right | flags.dash : 0, 0, o);
    v.push(p.vz);
  }
  assert.ok(v[0] > 0 && v[0] < v[4] && v[4] > v[12] && v[14] === 0);
  step(w, flags.dash, 0, o);
  assert.equal(p.dash, 0);
  const jump = world();
  step(jump, flags.jump, 0, o);
  step(jump, flags.dash, 0, o);
  assert.equal(jump.p[0].dash, 0);
});
