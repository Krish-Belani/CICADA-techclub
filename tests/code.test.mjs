import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
import { hidden, answer } from "../functions/judge/cases.mjs";
import { execute } from "../functions/judge/runner.mjs";
import { standings } from "../functions/judge/competition.mjs";
import {
  languages,
  problems,
  validPair,
} from "../functions/judge/problems.mjs";
import { summarize } from "../functions/judge/summary.mjs";
test("All examples and generated batches match the public constraints", () => {
  problems.forEach((p, n) => {
    const tests = hidden(n);
    assert.equal(new Set(tests.map((a) => a.join(","))).size, 12);
    for (const [x, y, z] of [...p.samples, ...tests]) {
      assert.ok(validPair(n, x, y));
      assert.equal(answer(n, x, y), z);
    }
  });
});
const token = "00000000-0000-0000-0000-000000000000";
function mock(stdout) {
  return async (url, { body }) =>
    body
      ? Response.json({ token })
      : Response.json({
          status: { id: 3 },
          time: ".005",
          memory: 500,
          stdout: Buffer.from(stdout).toString("base64"),
          stderr: "private",
        });
}
test("Only Run returns test output. All languages use remote execution.", async () => {
  for (const language of Object.keys(languages)) {
    const result = await execute(
      language,
      "placeholder",
      [[3, 1, 5]],
      false,
      mock("5"),
    );
    assert.equal(result.passed, 1);
    assert.deepEqual(Object.keys(result).sort(), [
      "kb",
      "ms",
      "passed",
      "total",
      "verdict",
    ]);
  }
  assert.equal(
    (await execute("cpp", "placeholder", [[1, 2, 3]], true, mock("4"))).output,
    "4",
  );
  await assert.rejects(execute("other", "x", [], false, mock("")));
});
const task = {
  title: "Tally",
  task: "Sum all inputs",
  sample: "1 2",
  output: "3",
  hidden: "PrivateCase",
  expected: "42",
  points: 50,
  seconds: 2,
  memory: 256,
};
const config = {
  title: "Round one",
  rules: "Solo",
  mode: "icpc",
  start: Date.now() + 600000,
  end: Date.now() + 7200000,
  penalty: 20,
  tasks: [task],
};
test("Judge-controlled contest lifecycle, sealed tests, rejudge, penalties, final lock and audit", async (t) => {
  const f = fixture();
  t.after(f.restore);
  const original = global.fetch;
  let expected = "42";
  global.fetch = (url, config) =>
    url.startsWith("https://ce.judge0.com")
      ? mock(expected)(url, config)
      : original(url, config);
  const run = (uid, action, args = {}) =>
    f.judge(uid, { action, ref, ...args });
  let ref;
  async function host(op, args = {}) {
    const r = await run("staff", "host", { op, ...args });
    assert.ok(!r.error, op + ": " + r.error);
    return r;
  }
  assert.ok((await run("guest", "host", { op: "create", config })).error);
  ref = (await host("create", { config })).key;
  assert.ok((await run("guest", "round")).error);
  await host("edit", { config });
  await host("publish");
  assert.ok((await run("guest", "desk")).error);
  assert.deepEqual((await run("guest", "round")).tasks, []);
  const submission = { n: 0, language: "python", code: "print(42)" };
  await run("guest", "join");
  assert.ok((await run("guest", "submit", submission)).error);
  await host("start");
  assert.ok((await run("other", "submit", submission)).error);
  const view = await run("guest", "round");
  assert.equal(view.tasks.length, 1);
  assert.ok(!JSON.stringify(view).includes("PrivateCase"));
  await host("pause");
  assert.ok((await run("guest", "submit", submission)).error);
  await host("resume");
  await host("extend", { minutes: 15 });
  await host("freeze");
  const result = await run("guest", "submit", submission);
  assert.equal(result.verdict, "Accepted");
  assert.equal((await run("guest", "round")).standings[0].score, 0);
  await host("unfreeze");
  assert.equal((await run("guest", "round")).standings[0].score, 1);
  const key = (await run("staff", "desk")).runs[0].key;
  expected = "wrong";
  await host("rejudge", { key });
  assert.equal((await run("guest", "round")).standings[0].score, 0);
  assert.equal(f.tables.activity.get(key).owner, "guest");
  await host("disqualify", { key: view.mine, reason: "Duplicate entry" });
  assert.ok((await run("guest", "submit", submission)).error);
  await host("end");
  assert.ok((await run("guest", "submit", submission)).error);
  await host("confirm");
  await host("results");
  assert.equal((await run("guest", "round")).state, "final");
  assert.deepEqual((await host("export")).rows, []);
  assert.ok((await run("staff", "host", { op: "pause" })).error);
  assert.ok((await run("staff", "desk")).audit.length >= 13);
  const copy = await host("duplicate");
  assert.notEqual(ref, copy.key);
  ref = copy.key;
  await host("cancel");
});
test("ICPC counts one solve, previously failed attempts and elapsed minutes. Points mode respects weights.", () => {
  const c = { ...config, start: 1, end: 1e9 };
  const rows = ["a", "b"].map((owner) => ({
    owner,
    $id: owner,
    body: JSON.stringify({ alias: owner }),
  }));
  const runs = ["a", "b", "a", "a"].map((owner, i) => ({
    owner,
    ref: "cup-demo",
    body: JSON.stringify({
      n: 0,
      elapsed: (i + 1) * 60000,
      verdict: i === 0 ? "Wrong answer" : "Accepted",
      stamp: i + 1,
    }),
  }));
  const board = standings(c, rows, runs);
  assert.equal(board[0].ticket, "b");
  assert.equal(board[1].penalty, 23);
  assert.equal(board[1].solved, 1);
  assert.equal(standings({ ...c, mode: "points" }, rows, runs)[0].score, 50);
  assert.equal(
    summarize(
      runs.slice(0, 2),
      [{ $id: "cup-demo", body: JSON.stringify({ date: "2021-01-01" }) }],
      "b",
    ).rating,
    1216,
  );
});
