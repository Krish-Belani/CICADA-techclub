import { problems } from "./problems.mjs";
export function summarize(rows, contests, uid, now = Date.now()) {
  const rates = problems.map(() => ({ attempts: 0, accepted: 0 }));
  const fields = new Map();
  for (const row of rows) {
    const submission = JSON.parse(row.body);
    const n = problems.findIndex((p) => p.title === submission.title);
    if (n >= 0 && !row.ref.startsWith("cup-")) {
      rates[n].attempts++;
      if (submission.passed === 12) rates[n].accepted++;
    }
    if (row.ref === "practice") continue;
    if (!fields.has(row.ref)) fields.set(row.ref, new Map());
    const field = fields.get(row.ref);
    if (!field.has(row.owner)) field.set(row.owner, new Set());
    if (submission.passed === 12 || submission.verdict === "Accepted")
      field.get(row.owner).add(submission.n ?? n);
  }
  let rating = 1200,
    rated = 0;
  const closed = contests
    .map((r) => ({ id: r.$id, end: Date.parse(JSON.parse(r.body).date) }))
    .filter((c) => c.end < now)
    .sort((a, b) => a.end - b.end);
  for (const c of closed) {
    const field = fields.get(c.id);
    if (!field?.has(uid) || field.size < 2) continue;
    let wins = 0;
    const score = field.get(uid).size;
    for (const [id, solved] of field)
      if (id !== uid)
        wins += solved.size < score ? 1 : solved.size === score ? 0.5 : 0;
    const expectation = 1 / (1 + 10 ** ((1200 - rating) / 400));
    rating = Math.round(rating + 32 * (wins / (field.size - 1) - expectation));
    rated++;
  }
  return { rates, rating: rated ? rating : null, rated };
}
export async function summary({ call, uid }) {
  async function query(table, kind, limit) {
    const params = new URLSearchParams();
    for (const q of [
      { method: "equal", attribute: "kind", values: [kind] },
      { method: "orderDesc", attribute: "$sequence" },
      { method: "limit", values: [limit] },
    ])
      params.append("queries[]", JSON.stringify(q));
    return (await call("/tablesdb/cicada/tables/" + table + "/rows?" + params))
      .rows;
  }
  const [attempts, contests] = await Promise.all([
    query("activity", "Submission", 500),
    query("content", "Contest", 100),
  ]);
  return summarize(attempts, contests, uid);
}
