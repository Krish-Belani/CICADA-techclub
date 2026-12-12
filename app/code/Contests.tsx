"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Trophy,
  Plus,
  Download,
  Clock3,
} from "lucide-react";
import { request, watch, dateLabel } from "../../lib/club";
import type { Member } from "./page";
import { Workspace, type Challenge } from "./Workspace";
type Score = {
  balloons?: number[];
  cells?: { done: boolean }[];
  alias: string;
  rank: number;
  solved: number;
  ticket: string;
  score: number;
  penalty: number;
};
type Round = {
  key: string;
  title: string;
  rules: string;
  start: number;
  end: number;
  paused: number;
  teams?: boolean;
  mode: string;
  penalty: number;
  state: string;
  board: string;
  tasks: Challenge[];
  confirmed?: boolean;
  news: { text: string; type: string; time: number }[];
};
type Read = Round & {
  now: number;
  invite?: string;
  joined: boolean;
  mine?: string;
  reason?: string;
  standings: Score[];
};
type Desk = {
  config: Round;
  standings: Score[];
  now: number;
  entries: { alias: string; ticket: string; reason?: string }[];
  runs: {
    key: string;
    alias: string;
    title: string;
    verdict: string;
    language: string;
    code: string;
    stamp: number;
  }[];
  audit: { at: number; actor: string; verb: string; reason: string }[];
};
type Args = Member & {
  id: string | null;
  manage: boolean;
  problem: string | null;
};
type Act = (op: string, extra?: Record<string, unknown>) => Promise<void>;
const judge = (data: object) => request(data, "judge");
const time = (n: number) => dateLabel(new Date(n).toISOString());
const local = (n: number) =>
  new Date(n - new Date(n).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
function phase(c: Round, now: number) {
  return c.state !== "published"
    ? c.state
    : c.paused
      ? "paused"
      : now < c.start
        ? "scheduled"
        : now < c.end
          ? "live"
          : "ended";
}
function clock(c: Round, now: number) {
  const stage = phase(c, now);
  if (!["paused", "scheduled", "live"].includes(stage))
    return stage === "final" ? "Results published" : stage;
  const s = Math.max(
    0,
    Math.ceil(
      ((stage === "scheduled" ? c.start : c.end) - (c.paused || now)) / 1000,
    ),
  );
  return (
    (stage === "paused"
      ? "Paused · "
      : stage === "scheduled"
        ? "Starts in "
        : "Time left ") +
    [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
      .map((v) => String(v).padStart(2, "0"))
      .join(":")
  );
}
function Board({
  rows,
  mine,
  hidden,
}: {
  rows: Score[];
  mine?: string;
  hidden?: boolean;
}) {
  const board = useRef<HTMLDivElement>(null),
    previous = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const positions = new Map<string, number>();
    board.current
      ?.querySelectorAll<HTMLElement>("[data-place]")
      .forEach((row) => {
        const key = row.dataset.place!,
          top = row.offsetTop,
          prior = previous.current.get(key);
        positions.set(key, top);
        if (
          prior !== undefined &&
          prior !== top &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          row.animate(
            [
              {
                transform: "translateY(" + (prior - top) + "px)",
                background: "#ff733e40",
              },
              { transform: "translateY(0)", background: "transparent" },
            ],
            { duration: 540, easing: "ease-out" },
          );
      });
    previous.current = positions;
  }, [rows]);
  return (
    <div className="boxC boardC" ref={board}>
      <h2>Standings</h2>
      {hidden ? (
        <p>The host has hidden the scoreboard.</p>
      ) : (
        <>
          <div className="scoreC">
            <span>#</span>
            <span>Participant</span>
            <span>Score</span>
            <span>Solved</span>
            <span>Penalty</span>
          </div>
          {rows.map((r) => (
            <div
              key={r.ticket}
              data-place={r.ticket}
              className={"scoreC " + (mine === r.ticket ? "activeC" : "")}
            >
              <span>{r.rank}</span>
              <b>
                {r.alias}
                <span className="balloonSet">
                  {(
                    r.balloons ||
                    r.cells?.flatMap((c, i) => (c.done ? [i] : [])) ||
                    []
                  ).map((i) => (
                    <span
                      key={i}
                      title={"Solved " + String.fromCharCode(65 + i)}
                      style={{
                        background:
                          "hsl(" + ((i * 137 + 19) % 360) + " 88% 72%)",
                      }}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                  ))}
                </span>
              </b>
              <span>{r.score}</span>
              <span>{r.solved}</span>
              <span>{r.penalty}</span>
            </div>
          ))}
          {!rows.length && (
            <p>Standings will appear here after registration.</p>
          )}
        </>
      )}
    </div>
  );
}
const empty: Challenge = {
  title: "",
  task: "",
  sample: "",
  output: "",
  hidden: "",
  expected: "",
  points: 100,
  seconds: 2,
  memory: 256,
};
function Edit({
  round,
  act,
  cancel,
}: {
  round?: Round;
  act: Act;
  cancel?: () => void;
}) {
  const [tasks, set] = useState(round?.tasks || [{ ...empty }]);
  const [base] = useState(Date.now);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void act(round ? "edit" : "create", {
      config: {
        title: f.get("title"),
        rules: f.get("rules"),
        start: Date.parse(String(f.get("start"))),
        end: Date.parse(String(f.get("end"))),
        penalty: Number(f.get("penalty")),
        mode: f.get("mode"),
        teams:
          round && round.state !== "draft"
            ? round.teams
            : f.get("teams") === "yes",
        tasks,
      },
    });
  }
  return (
    <form className="boxC padC editC" onSubmit={submit}>
      <h2>{round ? "Edit round" : "Create a competition"}</h2>
      <label>
        Title
        <input
          required
          maxLength={90}
          name="title"
          defaultValue={round?.title}
        />
      </label>
      <label>
        Rules
        <textarea
          required
          maxLength={1100}
          name="rules"
          defaultValue={round?.rules}
        />
      </label>
      <div className="twoC">
        <label>
          Start · local time
          <input
            type="datetime-local"
            required
            name="start"
            defaultValue={local(round?.start ?? base + 3600000)}
          />
        </label>
        <label>
          End · local time
          <input
            type="datetime-local"
            required
            name="end"
            defaultValue={local(round?.end ?? base + 10800000)}
          />
        </label>
        <label>
          Scoring
          <select name="mode" defaultValue={round?.mode}>
            <option value="icpc">ICPC · solved, then penalty</option>
            <option value="points">Points, then penalty</option>
          </select>
        </label>
        <label>
          Wrong attempt penalty · minutes
          <input
            name="penalty"
            type="number"
            min={0}
            max={180}
            required
            defaultValue={round?.penalty ?? 20}
          />
        </label>
      </div>
      <label>
        Competition format
        <select
          name="teams"
          defaultValue={round?.teams ? "yes" : "no"}
          disabled={!!round && round.state !== "draft"}
        >
          <option value="no">Individual</option>
          <option value="yes">Team · shared scoreboard</option>
        </select>
      </label>
      <h3>Problem set</h3>
      <p>
        Use full programs with standard input and output. Bundle multiple cases
        in one input file. Explain the format in each statement. Output is
        compared by whitespace-separated tokens. Code and inputs run on Judge0
        CE.
      </p>
      {tasks.map((p, n) => (
        <div key={n} className="boxC padC stack">
          <div className="toolsC">
            <b>Problem {String.fromCharCode(65 + n)}</b>
            {tasks.length > 1 && (
              <button
                type="button"
                onClick={() => set(tasks.filter((_, index) => index !== n))}
              >
                Remove
              </button>
            )}
          </div>
          {(
            [
              "title",
              "task",
              "sample",
              "output",
              "hidden",
              "expected",
              "points",
              "seconds",
              "memory",
            ] as const
          ).map((k, j) => {
            const label = [
              "Problem title",
              "Problem statement",
              "Sample input",
              "Sample output",
              "Private test input",
              "Private expected output",
              "Points",
              "CPU seconds (1–4)",
              "Memory in MB (64–256)",
            ][j];
            const change = (v: string | number) =>
              set(tasks.map((a, m) => (m === n ? { ...a, [k]: v } : a)));
            return (
              <label key={k}>
                {label}
                {j > 5 ? (
                  <input
                    type="number"
                    required
                    min={[1, 1, 64][j - 6]}
                    max={[10000, 4, 256][j - 6]}
                    value={p[k] || ""}
                    onChange={(e) => change(Number(e.target.value))}
                  />
                ) : j === 0 ? (
                  <input
                    required
                    maxLength={90}
                    value={p.title}
                    onChange={(e) => change(e.target.value)}
                  />
                ) : (
                  <textarea
                    value={p[k]}
                    required
                    maxLength={[90, 3000, 2000, 2000, 10000, 10000][j]}
                    onChange={(e) => change(e.target.value)}
                  />
                )}
              </label>
            );
          })}
        </div>
      ))}
      <div className="toolsC">
        {tasks.length < 12 && (
          <button
            type="button"
            className="btn"
            onClick={() => set([...tasks, { ...empty }])}
          >
            <Plus size={16} />
            Add problem
          </button>
        )}
        <button className="btn primary">
          {round ? "Save changes" : "Save draft"}
        </button>
        {cancel && (
          <button type="button" onClick={cancel}>
            Cancel edit
          </button>
        )}
      </div>
    </form>
  );
}
function exportRows(rows: Score[]) {
  const csv = [
    ["Rank", "Participant", "Score", "Solved", "Penalty (minutes)"],
    ...rows.map((r) => [r.rank, r.alias, r.score, r.solved, r.penalty]),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[\s=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "cicada-results.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function Host({
  desk,
  act,
  now,
  edit,
}: {
  desk: Desk;
  act: Act;
  now: number;
  edit: () => void;
}) {
  const c = desk.config,
    s = phase(c, now),
    locked = ["final", "cancelled"].includes(s);
  const options: Record<string, string> = {
    publish: "Publish schedule",
    start: "Start now",
    pause: "Pause",
    resume: "Resume",
    extend: "Extend",
    end: "End early",
    freeze: "Freeze board",
    unfreeze: "Show live board",
    hide: "Hide board",
    duplicate: "Duplicate",
    cancel: "Cancel competition",
    confirm: "Confirm winners",
    results: "Publish results",
  };
  const choices = [
    "duplicate",
    ...(locked
      ? []
      : [
          ...(s === "draft" ? ["publish"] : []),
          ...(["draft", "scheduled"].includes(s) ? ["start"] : []),
          ...(s === "live" ? ["pause"] : s === "paused" ? ["resume"] : []),
          ...(["live", "paused"].includes(s) ? ["end"] : []),
          ...(["live", "paused", "scheduled"].includes(s) ? ["extend"] : []),
          "freeze",
          "unfreeze",
          "hide",
          ...(s === "ended" ? [c.confirmed ? "results" : "confirm"] : []),
          "cancel",
        ]),
  ];
  return (
    <>
      <section className="boxC padC">
        <small>
          Host desk · {s} · Board {c.board}
        </small>
        <h1>{c.title}</h1>
        <p>
          {time(c.start)} — {time(c.end)} · {clock(c, now)}
        </p>
        <div className="toolsC">
          {["draft", "scheduled"].includes(s) && (
            <button className="btn" onClick={edit}>
              Edit problems &amp; schedule
            </button>
          )}
          {choices.map((op) => (
            <button
              className={
                "btn " + (["publish", "results"].includes(op) ? "primary" : "")
              }
              key={op}
              onClick={() => {
                if (op === "extend") {
                  const minutes = Number(prompt("Additional minutes", "15"));
                  if (minutes) void act(op, { minutes });
                } else if (
                  !["confirm", "results", "end", "start", "cancel"].includes(
                    op,
                  ) ||
                  confirm(options[op] + "?")
                )
                  void act(op);
              }}
            >
              {options[op]}
            </button>
          ))}
          <button className="btn" onClick={() => act("export")}>
            <Download size={15} />
            Export CSV
          </button>
        </div>
        {!locked && (
          <form
            className="toolsC bulletinC"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void act(String(f.get("kind")), { text: f.get("news") });
            }}
          >
            <select name="kind" aria-label="Post type">
              <option value="post">Announcement</option>
              <option value="clarify">Clarification</option>
            </select>
            <input
              required
              aria-label="Message"
              name="news"
              placeholder="Message to all participants"
              maxLength={500}
            />
            <button className="btn">Post</button>
          </form>
        )}
      </section>
      <div className="twoC">
        <Board rows={desk.standings} />
        <div className="boxC padC">
          <h2>Participants</h2>
          {desk.entries.map((r) => (
            <div className="entry" key={r.ticket}>
              {r.alias}{" "}
              {r.reason ||
                (!locked && (
                  <button
                    className="link"
                    onClick={() => {
                      const reason = prompt("Reason for disqualification");
                      if (reason)
                        void act("disqualify", { key: r.ticket, reason });
                    }}
                  >
                    Disqualify
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
      <section className="boxC padC">
        <h2>Live submissions</h2>
        {!desk.runs.length && <p>Waiting for submissions.</p>}
        {desk.runs.map((r) => (
          <details key={r.key}>
            <summary>
              {r.alias} · {r.title} · {r.verdict} · {time(r.stamp)}
            </summary>
            {r.language}
            <pre>{r.code}</pre>
            {!locked && !c.confirmed && (
              <button
                className="btn"
                onClick={() => act("rejudge", { key: r.key })}
              >
                Rejudge
              </button>
            )}
          </details>
        ))}
      </section>
      <details className="boxC padC">
        <summary>Audit log · latest 100 requests</summary>
        {desk.audit.map((r, n) => (
          <p key={n}>
            {time(r.at)} · {r.actor} · {r.verb} {r.reason}
          </p>
        ))}
      </details>
    </>
  );
}
export function Contests(props: Args) {
  const { id, manage, problem, user, login } = props,
    router = useRouter();
  const [rounds, setList] = useState<Round[]>(),
    [round, setRound] = useState<Read>(),
    [desk, setDesk] = useState<Desk>(),
    [now, setTime] = useState(0),
    [busy, wait] = useState(false),
    [message, show] = useState(""),
    [editing, edit] = useState(false);
  const delta = useRef(0),
    turn = useRef(0);
  const load = useCallback(async () => {
    if (!user || (manage && !user.admin)) return;
    const t = ++turn.current;
    try {
      const r = await judge({
        action: id ? (manage ? "desk" : "round") : "rounds",
        ref: id,
        manage,
      });
      if (t !== turn.current) return;
      delta.current = r.now - Date.now();
      setTime(r.now);
      if (!id) setList(r.rounds);
      else if (manage) setDesk(r);
      else setRound(r);
    } catch (e) {
      if (t === turn.current) show((e as Error).message);
    }
  }, [id, manage, user]);
  useEffect(() => {
    const first = setTimeout(load, 0),
      sync = setInterval(load, 15000),
      tick = setInterval(() => setTime(Date.now() + delta.current), 1000);
    let timer: ReturnType<typeof setTimeout>;
    const stop = user
      ? watch("chat_messages", () => {
          clearTimeout(timer);
          timer = setTimeout(load, 400);
        })
      : () => {};
    return () => {
      clearTimeout(first);
      clearTimeout(timer);
      clearInterval(sync);
      clearInterval(tick);
      stop();
    };
  }, [load, user]);
  const current = round || desk?.config;
  const state = current ? phase(current, now) : "";
  useEffect(() => {
    if (state === "live" || state === "ended") {
      const timer = setTimeout(load, 100);
      return () => clearTimeout(timer);
    }
  }, [state, load]);
  const act: Act = async (op, extra = {}) => {
    if (busy) return;
    wait(true);
    show("");
    try {
      const r = await judge({
        action:
          op === "startReplay"
            ? "startReplay"
            : op === "join"
              ? "join"
              : "host",
        ref: id,
        op,
        ...extra,
      });
      if (op === "startReplay") {
        router.push("/code?match=" + r.key);
        return;
      }
      if (op === "export") exportRows(r.rows);
      edit(false);
      if (r.key && r.key !== id)
        router.push("/code?view=manage&contest=" + r.key);
      else {
        await load();
        show(op === "join" ? "Registration confirmed." : "Saved.");
      }
    } catch (e) {
      show((e as Error).message);
    } finally {
      wait(false);
    }
  };
  const home = "/code?view=" + (manage ? "manage" : "contests");
  const n = Number(problem);
  if (!user)
    return (
      <main className="ccWrap">
        <h1>Competitions</h1>
        <p>
          Verify your institute account to view competition details and
          register.
        </p>
        <button className="btn primary" onClick={login}>
          Student login
        </button>
      </main>
    );
  if (manage && !user.admin)
    return <main className="ccWrap">Owner or Admin access required.</main>;
  if (
    !manage &&
    id &&
    round &&
    problem !== null &&
    round.tasks[n] &&
    round.joined
  )
    return (
      <>
        <div className="timerC">
          <Clock3 size={15} />
          {clock(round, now)} · {round.title}{" "}
          {round.news[0] && " · " + round.news[0].text}
        </div>
        <Workspace
          {...props}
          key={id + n}
          custom={round.tasks[n]}
          n={n}
          refId={id}
          blocked={state !== "live" || !!round.reason}
          refresh={() => {
            props.refresh();
            void load();
          }}
        />
      </>
    );
  return (
    <main className="ccWrap">
      <div className="toolsC titleC">
        <Link href={id ? home : "/code"}>
          <ArrowLeft size={16} />
          {id ? "All rounds" : "Problems"}
        </Link>
        {user.admin && (
          <Link
            className="link"
            href={manage ? "/code?view=contests" : "/code?view=manage"}
          >
            {manage ? "Participant view" : "Host desk"} ↗
          </Link>
        )}
      </div>
      {message && (
        <button
          role="status"
          className="warnC"
          onClick={() => {
            show("");
            void load();
          }}
        >
          {message} ×
        </button>
      )}
      <fieldset disabled={busy} className="stackC">
        {!id ? (
          <>
            <div className="toolsC titleC">
              <h1>{manage ? "Host competitions" : "Competitions"}</h1>
              {manage && (
                <button className="btn primary" onClick={() => edit(!editing)}>
                  {editing ? "Close" : "New competition"}
                </button>
              )}
            </div>
            {editing && manage && <Edit act={act} />}
            {!rounds ? (
              <p>Loading rounds…</p>
            ) : !rounds.length ? (
              <section className="boxC padC">
                <Trophy />
                <h2>No rounds yet</h2>
                <p>
                  Practice a daily problem while you wait for the first
                  competition.
                </p>
                <Link href="/code" className="link">
                  Browse problems →
                </Link>
              </section>
            ) : (
              rounds.map((c) => (
                <Link
                  key={c.key}
                  className="boxC padC"
                  href={home + "&contest=" + c.key}
                >
                  <small>
                    {clock(c, now)} · {c.mode}
                    {c.teams && " · Teams"}
                  </small>
                  <h2>{c.title}</h2>
                  <p>
                    {time(c.start)} — {time(c.end)}
                  </p>
                  <ArrowRight size={18} />
                </Link>
              ))
            )}
          </>
        ) : manage && desk ? (
          editing ? (
            <Edit round={desk.config} act={act} cancel={() => edit(false)} />
          ) : (
            <Host desk={desk} act={act} now={now} edit={() => edit(true)} />
          )
        ) : round ? (
          <>
            <section className="boxC padC">
              <small>
                {state} · {round.mode}
                {round.teams && " · Teams"} · {round.board} board
              </small>
              <h1>{round.title}</h1>
              <h2 className="activeC">{clock(round, now)}</h2>
              <p>
                {time(round.start)} — {time(round.end)}
              </p>
              <p className="preC">{round.rules}</p>
              <p>
                {round.mode === "icpc"
                  ? "Most problems solved"
                  : "Highest points"}{" "}
                wins. Ties use lowest penalty, then earliest last solve. Wrong
                attempts add {round.penalty} minutes on solved problems.
              </p>
              {state === "final" && (
                <button
                  className="btn primary"
                  disabled={busy}
                  onClick={() => act("startReplay")}
                >
                  Start virtual round
                </button>
              )}
              {round.teams && (
                <Link className="link" href={"/campus?tab=teams&event=" + id}>
                  Find teammates ↗
                </Link>
              )}
              {round.reason ? (
                <p>Disqualified · {round.reason}</p>
              ) : round.joined ? (
                <>
                  <b>Registered ✓</b>
                  {round.invite && ["scheduled", "live"].includes(state) && (
                    <label>
                      Private team invite
                      <input
                        readOnly
                        value={round.invite}
                        onFocus={(e) => e.target.select()}
                      />
                    </label>
                  )}
                  {state === "scheduled" && (
                    <Link className="link" href={"/events/" + id + "#register"}>
                      Manage registration →
                    </Link>
                  )}
                </>
              ) : (
                ["scheduled", "live"].includes(state) &&
                (round.teams ? (
                  <form
                    className="stackC"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act(
                        "join",
                        Object.fromEntries(new FormData(e.currentTarget)),
                      );
                    }}
                  >
                    <label>
                      Create a team
                      <input
                        name="team"
                        placeholder="New team name"
                        maxLength={35}
                      />
                    </label>
                    <label>
                      Or join by invitation
                      <input
                        name="invite"
                        placeholder="Private team invite"
                        maxLength={20}
                      />
                    </label>
                    <button className="btn primary" disabled={busy}>
                      Register with team
                    </button>
                  </form>
                ) : (
                  <button className="btn primary" onClick={() => act("join")}>
                    Register
                  </button>
                ))
              )}
              <Link className="link" href="/divisions/logistics#privacy">
                Registration privacy
              </Link>
              {round.news.map((r) => (
                <p key={r.time}>
                  <b>{r.type === "post" ? "Announcement" : "Clarification"}</b>{" "}
                  · {time(r.time)} · {r.text}
                </p>
              ))}
            </section>
            <div className="twoC">
              <div className="boxC padC">
                <h2>Problems</h2>
                {state === "scheduled" && <p>Problems unlock at the start.</p>}
                {round.tasks.map((p, n) => (
                  <div className="entry" key={n}>
                    {round.joined && !round.reason ? (
                      <Link href={"/code?contest=" + id + "&problem=" + n}>
                        {String.fromCharCode(65 + n)}. {p.title} ↗
                      </Link>
                    ) : (
                      p.title
                    )}
                    {round.mode === "points" && " · " + p.points + " pts"}
                  </div>
                ))}
              </div>
              <Board
                rows={round.standings}
                mine={round.mine}
                hidden={round.board === "hidden"}
              />
            </div>
          </>
        ) : (
          <p>Loading competition…</p>
        )}
      </fieldset>
    </main>
  );
}
