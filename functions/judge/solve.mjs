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
