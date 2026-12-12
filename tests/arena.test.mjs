import { test } from "node:test";
import assert from "node:assert/strict";
import { solve } from "../functions/judge/solve.mjs";
import { check } from "../functions/judge/main.mjs";
import api from "../functions/api/main.mjs";
test("arithmetic precedence and input limits", () => {
  assert.equal(solve("-(x+y)*3+4/2", 3, 5), -22);
  for (const s of ["globalThis", "x.y", "1/0", "(", "5".repeat(181), "x x", ""])
    assert.throws(() => solve(s, 1, 1));
});
test("judges all four challenges", () =>
  ["x*(x-1)/2", "(x+y)%24", "2*(x+y)-4", "x*(x+1)*(2*x+1)/6"].forEach(
    (s, n) => {
      assert.equal(check(n, s), 12);
      assert.ok(check(n, "0") < 12);
    },
  ));
test("no anonymous writes", async () =>
  assert.equal(
    await api({ req: { headers: {} }, res: { json: (_, status) => status } }),
    401,
  ));
