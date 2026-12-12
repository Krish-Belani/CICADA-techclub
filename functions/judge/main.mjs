import { matches, matchActions } from "./matches.mjs";
import { competition } from "./competition.mjs";
import { handler, hash, id, Invalid } from "../runtime.mjs";
import { solve } from "./solve.mjs";
import { problems, validPair } from "./problems.mjs";
import { answer, hidden } from "./cases.mjs";
import { execute } from "./runner.mjs";
import { summary } from "./summary.mjs";
export function check(n, source) {
  if (!Number.isInteger(n) || n < 0 || n >= 4)
    throw new Invalid("Unknown challenge.");
  try {
    return hidden(n).filter(
      ([x, y, expected]) => Math.abs(solve(source, x, y) - expected) < 1e-7,
    ).length;
  } catch (e) {
    throw new Invalid(e.message);
  }
}
export async function judge(ctx, runner = execute) {
  const { input, uid, save, get, name } = ctx;
  const { code, n, action, language, x, y } = input;
  if (matchActions.includes(action)) return matches(ctx, runner);
  if (
    action === "round" ||
    action === "host" ||
    action === "rounds" ||
    action === "join" ||
    action === "desk" ||
    String(input.ref || "")
      .trim()
      .toLowerCase()
      .startsWith("cup-")
  )
    return competition(ctx, runner);
  if (action === "summary") return summary(ctx);
  if (!Number.isInteger(n) || !problems[n])
    throw new Invalid("Unknown problem.");
  if (
    typeof code !== "string" ||
    !code.trim() ||
    code.length > 4000 ||
    JSON.stringify(code).length > 5400
  )
    throw new Invalid("Enter a solution of up to 4,000 characters.");
  const ref = id(input.ref || "practice");
  const legacy = action === undefined && language === undefined;
  if (!legacy && action !== "run" && action !== "submit")
    throw new Invalid("Unsupported judge action.");
  if (action === "run") {
    if (!validPair(n, x, y))
      throw new Invalid("Use integer inputs within the problem constraints.");
    return runner(language, code, [[x, y, answer(n, x, y)]], true);
  }
  async function verifyContest() {
    if (ref === "practice") return;
    const contest = await get("content", ref);
    if (
      contest.kind !== "Contest" ||
      JSON.parse(contest.body).state ||
      !(Date.parse(JSON.parse(contest.body).date) > Date.now())
    )
      throw new Invalid("Contest is closed.");
  }
  await verifyContest();
  let result;
  if (legacy) {
    const passed = check(n, code);
    result = {
      passed,
      total: 12,
      verdict: passed === 12 ? "Accepted" : "Wrong answer",
    };
  } else {
    result = await runner(language, code, hidden(n), false);
    await verifyContest();
  }
  await save("activity", "Submission", ref, {
    title: problems[n].title,
    n,
    code,
    language: language || "expression",
    ...result,
  });
  if (result.passed === 12)
    await save(
      "scores",
      "Solved",
      ref,
      { title: problems[n].title, name, n },
      hash(uid, n, ref),
      true,
    );
  return result;
}
export default handler((ctx) => judge(ctx));
