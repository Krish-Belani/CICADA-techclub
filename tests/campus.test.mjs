import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
import { hash } from "../functions/runtime.mjs";
const date = (n) => new Date(Date.now() + n * 86400000).toISOString();
function setup(t) {
  const f = fixture();
  t.after(f.restore);
  const campus = (user, op, data = {}) =>
    f.run(user, "campus", { op, ...data });
  return { ...f, campus };
}
test("Anonymous moderation, project safety, event polls and member-only replies", async (t) => {
  const { campus, add } = setup(t);
  const question = { tab: "questions", title: "When?", text: "Please confirm" };
  assert.ok((await campus("unverified", "post", question)).error);
  const post = (await campus("member", "post", question)).posts[0];
  assert.equal(post.pending, true);
  const q = { ...question, key: post.key };
  assert.equal((await campus("reader", "board", q)).posts.length, 0);
  assert.ok((await campus("reader", "approve", q)).error);
  assert.ok((await campus("reader", "reply", q)).error);
  const published = await campus("staff", "approve", q);
  assert.equal(published.posts[0].pending, false);
  const answer = await campus("member", "reply", q);
  assert.equal(answer.posts[0].replies[0].alias, "Anonymous");
  assert.equal(
    (await campus("reader", "board", q)).posts[0].alias,
    "Anonymous",
  );
  assert.ok((await campus("reader", "remove", q)).error);
  const project = { ...question, tab: "projects", demo: "javascript:alert(1)" };
  assert.ok((await campus("member", "post", project)).error);
  project.demo = "https://example.org";
  project.key = (await campus("member", "post", project)).posts[0].key;
  const vote = { ...project, choice: 0 };
  assert.ok((await campus("member", "vote", vote)).error);
  for (let j = 0; j < 2; j++)
    assert.deepEqual(
      (await campus("reader", "vote", vote)).posts[0].counts,
      [1],
    );
  add(
    "content",
    {
      kind: "Event",
      body: JSON.stringify({ date: date(1), title: "Seminar" }),
    },
    "talk",
  );
  const poll = {
    ...question,
    tab: "polls",
    event: "talk",
    options: ["Yes", "No"],
  };
  assert.ok((await campus("member", "post", poll)).error);
  const { posts } = await campus("logistics", "post", poll);
  assert.equal(
    (await campus("member", "board", { tab: "polls" })).posts.length,
    0,
  );
  for (const choice of [0, 1])
    assert.deepEqual(
      (await campus("member", "vote", { ...poll, choice, key: posts[0].key }))
        .posts[0].counts,
      choice ? [0, 1] : [1, 0],
    );
});
test("Ticket cancellation, check-in roles, remaining capacity, certificate gating and XP", async (t) => {
  const { campus, run, add, tables } = setup(t);
  const e = { title: "Workshop", date: date(1), end: date(2), capacity: 2 },
    ref = "workshop";
  add("content", { kind: "Event", body: JSON.stringify(e) }, ref);
  await run("attendee", "register", { ref });
  assert.equal((await run("attendee", "eventStatus", { ref })).remaining, 1);
  const old = await campus("attendee", "pass", { ref });
  await run("attendee", "cancelRegistration", { ref });
  assert.ok((await campus("staff", "scan", { ref, token: old.token })).error);
  await run("attendee", "register", { ref });
  const { token } = await campus("attendee", "pass", { ref });
  assert.equal((await campus("other", "pass", { ref })).registered, false);
  assert.ok((await campus("other", "scan", { ref, token })).error);
  assert.ok(
    (
      await campus("logistics", "scan", {
        ref,
        token: token.slice(0, -2) + "xy",
      })
    ).error,
  );
  for (let n = 0; n < 2; n++)
    assert.equal((await campus("logistics", "scan", { ref, token })).ok, true);
  assert.equal(tables.attendance.size, 1);
  assert.equal((await campus("attendee", "pass", { ref })).certificate, null);
  add(
    "content",
    {
      kind: "Event",
      body: JSON.stringify({ ...e, date: date(-2), end: date(-1) }),
    },
    ref,
  );
  assert.equal(
    (await campus("attendee", "pass", { ref })).certificate.title,
    e.title,
  );
  for (let j = 0; j < 2; j++)
    add("activity", {
      kind: "Submission",
      ref: "practice",
      owner: "attendee",
      body: JSON.stringify({ n: 0, verdict: "Accepted" }),
    });
  add("activity", { kind: "Project", ref, owner: "attendee", body: "{}" });
  const stats = await campus("attendee", "progress");
  assert.equal(stats.me.xp, 100);
  assert.equal(stats.badges.length, 3);
  assert.deepEqual(stats.leaders, []);
  const ranked = await campus("attendee", "affiliation", { division: "build" });
  assert.equal(ranked.leaders[0].week, 100);
  assert.ok(!JSON.stringify(ranked).includes("Private Name"));
  assert.equal(
    (await campus("attendee", "affiliation", { division: "" })).leaders.length,
    0,
  );
});
test("Team scores merge, private invitations and virtual replays never modify official standings", async (t) => {
  const { judge, add, tables } = setup(t);
  const config = {
    title: "Team Cup",
    rules: "Teams",
    teams: true,
    mode: "icpc",
    start: Date.now() + 600000,
    end: Date.now() + 7200000,
    penalty: 20,
    tasks: [
      {
        title: "Demo",
        task: "Print the number",
        sample: "1",
        output: "1",
        hidden: "PrivateCase",
        expected: "42",
        seconds: 1,
        memory: 64,
        points: 5,
      },
    ],
  };
  const { key: ref } = await judge("staff", {
    action: "host",
    op: "create",
    config,
  });
  const host = (op) => judge("staff", { action: "host", op, ref });
  await host("publish");
  await judge("one", { action: "join", ref, team: "First" });
  const { invite } = await judge("one", { action: "round", ref });
  assert.ok(invite);
  assert.ok(
    (await judge("two", { action: "join", ref, invite: "invalid" })).error,
  );
  await judge("two", { action: "join", ref, invite });
  await host("start");
  for (const owner of ["one", "two"])
    add("activity", {
      owner,
      ref,
      kind: "Submission",
      body: JSON.stringify({
        n: 0,
        verdict: "Accepted",
        elapsed: 2000,
        stamp: Date.now(),
      }),
    });
  const round = await judge("viewer", { action: "round", ref });
  assert.equal(round.standings.length, 1);
  assert.equal(round.standings[0].solved, 1);
  assert.ok(!JSON.stringify(round).includes(invite));
  assert.ok((await judge("viewer", { action: "startReplay", ref })).error);
  for (const op of ["end", "confirm", "results"])
    assert.ok((await host(op)).key);
  const final = await judge("viewer", { action: "round", ref });
  assert.deepEqual(final.standings[0].balloons, [0]);
  const replay = await judge("viewer", { action: "startReplay", ref });
  const match = await judge("viewer", { action: "match", ref: replay.key });
  assert.ok(match.end > match.now);
  assert.ok(!JSON.stringify(match).includes("PrivateCase"));
  assert.ok((await judge("one", { action: "match", ref: replay.key })).error);
  const original = global.fetch;
  global.fetch = async (url, config) =>
    url.startsWith("https://ce.judge0.com")
      ? Response.json(
          config.body
            ? { token: "00000000-0000-0000-0000-000000000000" }
            : {
                status: { id: 3 },
                stdout: Buffer.from("42").toString("base64"),
              },
        )
      : original(url, config);
  const result = await judge("viewer", {
    action: "matchSubmit",
    ref: replay.key,
    n: 0,
    language: "python",
    code: "print(42)",
  });
  assert.equal(result.verdict, "Accepted");
  assert.ok(
    tables.competitions.has(hash("matchSolve", replay.key, "viewer", 0)),
  );
  assert.deepEqual(
    (await judge("viewer", { action: "round", ref })).standings,
    final.standings,
  );
});
test("Only the first other member can accept a duel. Timer and problem checked server-side", async (t) => {
  const { judge, tables } = setup(t);
  const { key: ref } = await judge("a", { action: "createDuel" });
  const act = (u, action = "match", extra = {}) =>
    judge(u, { action, ref, ...extra });
  assert.ok((await act("a")).waiting);
  assert.ok((await act("a", "acceptDuel")).error);
  assert.ok((await act("b", "acceptDuel")).ok);
  assert.ok((await act("c", "acceptDuel")).error);
  assert.ok((await act("c")).error);
  const live = await act("a");
  assert.equal(live.end - live.start, 900000);
  assert.equal(live.scores.length, 2);
  assert.ok((await act("b", "matchSubmit", { n: 99, code: "x" })).error);
  const row = tables.competitions.get(hash("opponent", ref));
  row.body = JSON.stringify({
    ...JSON.parse(row.body),
    start: Date.now() - 910000,
  });
  assert.match(
    (await act("b", "matchSubmit", { n: live.tasks[0].n, code: "x" })).error,
    /Time/,
  );
});
test("Connection notes and invitations stay between the two members", async (t) => {
  const { campus } = setup(t);
  const tab = "teams",
    key = (
      await campus("builder", "post", { tab, title: "Team", text: "Open spot" })
    ).posts[0].key;
  const request = await campus("interested", "connect", {
    key,
    tab,
    text: "Private note",
  });
  const note = request.posts[0].connections[0].key;
  const data = {
    tab,
    key,
    note,
    status: "accepted",
    text: "Private invitation",
  };
  assert.ok((await campus("stranger", "respond", data)).error);
  assert.ok((await campus("interested", "respond", data)).error);
  assert.ok(!(await campus("builder", "respond", data)).error);
  assert.deepEqual(
    (await campus("staff", "board", { tab })).posts[0].connections,
    [],
  );
  assert.equal(
    (await campus("interested", "board", { tab })).posts[0].connections[0]
      .reply,
    data.text,
  );
  assert.ok((await campus("builder", "withdraw", data)).error);
  assert.deepEqual(
    (await campus("interested", "withdraw", data)).posts[0].connections,
    [],
  );
});
