import { field, hash, id, Invalid } from "../runtime.mjs";
import { query } from "./operations.mjs";
const D = "drawings",
  V = "label_votes",
  M = "molts",
  P = "lab_progress",
  path = (t) => "/tablesdb/cicada/tables/" + t + "/rows/",
  files = "/storage/buckets/assets/files",
  read = (r) => JSON.parse(r.body);
function check(value, message = "Check your selection.") {
  if (!value) throw new Invalid(message);
}
const initial = {
  labels: ["Samosa", "Bicycle", "Library", "Exam night"],
  quizzes: [
    [
      [
        "Which class needs more examples?",
        "The rarest",
        "The largest",
        "The first",
        0,
      ],
      [
        "One drawing copied 50 times adds…",
        "50 new styles",
        "Little variety",
        "50 labels",
        1,
      ],
      [
        "Which improves coverage?",
        "One pen only",
        "Only neat lines",
        "Many drawing styles",
        2,
      ],
    ],
    [
      [
        "A bicycle marked library is…",
        "A clean label",
        "Label noise",
        "A test score",
        1,
      ],
      [
        "Two reviewers disagree. What helps?",
        "Hide all votes",
        "Copy one vote",
        "Independent review",
        2,
      ],
      [
        "What should you judge?",
        "Fit to the prompt",
        "Artistic talent",
        "Drawing speed",
        0,
      ],
    ],
    [
      ["An epoch is…", "One pixel", "A full training pass", "A label", 1],
      [
        "Training improves while validation worsens. Likely cause?",
        "Underexposure",
        "More classes",
        "Overfitting",
        2,
      ],
      [
        "What controls update size?",
        "Learning rate",
        "File name",
        "Label order",
        0,
      ],
    ],
    [
      [
        "Why test on a friend?",
        "See a new style",
        "Raise the score",
        "Reuse training data",
        0,
      ],
      [
        "Which result measures generalisation?",
        "Training score",
        "Unseen examples",
        "File size",
        1,
      ],
      [
        "Which improves style diversity?",
        "Repeated copies",
        "More epochs only",
        "Use more artists",
        2,
      ],
    ],
    [
      [
        "What should a robustness test change?",
        "Public data",
        "A private copy",
        "The leaderboard",
        1,
      ],
      [
        "Which cells are errors in a confusion matrix?",
        "Diagonal",
        "All",
        "Off diagonal",
        2,
      ],
      [
        "One class keeps failing. Inspect…",
        "Its labels and coverage",
        "The site logo",
        "The timer",
        0,
      ],
    ],
    [
      [
        "What is the signal here?",
        "A gesture trace",
        "A user ID",
        "A label name",
        0,
      ],
      [
        "Why resample a trace?",
        "Change its class",
        "Give inputs equal length",
        "Erase motion",
        1,
      ],
      [
        "What makes a convincing test?",
        "A copied trace",
        "Training accuracy",
        "A fresh gesture",
        2,
      ],
    ],
  ],
};
const get = (c, t, k) => c.call(path(t) + id(k), "GET", null, false, true);
const config = async (c) => {
  const r = await get(c, M, "settings");
  return r ? read(r) : initial;
};
async function all(c, t, f = {}) {
  let a = [],
    cursor;
  do {
    const { rows } = await query(c, t, f, cursor);
    a.push(...rows);
    cursor = rows.length === 100 ? rows.at(-1).$id : null;
  } while (cursor);
  return a;
}
function grade(cfg, i) {
  check(
    Number.isInteger(i.stage) &&
      cfg.quizzes[i.stage] &&
      Array.isArray(i.answers) &&
      i.answers.length === 3,
  );
  return cfg.quizzes[i.stage].map((q, j) => q[4] === i.answers[j]);
}
const alias = (uid) => "Cicada " + hash("swarm-rank", uid).slice(0, 6);
async function overview(c, i) {
  const cfg = await config(c);
  if (i.op === "tryQuiz") return { correct: grade(cfg, i) };
  const [versions, current, counts] = await Promise.all([
    all(c, M, { kind: "Molt" }),
    get(c, M, "current"),
    Promise.all(
      cfg.labels.map(async (label) => {
        const count = async (kind) =>
          (await query(c, D, { kind, ref: label }, null, 1)).total;
        const [total, accepted] = await Promise.all([
          count(["Pending", "Split", "Accepted"]),
          count("Accepted"),
        ]);
        return { label, total, accepted };
      }),
    ),
  ]);
  const active = current ? read(current).key : "";
  const history = versions.map((r) => {
    const { accuracy, labels, errors, size, tested } = read(r);
    return {
      key: r.$id,
      date: r.$createdAt,
      accuracy,
      labels,
      errors,
      size,
      tested,
    };
  });
  return {
    counts,
    history,
    active,
    labels: cfg.labels,
    quizzes: cfg.quizzes.map((s) => s.map((q) => q.slice(0, 4))),
  };
}
async function bundle(c) {
  const ptr = await get(c, M, "current");
  if (!ptr) return {};
  const { key } = read(ptr),
    row = await get(c, M, key);
  check(row?.kind === "Molt");
  const { model, data, labels } = read(row);
  const file = async (k) =>
    JSON.parse(
      (
        await c.call(
          files + "/" + id(k) + "/download",
          "GET",
          null,
          false,
          false,
          true,
        )
      ).toString(),
    );
  const [weights, examples, hidden] = await Promise.all([
    file(model),
    file(data),
    all(c, M, { kind: "Hidden" }),
  ]);
  const omit = new Set(hidden.map((r) => r.ref));
  return {
    key,
    labels,
    weights,
    examples: examples.filter((x) => !omit.has(x.key)),
  };
}
export function swarmPublic(i, call) {
  if (i.action === "swarmInfo") return overview({ call }, i);
  if (i.action === "swarmBundle") return bundle({ call });
}
function validate(cfg) {
  check(
    Array.isArray(cfg.labels) &&
      cfg.labels.length >= 2 &&
      cfg.labels.length <= 6,
  );
  const labels = cfg.labels.map((v) => field(v, 32));
  check(new Set(labels.map((l) => l.toLowerCase())).size === labels.length);
  check(Array.isArray(cfg.quizzes) && cfg.quizzes.length === 6);
  const quizzes = cfg.quizzes.map((s) => {
    check(Array.isArray(s) && s.length === 3);
    return s.map((q) => {
      check(Array.isArray(q) && q.length === 5 && [0, 1, 2].includes(q[4]));
      return [...q.slice(0, 4).map((v) => field(v, 100)), q[4]];
    });
  });
  return { labels, quizzes };
}
function drawing(raw) {
  check(Array.isArray(raw) && raw.length && raw.length <= 32);
  let n = 0;
  for (const line of raw) {
    check(
      Array.isArray(line) &&
        line.length >= 2 &&
        line.length % 2 === 0 &&
        line.every((x) => Number.isInteger(x) && x >= 0 && x <= 255),
    );
    n += line.length;
  }
  check(
    n >= 12 && n <= 2400 && new Set(raw.flat()).size >= 4,
    "Draw a few more lines or simplify the sketch.",
  );
  return raw;
}
const sample = (r) => ({ key: r.$id, label: r.ref, lines: read(r).lines });
async function desk(c, lead) {
  const [rows, votes, passed] = await Promise.all([
    all(c, D),
    all(c, V, { kind: "Vote" }),
    all(c, P, { kind: "SwarmQuiz", owner: c.uid }),
  ]);
  const scores = new Map(),
    group = new Map();
  for (const v of votes) {
    if (!group.has(v.ref)) group.set(v.ref, []);
    group.get(v.ref).push(v);
  }
  const mine = [],
    queue = [],
    flagged = [];
  for (const r of rows) {
    if (r.kind === "Accepted")
      scores.set(r.owner, (scores.get(r.owner) || 0) + 1);
    if (r.owner === c.uid) mine.push({ ...sample(r), state: r.kind });
    if (lead && r.kind === "Reported") flagged.push(sample(r));
    if (r.owner === c.uid || !["Pending", "Split"].includes(r.kind)) continue;
    const panel = group.get(r.$id) || [],
      voted = panel.some((v) => v.owner === c.uid);
    if (voted && r.kind !== "Split") continue;
    queue.push({
      ...sample(r),
      state: r.kind,
      voted,
      comments: panel.map((v) => read(v).note).filter(Boolean),
    });
  }
  return {
    lead,
    mine,
    queue: queue.sort((a, b) => Number(a.voted) - Number(b.voted)).slice(0, 12),
    flagged: flagged.slice(0, 12),
    passed: passed.map((r) => Number(r.ref)),
    ranking: [...scores]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([k, n]) => ({ alias: alias(k), n })),
    alias: alias(c.uid),
    ...(lead ? { settings: await config(c) } : {}),
  };
}

