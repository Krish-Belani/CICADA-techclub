import { randomBytes } from "node:crypto";
import { hash, field, id, Invalid } from "../runtime.mjs";
const table = "competitions";
const data = (row) => JSON.parse(row.body);
const insist = (v, msg = "Invalid competition request.") => {
  if (!v) throw new Invalid(msg);
};
const key = () => "cup-" + randomBytes(12).toString("hex");
const number = (n, min, max) => {
  insist(
    Number.isInteger(n) && n >= min && n <= max,
    "Check points, limits, penalty and times.",
  );
  return n;
};
function configuration(d) {
  const title = field(d.title, 90),
    rules = field(d.rules, 1100),
    start = number(d.start, 1, 9e12),
    end = number(d.end, start + 60000, 9e12);
  insist(end > Date.now(), "Choose a future end time.");
  insist(
    Array.isArray(d.tasks) && d.tasks.length > 0 && d.tasks.length <= 12,
    "Add 1 to 12 problems.",
  );
  const tasks = d.tasks.map((p) => ({
    title: field(p.title, 90),
    task: field(p.task, 3000),
    sample: field(p.sample, 2000),
    output: field(p.output, 2000),
    hidden: field(p.hidden, 10000),
    expected: field(p.expected, 10000),
    seconds: number(p.seconds, 1, 4),
    memory: number(p.memory, 64, 256),
    points: number(p.points, 1, 10000),
  }));
  insist(
    new Set(tasks.map((p) => p.title)).size === tasks.length,
    "Use distinct problem titles.",
  );
  const result = {
    title,
    rules,
    start,
    end,
    tasks,
    penalty: number(d.penalty, 0, 180),
    teams: d.teams === true,
    mode: d.mode === "points" ? "points" : "icpc",
  };
  insist(
    Buffer.byteLength(JSON.stringify(result)) <= 46000,
    "Shorten problem text or tests to fit 46 KB.",
  );
  return result;
}
export function phase(c, now) {
  if (c.state !== "published") return c.state;
  return c.paused
    ? "paused"
    : now < c.start
      ? "scheduled"
      : now < c.end
        ? "live"
        : "ended";
}
function visible(c) {
  return {
    title: c.title,
    rules: c.rules,
    start: c.start,
    end: c.end,
    penalty: c.penalty,
    teams: !!c.teams,
    mode: c.mode,
    paused: c.paused,
    board: c.board,
    state: c.state,
    news: c.news,
    confirmed: !!c.confirmed,
  };
}
export function standings(c, entries, attempts) {
  const stats = new Map(),
    groups = new Map();
  for (const row of entries) {
    const e = data(row);
    if (e.reason) continue;
    const ticket = (c.teams && e.teamId) || row.$id;
    if (!groups.has(ticket))
      groups.set(ticket, {
        alias: e.alias,
        ticket,
        score: 0,
        solved: 0,
        penalty: 0,
        last: 0,
        cells: c.tasks.map(() => ({ wrong: 0, done: false })),
      });
    stats.set(row.owner, groups.get(ticket));
  }
  for (const r of [...attempts].sort((a, b) => data(a).stamp - data(b).stamp)) {
    const s = stats.get(r.owner),
      a = data(r);
    if (!s || a.stamp < c.start || a.stamp > c.end) continue;
    const cell = s.cells[a.n];
    if (!cell || cell.done) continue;
    if (a.verdict !== "Accepted") {
      cell.wrong++;
      continue;
    }
    cell.done = true;
    s.solved++;
    s.score += c.mode === "points" ? c.tasks[a.n].points : 1;
    s.penalty += Math.floor(a.elapsed / 60000) + cell.wrong * c.penalty;
    s.last = Math.max(s.last, a.elapsed);
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.penalty - b.penalty ||
        a.last - b.last ||
        a.ticket.localeCompare(b.ticket),
    )
    .map((s, i) => ({ ...s, rank: i + 1 }));
}
export function test(p, trial, input) {
  if (trial)
    insist(
      typeof input === "string" && input.length <= 3000,
      "Use up to 3,000 input characters.",
    );
  return {
    input: trial ? input : p.hidden + "\n",
    expected: trial ? (input.trim() === p.sample ? p.output : "") : p.expected,
    seconds: p.seconds,
    memory: p.memory,
  };
}
export async function competition(ctx, runner) {
  const { uid, input: i, admin, name, call, get, save, remove } = ctx;
  const { action, op } = i,
    now = Date.now(),
    staff = await admin();
  const guard = () => insist(staff, "Owner or Admin access required.");
  const fetchRows = async (kind, ref, target = table, all = false) => {
    let cursor,
      rows = [];
    do {
      const params = new URLSearchParams();
      const q = [
        { method: "equal", attribute: "kind", values: [kind] },
        { method: "orderDesc", attribute: "$sequence" },
        { method: "limit", values: [100] },
      ];
      if (ref) q.push({ method: "equal", attribute: "ref", values: [ref] });
      if (cursor) q.push({ method: "cursorAfter", values: [cursor] });
      for (const filter of q)
        params.append("queries[]", JSON.stringify(filter));
      const page = await call(
        "/tablesdb/cicada/tables/" + target + "/rows?" + params,
      );
      rows.push(...page.rows);
      cursor = page.rows.length === 100 ? page.rows.at(-1).$id : null;
    } while (all && cursor);
    return rows;
  };
  if (action === "rounds") {
    if (i.manage) guard();
    const rows = await fetchRows("Round");
    return {
      now,
      rounds: rows
        .filter((r) => i.manage || data(r).state !== "draft")
        .map((r) => ({ key: r.$id, ...visible(data(r)) })),
    };
  }
  if (action === "host" || action === "desk") guard();
  const ref = action === "host" && op === "create" ? key() : id(i.ref);
  insist(ref.startsWith("cup-"));
  const read = async () => {
    const row = await get(table, ref);
    insist(row.kind === "Round");
    return data(row);
  };
  let c = action === "host" && op === "create" ? null : await read();
  const stage = c && phase(c, now),
    active = stage === "live";
  const reg = hash("entry", ref, uid);
  const signal = () =>
    save("chat_messages", "Pulse", "general", {}, "pulse", true).catch(
      () => {},
    );
  const entries = () => fetchRows("Entrant", ref, table, true);
  const attempts = () => fetchRows("Submission", ref, "activity", true);
  const scores = async () =>
    standings(c, ...(await Promise.all([entries(), attempts()])));
  const audit = async (target, verb) =>
    save(table, "Audit", target, {
      verb,
      at: now,
      actor: uid,
      subject: i.key ? String(i.key).slice(0, 36) : "",
      reason: i.reason ? String(i.reason).slice(0, 360) : "",
    });
  const snapshot = async (kind) => {
    const r = await get(table, hash(kind, ref), true);
    return r ? data(r).rows : [];
  };
  const snap = async (kind, rows) => {
    const body = {
      rows: rows.map(
        ({ rank, score, solved, penalty, alias, ticket, cells }) => ({
          balloons: cells.flatMap((cell, i) => (cell.done ? [i] : [])),
          rank,
          score,
          solved,
          penalty,
          alias,
          ticket,
        }),
      ),
    };
    insist(
      Buffer.byteLength(JSON.stringify(body)) < 64000,
      "The standings exceed the snapshot size.",
    );
    await save(table, kind, ref, body, hash(kind, ref), true);
  };
  if (action === "desk") {
    const [runs, all, events] = await Promise.all([
      attempts(),
      entries(),
      fetchRows("Audit", ref),
    ]);
    return {
      config: c,
      runs: runs.slice(0, 100).map((r) => ({
        key: r.$id,
        alias: all.find((e) => e.owner === r.owner)
          ? JSON.parse(all.find((e) => e.owner === r.owner).body).alias
          : "Member",
        ...data(r),
      })),
      entries: all.map((r) => ({
        ticket: r.$id,
        alias: data(r).alias,
        reason: data(r).reason,
      })),
      audit: events.map(data),
      standings: standings(c, all, runs),
      now,
    };
  }
  if (action === "host") {
    if (op === "export") {
      await audit(ref, op);
      return {
        rows: stage === "final" ? await snapshot("Results") : await scores(),
      };
    }
    let target = ref;
    if (["create", "duplicate", "edit"].includes(op)) {
      if (op === "edit")
        insist(
          ["draft", "scheduled"].includes(stage),
          "Only drafts and scheduled rounds can be edited.",
        );
      const cfg =
        op === "duplicate"
          ? configuration({
              ...c,
              start: now + 3600000,
              end: now + 10800000,
              title: (c.title + " copy").slice(0, 90),
            })
          : configuration(i.config);
      if (op === "edit" && c.state !== "draft")
        insist(
          !!c.teams === cfg.teams,
          "Team mode is locked after publication.",
        );
      if (op === "duplicate") target = key();
      c = {
        ...cfg,
        state: op === "edit" ? c.state : "draft",
        paused: 0,
        delay: 0,
        board: "live",
        news: op === "edit" ? c.news : [],
      };
      await audit(target, op);
    } else {
      insist(!["final", "cancelled"].includes(stage), "This round is locked.");
      insist(
        [
          "publish",
          "start",
          "pause",
          "resume",
          "extend",
          "end",
          "cancel",
          "freeze",
          "unfreeze",
          "hide",
          "post",
          "clarify",
          "disqualify",
          "rejudge",
          "confirm",
          "results",
        ].includes(op),
      );
      await audit(ref, op);
      switch (op) {
        case "publish":
          insist(stage === "draft" && c.end > now);
          c.state = "published";
          break;
        case "start":
          insist(["draft", "scheduled"].includes(stage));
          c.state = "published";
          c.end = now + c.end - c.start;
          c.start = now;
          break;
        case "pause":
          insist(active);
          c.paused = now;
          break;
        case "resume":
          insist(stage === "paused");
          c.delay += now - c.paused;
          c.end += now - c.paused;
          c.paused = 0;
          break;
        case "extend":
          insist(["live", "paused", "scheduled"].includes(stage));
          c.end += number(i.minutes, 1, 1440) * 60000;
          break;
        case "end":
          insist(active || stage === "paused");
          c.paused = 0;
          c.end = now;
          break;
        case "cancel":
          c.state = "cancelled";
          c.paused = 0;
          break;
        case "freeze":
          await snap("Frozen", await scores());
          c.board = "frozen";
          break;
        case "hide":
          c.board = "hidden";
          break;
        case "unfreeze":
          c.board = "live";
          break;
        case "post":
        case "clarify":
          c.news = [
            { time: now, type: op, text: field(i.text, 500) },
            ...c.news,
          ].slice(0, 10);
          break;
        case "disqualify": {
          const r = await get(table, id(i.key));
          insist(r.kind === "Entrant" && r.ref === ref);
          await call(
            "/tablesdb/cicada/tables/competitions/rows/" + r.$id,
            "PATCH",
            {
              data: {
                body: JSON.stringify({
                  ...data(r),
                  reason: field(i.reason, 360),
                }),
              },
            },
          );
          c.confirmed = false;
          break;
        }
        case "rejudge": {
          const r = await get("activity", id(i.key));
          insist(r.kind === "Submission" && r.ref === ref);
          const old = data(r),
            p = c.tasks[old.n];
          const verdict = await runner(
            old.language,
            old.code,
            test(p, false),
            false,
          );
          const current = await read();
          insist(
            current.state === "published" && !current.confirmed,
            "Results are locked.",
          );
          await call(
            "/tablesdb/cicada/tables/activity/rows/" + r.$id,
            "PATCH",
            { data: { body: JSON.stringify({ ...old, ...verdict }) } },
          );
          c = current;
          c.confirmed = false;
          break;
        }
        case "confirm":
          insist(stage === "ended", "End the round first.");
          await snap("Results", await scores());
          c.confirmed = true;
          break;
        case "results":
          insist(
            stage === "ended" && c.confirmed,
            "Confirm the winners first.",
          );
          c.state = "final";
          c.board = "live";
          break;
      }
    }
    await save(table, "Round", "club", c, target, true);
    if (c.state === "cancelled") await remove("content", target, true);
    else if (c.state !== "draft")
      await save(
        "content",
        "Contest",
        "club",
        {
          title: c.title,
          text: c.rules,
          date: new Date(c.end).toISOString(),
          start: new Date(c.start).toISOString(),
          state: c.state,
        },
        target,
        true,
      );
    await signal();
    return { key: target };
  }
  insist(c && c.state !== "draft", "Round unavailable.");
  if (action === "join") {
    insist(["scheduled", "live"].includes(stage), "Registration is closed.");
    const participant = (name || "Student").slice(0, 42) + "#" + reg.slice(-5);
    const details = { alias: participant };
    if (c.teams) {
      const invite = i.invite
          ? field(i.invite, 20)
          : randomBytes(10).toString("hex"),
        teamId = hash("team", ref, invite);
      const member =
        i.invite &&
        (await entries())
          .map(data)
          .find((e) => e.teamId === teamId && !e.reason);
      insist(!i.invite || member, "Invalid team invitation.");
      Object.assign(details, {
        teamId,
        invite,
        alias: member
          ? member.alias
          : field(i.team, 35) + " #" + teamId.slice(-4),
      });
    }
    await save(table, "Entrant", ref, details, reg);
    await save(
      "activity",
      "Registration",
      ref,
      {
        title: c.title,
        name: participant,
        ...(c.teams ? { team: details.alias } : {}),
      },
      hash("cup-reg", ref, uid),
      true,
    );
    await signal();
    return { ok: true };
  }
  const entry = await get(table, reg, true);
  if (action === "round") {
    const unlocked = ["live", "paused", "ended", "final"].includes(stage);
    const board =
      stage === "cancelled" || c.board === "hidden"
        ? []
        : stage === "final"
          ? await snapshot("Results")
          : c.board === "frozen"
            ? await snapshot("Frozen")
            : await scores();
    return {
      ...visible(c),
      now,
      joined: !!entry,
      reason: entry ? data(entry).reason : "",
      mine: (entry && data(entry).teamId) || entry?.$id,
      invite: entry && !data(entry).reason ? data(entry).invite : undefined,
      standings: board,
      tasks: unlocked
        ? c.tasks.map(
            ({ title, task, sample, output, points, seconds, memory }) => ({
              title,
              task,
              sample,
              output,
              points,
              seconds,
              memory,
            }),
          )
        : [],
    };
  }
  insist(
    active && entry && !data(entry).reason,
    "Register and wait for the live round.",
  );
  insist(["run", "submit"].includes(action));
  const p = c.tasks[number(i.n, 0, c.tasks.length - 1)];
  const code = field(i.code, 4000);
  insist(JSON.stringify(code).length <= 5300);
  const trial = action === "run";
  const result = await runner(i.language, code, test(p, trial, i.stdin), trial);
  if (!trial) {
    const fresh = await read(),
      person = await get(table, reg);
    insist(
      phase(fresh, Date.now()) === "live" && !data(person).reason,
      "Scoring closed during execution.",
    );
    await save("activity", "Submission", ref, {
      ...result,
      title: p.title,
      n: i.n,
      language: i.language,
      code,
      stamp: now,
      elapsed: now - c.start - c.delay,
    });
    await signal();
  }
  return result;
}
