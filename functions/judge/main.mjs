import { handler, hash, id, Invalid } from "../runtime.mjs";
import { solve, problems } from "./solve.mjs";
export function check(n, source) {
  if (!Number.isInteger(n) || !problems[n])
    throw new Invalid("Unknown challenge.");
  let passed = 0;
  for (let i = 0; i < 12; i++) {
    const x = [2, 3, 6, 8, 17, 22, 7, 23, 10, 15, 4, 5][i],
      y = 2 + i * i;
    const answer = [
      (x * (x - 1)) / 2,
      (x + y) % 24,
      2 * x + 2 * y - 4,
      (x * (x + 1) * (2 * x + 1)) / 6,
    ][n];
    try {
      if (Math.abs(solve(source, x, y) - answer) < 1e-7) passed++;
    } catch (e) {
      throw new Invalid(e.message);
    }
  }
  return passed;
}
export default handler(async ({ input, uid, save, get, name }) => {
  const { code, n } = input;
  const ref = id(input.ref || "practice");
  if (ref !== "practice") {
    const contest = await get("content", ref);
    if (
      contest.kind !== "Contest" ||
      Date.parse(JSON.parse(contest.body).date) < Date.now()
    )
      throw new Invalid("Contest is closed.");
  }
  const passed = check(n, code);
  await save("activity", "Submission", ref, {
    title: problems[n].title,
    code,
    passed,
  });
  if (passed === 12)
    await save(
      "scores",
      "Solved",
      ref,
      { title: problems[n].title, name, n },
      hash(uid, n, ref),
      true,
    );
  return { passed };
});
