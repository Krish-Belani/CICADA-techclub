"use client";
import {
  useState,
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  Send,
  RotateCcw,
  Check,
  GripVertical,
  Flag,
  RefreshCw,
} from "lucide-react";
import { problems, languages } from "../../functions/judge/problems.mjs";
import { request, dateLabel, watch } from "../../lib/club";
import type { Member } from "./page";
const Editor = dynamic(
  async () => {
    const m = await import("@monaco-editor/react");
    m.loader.config({ paths: { vs: "/monaco/vs" } });
    return m.default;
  },
  { ssr: false },
);
type Lang = keyof typeof languages;
type Output = {
  verdict: string;
  passed: number;
  total: number;
  ms?: number;
  kb?: number;
  detail?: string;
  expected?: string;
  output?: string;
};
export type Challenge = {
  title: string;
  task: string;
  sample: string;
  output: string;
  points: number;
  seconds: number;
  memory: number;
  hidden?: string;
  expected?: string;
};
const templates: Record<Lang, string> = {
  python:
    "import sys\n\ndata = sys.stdin.read().split()\n# Print your answer to stdout\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n    // Read cin and write cout\n    return 0;\n}\n",
  c: "#include <stdio.h>\nint main(void) {\n    // Read stdin and write stdout\n    return 0;\n}\n",
  java: "import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n    }\n}\n",
  javascript:
    'const input = require("fs").readFileSync(0,"utf8").trim().split(/\\s+/);\n// Print your answer to stdout\n',
};
type Message = {
  key: string;
  author: { alias: string; seed: string };
  mine: boolean;
  text: string;
  created: string;
};
function Discuss({ n }: { n: number }) {
  const [messages, set] = useState<Message[]>([]),
    [text, write] = useState(""),
    [status, show] = useState(""),
    [version, update] = useState(0);
  const ref = "code-" + n;
  useEffect(() => {
    let active = true;
    const load = () =>
      request({ action: "messages", ref })
        .then((r) => {
          if (active) set(r.messages);
        })
        .catch(() => show("Discussion unavailable."));
    void load();
    const stop = watch("chat_messages", load);
    return () => {
      active = false;
      stop();
    };
  }, [ref, version]);
  return (
    <>
      <h2>
        Discuss{" "}
        <button
          aria-label="Refresh discussion"
          onClick={() => update((v) => v + 1)}
        >
          <RefreshCw size={15} />
        </button>
      </h2>
      <p>Use your chat alias. Share hints without posting complete answers.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await request({ action: "chat", ref, text });
            write("");
            show("");
            update((v) => v + 1);
          } catch {
            show("Could not send your comment.");
          }
        }}
      >
        <textarea
          aria-label="Comment"
          required
          maxLength={800}
          value={text}
          onChange={(e) => write(e.target.value)}
        />
        <button className="btn">Post comment</button>
      </form>
      <p role="status">{status}</p>
      {messages
        .slice()
        .reverse()
        .map((m) => (
          <div className="entry" key={m.key}>
            <b>
              {m.author.alias}#{m.author.seed.slice(0, 4)}
            </b>{" "}
            · {dateLabel(m.created)}
            <p>{m.text}</p>
            {!m.mine && (
              <button
                onClick={async () => {
                  const reason = prompt("Report reason");
                  if (reason)
                    try {
                      await request({
                        action: "chatReport",
                        key: m.key,
                        reason,
                      });
                      show("Report sent.");
                    } catch {
                      show("Could not report.");
                    }
                }}
              >
                <Flag size={14} /> Report
              </button>
            )}
          </div>
        ))}
    </>
  );
}
function Splitter({
  value,
  set,
  vertical = false,
}: {
  value: number;
  set: (n: number) => void;
  vertical?: boolean;
}) {
  const change = (v: number) => set(Math.min(74, Math.max(26, v)));
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = e.currentTarget.parentElement!.getBoundingClientRect();
    change(
      100 *
        (vertical
          ? (e.clientY - rect.top) / rect.height
          : (e.clientX - rect.left) / rect.width),
    );
  };
  function key(e: KeyboardEvent) {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      change(value + (["ArrowRight", "ArrowDown"].includes(e.key) ? 3 : -3));
    }
  }
  return (
    <div
      className={"gripC " + (vertical ? "horizontalC" : "")}
      role="separator"
      aria-label={vertical ? "Editor height" : "Description width"}
      aria-orientation={vertical ? "horizontal" : "vertical"}
      aria-valuemin={26}
      aria-valuemax={74}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      onKeyDown={key}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={move}
    >
      <GripVertical size={16} />
    </div>
  );
}
export function Workspace({
  user,
  history,
  login,
  refresh,
  n,
  custom,
  refId = "practice",
  match = false,
  blocked = false,
}: {
  n: number;
  custom?: Challenge;
  refId?: string;
  match?: boolean;
  blocked?: boolean;
} & Member) {
  const p = problems[n] || problems[0],
    title = custom?.title || p.title;
  const [tab, select] = useState("Description"),
    [lang, choose] = useState<Lang>("python"),
    [version, reset] = useState(0);
  const [left, width] = useState(40),
    [top, height] = useState(59),
    [panel, open] = useState("Testcase");
  const [x, setX] = useState(String(p.samples[0][0])),
    [y, setY] = useState(String(p.samples[0][1])),
    [stdin, setStdin] = useState(custom?.sample || "");
  const [result, setResult] = useState<Output>(),
    [busy, run] = useState(""),
    [error, show] = useState(""),
    [saved, save] = useState(true);
  const draftKey = ["cicada", user?.$id || "guest", refId, n, lang].join(".");
  const starter = custom ? templates[lang] : languages[lang].starter;
  const code = useRef("");
  const [initial, load] = useState<{ key: string; value: string }>();
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        code.current = localStorage.getItem(draftKey) ?? starter;
        save(true);
      } catch {
        code.current = starter;
        save(false);
      }
      load({ key: draftKey, value: code.current });
    });
    return () => {
      active = false;
    };
  }, [draftKey, starter, version]);
  function change(v: string) {
    code.current = v;
    try {
      localStorage.setItem(draftKey, v);
      save(true);
    } catch {
      save(false);
    }
  }
  function replace(v: string) {
    change(v);
    reset((r) => r + 1);
  }
  async function send(action: string) {
    if (!user) {
      login();
      return;
    }
    if (busy) return;
    run(action);
    show("");
    setResult(undefined);
    open("Result");
    try {
      if (!custom && action === "run" && (!x.trim() || !y.trim()))
        throw Error("Enter both integer inputs.");
      const r = await request(
        {
          action: match
            ? action === "run"
              ? "matchRun"
              : "matchSubmit"
            : action,
          n,
          language: lang,
          code: code.current,
          ref: refId,
          x: Number(x),
          y: Number(y),
          stdin,
        },
        "judge",
      );
      setResult(r);
      if (action === "submit") refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : "Could not run this program.");
    } finally {
      run("");
    }
  }
  const past = history.filter((r) => r.ref === refId && r.title === title);
  return (
    <main className="workC">
      <div className="toolbarC toolsC">
        <Link
          href={
            match
              ? "/code?match=" + refId
              : custom
                ? "/code?contest=" + refId
                : "/code"
          }
        >
          <ArrowLeft size={16} />
          {match || custom ? "Scoreboard" : "Problems"}
        </Link>
        <strong>
          {custom ? String.fromCharCode(65 + n) : n + 1}. {title}
        </strong>
        <div className="toolsC">
          <button className="btn" disabled={!!busy} onClick={() => send("run")}>
            <Play size={16} />
            Run
          </button>
          <button
            className="btn primary"
            disabled={!!busy || blocked}
            onClick={() => send("submit")}
          >
            <Send size={15} />
            {blocked ? "Closed" : "Submit"}
          </button>
        </div>
      </div>
      <div
        className="splitC"
        style={{ gridTemplateColumns: left + "% 12px minmax(0,1fr)" }}
      >
        <section className="boxC readC">
          <div className="tabsC">
            {(match
              ? ["Description"]
              : custom
                ? ["Description", "Submissions"]
                : ["Description", "Solutions", "Submissions", "Discuss"]
            ).map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => select(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="padC">
            {tab === "Description" &&
              (custom ? (
                <>
                  <small>
                    {custom.points} points · {custom.seconds}s · {custom.memory}{" "}
                    MB
                  </small>
                  <h1>{title}</h1>
                  <p className="preC">{custom.task}</p>
                  <h3>Sample input</h3>
                  <pre>{custom.sample}</pre>
                  <h3>Sample output</h3>
                  <pre>{custom.output}</pre>
                  <p>
                    Write a complete program. Read standard input and write only
                    the requested output. Java uses class Main.
                  </p>
                </>
              ) : (
                <>
                  <h1>{title}</h1>
                  <div className="toolsC">
                    <b className={p.level}>{p.level}</b>
                    {p.tags.join(" · ")}
                  </div>
                  <p>{p.task}</p>
                  <p>
                    Implement <code>solve(x, y)</code> and return one integer.
                    {p.bounds[3] === 0 &&
                      " The second argument is always zero."}
                  </p>
                  {p.samples.map(([a, b, c], i) => (
                    <div key={i}>
                      <h3>Example {i + 1}</h3>
                      <pre>
                        x = {a}, y = {b}
                        {"\n"}Output = {c}
                      </pre>
                      {i === 0 && <p>{p.explain}</p>}
                    </div>
                  ))}
                  <h3>Constraints</h3>
                  <p>
                    {p.bounds[0]} ≤ x ≤ {p.bounds[1]}
                    <br />
                    {p.bounds[2]} ≤ y ≤ {p.bounds[3]}
                  </p>
                </>
              ))}
            {tab === "Solutions" && (
              <>
                <h2>Approach</h2>
                <p>{p.idea}</p>
                <h3>Python</h3>
                <pre>
                  {"def solve(x, y):\n    " +
                    p.solution.replaceAll("\n", "\n    ")}
                </pre>
                <p>Time {p.cost} · Extra space O(1)</p>
              </>
            )}
            {tab === "Submissions" && (
              <>
                <h2>My submissions</h2>
                {!past.length && <p>No submissions for this problem yet.</p>}
                {past.map((r) => (
                  <details key={r.key}>
                    <summary>
                      {r.verdict ||
                        (r.passed === 12 ? "Accepted" : "Wrong answer")}{" "}
                      · {r.language || "Expression"}
                    </summary>
                    <p>
                      {dateLabel(r.created)} · {r.ms ?? "—"} ms · {r.kb ?? "—"}{" "}
                      KB
                    </p>
                    <pre>{r.code}</pre>
                    {r.language === lang && (
                      <button
                        className="link"
                        onClick={() => {
                          if (confirm("Replace the current draft?"))
                            replace(r.code || starter);
                        }}
                      >
                        Restore submission
                      </button>
                    )}
                  </details>
                ))}
              </>
            )}
            {!user && ["Discuss", "Submissions"].includes(tab) && (
              <button className="btn" onClick={login}>
                Student login
              </button>
            )}
            {tab === "Discuss" && user && <Discuss n={n} />}
          </div>
        </section>
        <Splitter value={left} set={width} />
        <section
          className="rightC"
          style={{ gridTemplateRows: top + "% 12px minmax(0,1fr)" }}
        >
          <div className="boxC editorC">
            <div className="toolsC">
              <select
                aria-label="Language"
                disabled={!!busy}
                value={lang}
                onChange={(e) => {
                  choose(e.target.value as Lang);
                  setResult(undefined);
                  open("Testcase");
                }}
              >
                {Object.entries(languages).map(([l, v]) => (
                  <option value={l} key={l}>
                    {v.label}
                  </option>
                ))}
              </select>
              <span>
                <Check size={14} />
                {saved ? "Local draft" : "Storage unavailable"}
              </span>
              <button
                aria-label="Reset code"
                onClick={() => {
                  if (confirm("Restore the starter code?")) replace(starter);
                }}
              >
                <RotateCcw size={16} />
              </button>
            </div>
            {initial?.key === draftKey && (
              <Editor
                key={draftKey + version}
                language={lang}
                theme="vs-dark"
                defaultValue={initial.value}
                onChange={(v) => change(v ?? "")}
                options={{
                  minimap: { enabled: false },
                  automaticLayout: true,
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  wordWrap: "on",
                  tabSize: 4,
                  padding: { top: 14 },
                  ariaLabel: "Solution code",
                }}
              />
            )}
          </div>
          <Splitter value={top} set={height} vertical />
          <div className="boxC resultC">
            <div className="tabsC">
              {["Testcase", "Result"].map((t) => (
                <button
                  key={t}
                  aria-pressed={panel === t}
                  onClick={() => open(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="padC">
              {panel === "Testcase" ? (
                custom ? (
                  <label>
                    Standard input
                    <textarea
                      value={stdin}
                      onChange={(e) => setStdin(e.target.value)}
                      maxLength={3000}
                    />
                  </label>
                ) : (
                  <>
                    <div className="toolsC">
                      {p.samples.map(([a, b], i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setX(String(a));
                            setY(String(b));
                          }}
                        >
                          Case {i + 1}
                        </button>
                      ))}
                    </div>
                    <div className="toolsC pairC">
                      <label>
                        x
                        <input
                          type="number"
                          value={x}
                          onChange={(e) => setX(e.target.value)}
                        />
                      </label>
                      <label>
                        y
                        <input
                          type="number"
                          value={y}
                          onChange={(e) => setY(e.target.value)}
                        />
                      </label>
                    </div>
                  </>
                )
              ) : (
                <div role="status">
                  {busy
                    ? "Running in an isolated environment…"
                    : error ||
                      (!result ? (
                        "Run a testcase or submit your solution."
                      ) : (
                        <>
                          <h3
                            className={
                              result.verdict === "Accepted" ? "Easy" : "Hard"
                            }
                          >
                            {result.verdict}
                          </h3>
                          <p>
                            {result.passed} / {result.total} passed ·{" "}
                            {result.ms ?? "—"} ms · {result.kb ?? "—"} KB
                          </p>
                          {result.output !== undefined && (
                            <pre>
                              {result.detail ||
                                "Output   " +
                                  result.output +
                                  (result.expected != null
                                    ? "\nExpected " + result.expected
                                    : "")}
                            </pre>
                          )}
                        </>
                      ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
      <div className="noticeC">
        Run and Submit send code and inputs to Judge0 CE for execution. Keep
        secrets out of code. Drafts stay on this device.
      </div>
    </main>
  );
}
