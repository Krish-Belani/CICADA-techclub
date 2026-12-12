import { Invalid } from "../runtime.mjs";
const ids = { python: 100, c: 50, cpp: 54, java: 91, javascript: 102 };
const drivers = {
  python:
    "import sys\nfor row in sys.stdin:\n    print(solve(*map(int, row.split())))",
  c: '#include <stdio.h>\nint main(void){long long a,b;while(scanf("%lld%lld",&a,&b)==2)printf("%lld\\n",solve(a,b));return 0;}',
  cpp: "#include <iostream>\nint main(){long long a,b;while(std::cin>>a>>b)std::cout<<solve(a,b)<<std::endl;}",
  java: "public class Main { public static void main(String[] args){ java.util.Scanner in = new java.util.Scanner(System.in); while(in.hasNextLong()) System.out.println(Solution.solve(in.nextLong(),in.nextLong())); }}",
  javascript:
    'for (const row of require("fs").readFileSync(0,"utf8").trim().split("\\n")) console.log(solve(...row.split(" ").map(Number)));',
};
export function program(language, code) {
  if (!Object.hasOwn(ids, language))
    throw new Invalid("Select a supported language.");
  return code + "\n\n" + drivers[language] + "\n";
}
const unavailable =
  "The execution service is busy. Your draft is safe. Try again shortly.";
export async function execute(language, code, cases, trial, transport = fetch) {
  const full = !Array.isArray(cases);
  if (!Object.hasOwn(ids, language))
    throw new Invalid("Select a supported language.");
  const source = full ? code : program(language, code);
  const stdin = full
    ? cases.input
    : cases.map(([x, y]) => x + " " + y).join("\n") + "\n";
  const url =
    (process.env.JUDGE0_URL || "https://ce.judge0.com").replace(/\/$/, "") +
    "/submissions";
  const headers = { "Content-Type": "application/json" };
  if (process.env.JUDGE0_TOKEN)
    headers["X-Auth-Token"] = process.env.JUDGE0_TOKEN;
  const signal = AbortSignal.timeout(9800);
  const fields =
    "status,time,memory,stdout,compile_output" + (trial ? ",stderr" : "");
  const encode = (s) => Buffer.from(s).toString("base64");
  const decode = (s) => (s ? Buffer.from(s, "base64").toString("utf8") : "");
  async function call(path, payload) {
    const res = await transport(url + path, {
      method: payload ? "POST" : "GET",
      headers,
      signal,
      redirect: "error",
      body: payload ? JSON.stringify(payload) : undefined,
    });
    if (!res.ok) throw new Invalid(unavailable);
    return res.json();
  }
  let r;
  try {
    const { token } = await call("?base64_encoded=true&wait=false", {
      language_id: ids[language],
      source_code: encode(source),
      stdin: encode(stdin),
      enable_network: false,
      cpu_time_limit: full ? cases.seconds : 2,
      wall_time_limit: 6,
      memory_limit: full ? cases.memory * 1024 : 256000,
      max_file_size: 16,
    });
    if (!/^[0-9a-f-]{36}$/i.test(token)) throw new Invalid(unavailable);
    for (let i = 0; i < 12; i++) {
      await new Promise((done) => setTimeout(done, i < 2 ? 320 : 650));
      r = await call("/" + token + "?base64_encoded=true&fields=" + fields);
      if (r.status.id > 2) break;
    }
    if (!(r.status.id >= 3 && r.status.id <= 12))
      throw new Invalid(unavailable);
  } catch {
    throw new Invalid(unavailable);
  }
  const ok = r.status.id === 3;
  const output = ok ? decode(r.stdout).trim() : "";
  const values = output ? output.split(/\s+/) : [];
  const total = full ? 1 : cases.length;
  const normalize = (s) => s.trim().replace(/\s+/g, " ");
  const passed = full
    ? Number(ok && normalize(output) === normalize(cases.expected))
    : ok && values.length === cases.length
      ? cases.filter(
          (pair, i) =>
            /^[+-]?\d+(\.0+)?$/.test(values[i]) &&
            Number(values[i]) === pair[2],
        ).length
      : 0;
  const verdict = ok
    ? full && trial && !cases.expected
      ? "Finished"
      : passed === total
        ? "Accepted"
        : "Wrong answer"
    : r.status.id === 6
      ? "Compilation error"
      : r.status.id === 5
        ? "Time limit exceeded"
        : "Runtime error";
  // Never send private stdin, raw output, stderr, runner tokens or answers to submitters.
  return {
    passed,
    verdict,
    total,
    ms: r.time == null ? null : Math.round(Number(r.time) * 1000),
    kb: r.memory == null ? null : Number(r.memory),
    ...(trial
      ? {
          output: output.slice(0, 700),
          expected: full ? cases.expected || null : cases[0][2],
          detail: decode(r.compile_output || r.stderr).slice(0, 900),
        }
      : {}),
  };
}
