import { randomInt } from "node:crypto";
import { problems } from "./problems.mjs";
export function answer(n, x, y) {
  switch (n) {
    case 0:
      return (x * (x - 1)) / 2;
    case 1:
      return (x + y) % 24;
    case 2:
      return 2 * (x + y) - 4;
    case 3:
      return (x * (x + 1) * (2 * x + 1)) / 6;
    case 4: {
      let a = x,
        b = y;
      while (b) [a, b] = [b, a % b];
      return (x * y) / a;
    }
    case 5:
      return (x ^ y).toString(2).split("1").length - 1;
    case 6: {
      let r = 1;
      while (y) {
        if (y % 2) r = (r * x) % 10007;
        x = (x * x) % 10007;
        y = Math.floor(y / 2);
      }
      return r;
    }
    case 7: {
      let p = 0;
      for (let i = 2; i <= x; i++) p = (p + y) % i;
      return p + 1;
    }
    default:
      throw Error("Unknown problem");
  }
}
export function hidden(n) {
  const [a, b, c, d] = problems[n].bounds;
  const pairs = [
    [a, c],
    [b, d],
    [a, d],
    [b, c],
  ];
  const seen = new Set();
  const cases = [];
  while (cases.length < 12) {
    const [x, y] = pairs.pop() || [randomInt(a, b + 1), randomInt(c, d + 1)];
    const key = x + "_" + y;
    if (!seen.has(key)) {
      seen.add(key);
      cases.push([x, y, answer(n, x, y)]);
    }
  }
  return cases;
}
