// Bounded arithmetic grammar. User input never enters the JS engine as code.
export function solve(source, x, y) {
  if (typeof source !== "string" || source.length > 180)
    throw Error("Use at most 180 characters.");
  const tokens = source.match(/\d+(?:\.\d+)?|[^\s]/g) || [];
  let i = 0;
  function atom() {
    const token = tokens[i++];
    if (token === "(") {
      const n = sum();
      if (tokens[i++] !== ")") throw Error("Missing closing parenthesis.");
      return n;
    }
    if (token === "-") return -atom();
    if (token === "x") return x;
    if (token === "y") return y;
    if (token && /^\d/.test(token)) return Number(token);
    throw Error("Expected x, y, a number or parentheses.");
  }
  function product() {
    let n = atom();
    while (["*", "/", "%"].includes(tokens[i])) {
      const op = tokens[i++],
        v = atom();
      n = op === "*" ? n * v : op === "/" ? n / v : n % v;
    }
    return n;
  }
  function sum() {
    let n = product();
    while (["+", "-"].includes(tokens[i]))
      n += tokens[i++] === "+" ? product() : -product();
    return n;
  }
  const value = sum();
  if (i !== tokens.length || !Number.isFinite(value))
    throw Error("Invalid expression or division by zero.");
  return value;
}
export const problems = [
  {
    title: "Team handshakes",
    task: "There are x students. Each pair shakes hands once. How many handshakes take place?",
    sample: [6, 0, 15],
  },
  {
    title: "Clock shift",
    task: "A 24-hour clock reads x. What hour will it show after y hours? Both inputs are nonnegative integers.",
    sample: [22, 5, 3],
  },
  {
    title: "Tile the border",
    task: "Count the outermost tiles of an x by y grid. Both dimensions are at least 2. Count corners once.",
    sample: [4, 5, 14],
  },
  {
    title: "Sum of squares",
    task: "Find the sum of the squares of all integers from 1 to x inclusive.",
    sample: [4, 0, 30],
  },
];