import { pixels } from "./pixels.mjs";
async function partition(c, labels) {
  const rows = await all(c, D, { kind: "Accepted", ref: labels });
  const train = [],
    test = [],
    seen = new Set();
  for (const label of labels) {
    let a = 0,
      b = 0;
    for (const r of rows.filter((r) => r.ref === label)) {
      const image = pixels(read(r).lines);
      if (seen.has(image)) continue;
      seen.add(image);
      const item = { image, label, key: r.$id };
      // A given raster always stays in the same partition, across all versions.
      if (parseInt(hash("locked", image).slice(0, 8), 16) % 5 === 0) {
        if (b++ < 20) test.push(item);
      } else if (a++ < 80) train.push(item);
    }
    check(
      a + b >= 50 && a >= 30 && b >= 3,
      "Each category needs 50 unique approved drawings including at least 3 locked and 30 training examples.",
    );
  }
  return { train, test, signature: hash(train, test) };
}
async function upload(c, data) {
  const form = new FormData();
  form.append("fileId", "unique()");
  form.append(
    "file",
    new Blob([JSON.stringify(data)], { type: "application/json" }),
    "swarm.json",
  );
  return (await c.call(files, "POST", form)).$id;
}
async function publish(c, labels, i) {
  const { train, test, signature } = await partition(c, labels);
  check(
    signature === i.signature,
    "Drawings changed. Train again before publishing.",
  );
  const n = labels.length,
    weights = i.weights;
  check(
    Array.isArray(weights) &&
      weights.length === 4 &&
      weights.every(
        (a, j) =>
          Array.isArray(a) &&
          a.length === [256 * 24, 24, 24 * n, n][j] &&
          a.every((x) => Number.isFinite(x) && Math.abs(x) < 100),
      ),
  );
  check(
    Array.isArray(i.predictions) &&
      i.predictions.length === test.length &&
      i.predictions.every((v) => labels.includes(v)),
  );
  const errors = {},
    tested = test.length;
  let hits = 0;
  test.forEach((x, j) => {
    const guess = i.predictions[j];
    if (guess === x.label) hits++;
    else {
      const k = x.label + " → " + guess;
      errors[k] = (errors[k] || 0) + 1;
    }
  });
  const model = await upload(c, weights),
    data = await upload(c, train);
  const row = await c.save(M, "Molt", "lab", {
    model,
    data,
    labels,
    accuracy: hits / tested,
    errors,
    size: train.length,
    tested,
  });
  await c.save(M, "Current", "lab", { key: row.$id }, "current", true);
  return { key: row.$id };
}
async function pulse(c, event = {}) {
  await c.save(
    P,
    "Pulse",
    "show",
    { time: Date.now(), ...event },
    "pulse",
    true,
  );
}
async function race(c, lead, i) {
  const row = await get(c, P, "show");
  const now = Date.now();
  if (i.op === "start") {
    check(lead, "AI lead required.");
    check(!row || read(row).end < now, "A round is still running.");
    const { labels } = await config(c);
    const eligible = (
      await all(c, D, { kind: "Accepted", ref: labels })
    ).filter((r) => r.owner !== c.uid);
    const locked = eligible.filter(
      (r) =>
        parseInt(hash("locked", pixels(read(r).lines)).slice(0, 8), 16) % 5 ===
        0,
    );
    const pool = locked.length ? locked : eligible;
    check(
      pool.length,
      "Ask another member to contribute an approved drawing first.",
    );
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const start = now + 6000;
    await c.save(
      P,
      "Round",
      pick.$id,
      { key: hash("show", start), start, end: start + 20000, labels },
      "show",
      true,
    );
    await pulse(c);
    return { ok: true };
  }
  if (!row) return { now };
  const { key, start, end, labels } = read(row);
  const r = await get(c, D, row.ref);
  if (r?.kind !== "Accepted") return { now };
  const finished = now >= end;
  if (i.op === "guess") {
    check(
      key === i.key &&
        now >= start &&
        !finished &&
        labels.includes(i.label) &&
        r.owner !== c.uid,
      "Round closed, or you drew this one.",
    );
    check(i.machine ? lead && now >= start + 9500 : !lead);
    const who = i.machine ? "model" : c.uid;
    await c.save(
      P,
      "Guess",
      key,
      {
        alias: i.machine ? "Swarm Mind" : alias(c.uid),
        label: i.label,
        ms: now - start,
      },
      hash("guess", key, who),
    );
    await pulse(c, {
      key,
      entry:
        i.label === r.ref
          ? { alias: i.machine ? "Swarm Mind" : alias(c.uid), ms: now - start }
          : null,
    });
    return { ok: true };
  }
  const guesses = await all(c, P, { kind: "Guess", ref: key });
  const board = guesses
    .map(read)
    .filter((v) => v.label === r.ref)
    .sort((a, b) => a.ms - b.ms);
  const mine = guesses.find((g) => g.$id === hash("guess", key, c.uid));
  return {
    now,
    key,
    start,
    end,
    labels,
    drawing: r.$id,
    lines: lead || finished ? read(r).lines : undefined,
    answer: finished ? r.ref : "",
    mine: mine ? read(mine).label : "",
    artist: r.owner === c.uid,
    entries: guesses.length,
    board,
  };
}
export async function swarm(c) {
  const { input: i, uid, save } = c,
    lead = c.admin() || c.leads.includes("ai");
  if (["start", "race", "guess"].includes(i.op)) return race(c, lead, i);
  if (i.op === "desk") return desk(c, lead);
  if (i.op === "quiz") {
    const correct = grade(await config(c), i);
    if (correct.every(Boolean)) {
      const k = hash("swarmQuiz", uid, i.stage);
      if (!(await get(c, P, k)))
        await save(P, "SwarmQuiz", String(i.stage), { xp: 15 }, k);
    }
    return { correct };
  }
  if (i.op === "submit") {
    check(
      i.consent === true && (await config(c)).labels.includes(i.label),
      "Choose a current category and consent first.",
    );
    const lines = drawing(i.lines);
    check(pixels(lines).replace(/0/g, "").length >= 4, "Draw a larger shape.");
    check(
      (await query(c, D, { owner: uid }, null, 1)).total < 80,
      "Remove an old sketch to add another.",
    );
    await save(D, "Pending", i.label, {
      lines,
      consent: new Date().toISOString(),
    });
    return { ok: true };
  }
  if (["report", "delete", "resolve", "vote"].includes(i.op)) {
    const k = id(i.key),
      r = await c.get(D, k);
    const change = (kind) => c.call(path(D) + k, "PATCH", { data: { kind } });
    const hide = () => save(M, "Hidden", k, {}, hash("hide", k), true);
    if (i.op === "delete") {
      check(r.owner === uid);
      await hide();
      await c.remove(D, k);
      await pulse(c);
    } else if (i.op === "report") {
      await hide();
      await change("Reported");
      await pulse(c);
    } else if (i.op === "resolve") {
      check(lead && r.kind === "Reported");
      const prior = await all(c, V, { kind: "Vote", ref: k });
      const yes = prior.filter((v) => read(v).yes).length;
      await change(
        !i.keep
          ? "Rejected"
          : prior.length < 2
            ? "Pending"
            : yes * 2 === prior.length
              ? "Split"
              : yes * 2 > prior.length
                ? "Accepted"
                : "Rejected",
      );
      if (i.keep) await c.remove(M, hash("hide", k), true);
    } else {
      check(
        r.owner !== uid &&
          ["Pending", "Split"].includes(r.kind) &&
          typeof i.yes === "boolean",
        "That sketch is unavailable for review.",
      );
      const voteId = hash("vote", k, uid);
      await save(
        V,
        "Vote",
        k,
        { yes: i.yes, note: i.note ? field(i.note, 180) : "" },
        voteId,
      );
      const votes = await all(c, V, { kind: "Vote", ref: k });
      const yes = votes.filter((v) => read(v).yes).length,
        no = votes.length - yes;
      if (votes.length >= 2 && !(await get(c, M, hash("hide", k))))
        await change(yes === no ? "Split" : yes > no ? "Accepted" : "Rejected");
    }
    return { ok: true };
  }
  check(lead, "AI lead required.");
  if (i.op === "settings") {
    await save(M, "Settings", "lab", validate(i.settings), "settings", true);
    return { ok: true };
  }
  if (i.op === "rollback") {
    check((await c.get(M, id(i.key))).kind === "Molt");
    await save(M, "Current", "lab", { key: i.key }, "current", true);
    return { ok: true };
  }
  const { labels } = await config(c);
  if (i.op === "train") {
    const { train, test, signature } = await partition(c, labels);
    return { train, labels, test: test.map((x) => x.image), signature };
  }
  if (i.op === "evaluate") {
    const { test, signature } = await partition(c, labels);
    check(i.signature === signature && i.predictions?.length === test.length);
    return {
      accuracy:
        test.filter((t, j) => t.label === i.predictions[j]).length /
        test.length,
    };
  }
  if (i.op === "publish") return publish(c, labels, i);
  throw new Invalid("Unknown lab action.");
}
