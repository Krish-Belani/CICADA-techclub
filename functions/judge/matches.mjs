import { randomBytes, randomInt } from "node:crypto";
import { id, field, hash, Invalid } from "../runtime.mjs";
import { test } from "./competition.mjs";
import { problems, validPair } from "./problems.mjs";
import { hidden, answer } from "./cases.mjs";
export const matchActions = [
  "matches",
  "match",
  "createDuel",
  "acceptDuel",
  "startReplay",
  "matchRun",
  "matchSubmit",
];
const table = "competitions",
  body = (r) => JSON.parse(r.body),
  ensure = (v, m = "Match unavailable.") => {
    if (!v) throw new Invalid(m);
  };
async function rows(ctx, filters) {
  const params = new URLSearchParams();
  for (const [attribute, value] of Object.entries(filters))
    params.append(
      "queries[]",
      JSON.stringify({ method: "equal", attribute, values: [value] }),
    );
  params.append(
    "queries[]",
    JSON.stringify({ method: "orderDesc", attribute: "$sequence" }),
  );
  params.append("queries[]", JSON.stringify({ method: "limit", values: [30] }));
  return (await ctx.call("/tablesdb/cicada/tables/competitions/rows?" + params))
    .rows;
}
export async function matches(ctx, runner) {
  const { input: i, save, uid, get } = ctx,
    now = Date.now(),
    alias = "Player-" + hash("duel", uid).slice(-6);
  async function round(key) {
    const r = await get(table, id(key));
    ensure(
      r.kind === "Round" && body(r).state === "final",
      "Only published results can be replayed.",
    );
    return body(r);
  }
  if (i.action === "matches") {
    const list = (
      await Promise.all(
        ["Match", "Opponent"].map((kind) => rows(ctx, { kind, owner: uid })),
      )
    ).flat();
    return {
      matches: list
        .sort((a, b) => b.$createdAt.localeCompare(a.$createdAt))
        .slice(0, 24)
        .map((r) => ({
          key: r.kind === "Match" ? r.$id : r.ref,
          title: body(r).title,
          date: r.$createdAt,
        })),
    };
  }
  if (["createDuel", "startReplay"].includes(i.action)) {
    const key = "match-" + randomBytes(14).toString("hex"),
      replay = i.action === "startReplay",
      c = replay ? await round(i.ref) : null;
    await save(
      table,
      "Match",
      c ? id(i.ref) : "duel",
      {
        title: c ? "Virtual · " + c.title : "Coding duel",
        n: c ? null : randomInt(problems.length),
        created: now,
        alias,
      },
      key,
    );
    return { key };
  }
  const ref = id(i.ref),
    r = await get(table, ref);
  ensure(r.kind === "Match");
  const m = body(r),
    duel = r.ref === "duel",
    host = r.owner === uid,
    oppKey = hash("opponent", ref),
    other = duel ? await get(table, oppKey, true) : null,
    guest = other?.owner === uid;
  if (duel && !other) {
    ensure(now - m.created < 86400000, "Unclaimed invitation expired.");
    if (i.action === "acceptDuel") {
      ensure(!host, "A second member must accept the invitation.");
      await save(
        table,
        "Opponent",
        ref,
        { start: now, alias, title: m.title },
        oppKey,
      );
      return { ok: true };
    }
    ensure(i.action === "match");
    return { title: m.title, waiting: true, host, now, duel };
  }
  ensure(host || guest, "This match is private.");
  const c = duel ? null : await round(r.ref),
    start = duel ? body(other).start : m.created,
    end =
      start +
      (duel ? 900000 : Math.max(60000, c.end - c.start - (c.delay || 0)));
  const tasks = duel
    ? [{ title: problems[m.n].title, n: m.n }]
    : c.tasks.map(
        ({ title, task, sample, output, points, seconds, memory }, n) => ({
          title,
          task,
          sample,
          output,
          points,
          seconds,
          memory,
          n,
        }),
      );
  if (i.action === "match") {
    const solved = await rows(ctx, { kind: "MatchSolve", ref });
    const scores = [r, ...(other ? [other] : [])]
      .map((person) => {
        const wins = solved.filter((s) => s.owner === person.owner).map(body);
        return {
          alias: body(person).alias,
          mine: person.owner === uid,
          done: wins.map((s) => s.n),
          time: wins.reduce((t, s) => t + s.elapsed, 0),
        };
      })
      .sort((a, b) => b.done.length - a.done.length || a.time - b.time);
    return { title: m.title, duel, now, start, end, tasks, scores };
  }
  const trial = i.action === "matchRun";
  ensure((trial || i.action === "matchSubmit") && now < end, "Time is up.");
  const n = i.n,
    code = field(i.code, 4000);
  ensure(
    Number.isInteger(n) &&
      tasks.some((t) => t.n === n) &&
      JSON.stringify(code).length <= 5300,
    "Check your problem and solution.",
  );
  if (duel && trial) ensure(validPair(n, i.x, i.y), "Check both inputs.");
  const cases = duel
    ? trial
      ? [[i.x, i.y, answer(n, i.x, i.y)]]
      : hidden(n)
    : test(c.tasks[n], trial, i.stdin);
  const result = await runner(i.language, code, cases, trial);
  if (!trial && result.verdict === "Accepted") {
    const finished = Date.now();
    ensure(finished < end, "Time is up.");
    const key = hash("matchSolve", ref, uid, n);
    if (!(await get(table, key, true)))
      await save(
        table,
        "MatchSolve",
        ref,
        { n, elapsed: finished - start },
        key,
      );
  }
  return result;
}
