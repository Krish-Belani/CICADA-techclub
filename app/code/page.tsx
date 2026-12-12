"use client";
import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Flame,
  Search,
  Trophy,
  X,
  CalendarDays,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { admit } from "../../lib/auth";
import { request, fromRow, type Item, type Student } from "../../lib/club";
import { codingStats } from "../../lib/stats.mjs";
import { problems } from "../../functions/judge/problems.mjs";
import SignIn from "../SignIn";
import { Skyline } from "./Skyline";
import { Workspace } from "./Workspace";
import { Matches } from "./Matches";
import { Contests } from "./Contests";
export type Member = {
  user?: Student;
  history: Item[];
  login: () => void;
  refresh: () => void;
};
type Summary = {
  rates: { attempts: number; accepted: number }[];
  rating: number | null;
  rated: number;
};
const day = 86400000;
function Progress({
  history,
  summary,
  now,
}: Member & { summary?: Summary; now: number }) {
  const stats = codingStats(history, now);
  const counts = new Map<number, number>();
  for (const a of history) {
    const d = Math.floor((Date.parse(a.created!) + 19800000) / day);
    counts.set(d, (counts.get(d) || 0) + 1);
  }
  const today = Math.floor((now + 19800000) / day);
  const solved = problems.filter((p) =>
    history.some((r) => r.title === p.title && r.passed === 12),
  ).length;
  return (
    <aside className="profileC boxC">
      <h2>My progress</h2>
      <div
        className="ringC"
        style={{
          background:
            "conic-gradient(var(--orange) " +
            (100 * solved) / problems.length +
            "%,#17384f 0)",
        }}
      >
        <div>
          <b>
            {solved}
            <span> / {problems.length}</span>
          </b>
          Solved
        </div>
      </div>
      <div className="numbersC">
        <span>
          <Flame />
          {stats.streak} {stats.streak === 1 ? "day" : "days"}
          <small>Streak</small>
        </span>
        <span title="Rated after a completed contest with at least two competitors">
          <Trophy />
          {summary?.rating ?? "Unrated"}
          <small>
            Contest rating
            {summary?.rating
              ? " · " +
                (summary.rating >= 1600
                  ? "Master"
                  : summary.rating >= 1400
                    ? "Expert"
                    : summary.rating >= 1200
                      ? "Challenger"
                      : "Apprentice")
              : ""}
          </small>
        </span>
      </div>
      <h3>
        Submissions <span>16 weeks</span>
      </h3>
      <div className="gridC">
        {Array.from({ length: 112 }, (_, i) => {
          const d = today - 111 + i;
          const n = counts.get(d) || 0;
          const label =
            new Date(d * day).toISOString().slice(0, 10) +
            " · " +
            n +
            " submissions";
          return (
            <span
              title={label}
              aria-label={label}
              className={"dayC n" + Math.min(4, n)}
              key={i}
            />
          );
        })}
      </div>
      <div className="legendC">
        Less{" "}
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={"dayC n" + i} />
        ))}{" "}
        More
      </div>
    </aside>
  );
}
function Library(props: Member & { summary?: Summary; now: number }) {
  const { user, history, summary, now, login } = props;
  const [search, setSearch] = useState(""),
    [level, setLevel] = useState(""),
    [tag, setTag] = useState(""),
    [status, setStatus] = useState("");
  const daily = Math.floor((now + 19800000) / day) % problems.length;
  const p = problems[daily];
  const list = problems
    .map((p, n) => {
      const past = history.filter((s) => s.title === p.title);
      const state = past.some((r) => r.passed === 12)
        ? "Solved"
        : past.length
          ? "Attempted"
          : "Unsolved";
      return { p, n, state };
    })
    .filter(
      ({ p, n, state }) =>
        (!level || p.level === level) &&
        (!tag || p.tags.includes(tag)) &&
        (!status || status === state) &&
        [p.title, ...p.tags, String(n + 1)]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    );
  return (
    <main className="ccWrap libraryC">
      <div>
        <section className="sunC">
          <Skyline />
          <small>
            <CalendarDays size={16} />
            Daily problem
          </small>
          <h1>{p.title}</h1>
          <div className="toolsC">
            <span className={p.level}>{p.level}</span>· {p.tags.join(" / ")}
          </div>
          <Link href={"/code?problem=" + p.slug} className="btn primary">
            Solve today’s problem <ArrowRight size={16} />
          </Link>
        </section>
        <div className="toolsC titleC">
          <h2>
            Problems <span>{list.length}</span>
          </h2>
          <button
            onClick={() => {
              setSearch("");
              setTag("");
              setLevel("");
              setStatus("");
            }}
          >
            Reset filters
          </button>
        </div>
        <div className="filtersC">
          <label>
            <Search size={17} />
            <input
              aria-label="Search problems"
              type="search"
              placeholder="Search problems"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Difficulty"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="">Difficulty</option>
            {["Easy", "Medium", "Hard"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label="Topic"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          >
            <option value="">Topics</option>
            {[...new Set(problems.flatMap((p) => p.tags))].sort().map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label="Completion"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Status</option>
            {["Solved", "Attempted", "Unsolved"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        <section className="listC boxC">
          <div className="rowC">
            <span />
            <span>Problem</span>
            <span>Level</span>
            <span title="Based on the latest 500 submissions">Acceptance</span>
            <span />
          </div>
          {list.map(({ p, n, state }) => {
            const rate = summary?.rates[n];
            return (
              <Link
                className="rowC"
                key={p.slug}
                href={"/code?problem=" + p.slug}
              >
                <span title={state} aria-label={state}>
                  {state === "Solved" ? (
                    <CheckCircle2 className="Easy" size={18} />
                  ) : state === "Attempted" ? (
                    <CircleDashed className="Medium" size={18} />
                  ) : (
                    String(n + 1).padStart(2, "0")
                  )}
                </span>
                <b>
                  {p.title}
                  <span>{p.tags.join("  ·  ")}</span>
                </b>
                <span className={p.level}>{p.level}</span>
                <span>
                  {rate?.attempts
                    ? ((rate.accepted / rate.attempts) * 100).toFixed(1) + "%"
                    : "—"}
                </span>
                <ChevronRight size={16} />
              </Link>
            );
          })}
          {!list.length && (
            <p className="padC">
              No matches. Try a different topic or reset the filters.
            </p>
          )}
        </section>
      </div>
      <div className="sideC">
        {user ? (
          <Progress {...props} />
        ) : (
          <section className="boxC padC">
            <h2>My progress</h2>
            <p>
              Sign in to run code, track your streak and see club acceptance
              rates.
            </p>
            <button className="btn" onClick={login}>
              Student login
            </button>
          </section>
        )}
        <Link className="boxC padC" href="/code?match=new">
          <h3>Duels &amp; virtual rounds ↗</h3>
          <p>Challenge a member or replay a past round.</p>
        </Link>
        <Link className="minorC" href="/campus">
          Campus XP &amp; weekly rankings ↗
        </Link>
        <Link className="boxC padC" href="/code?view=contests">
          <Trophy />
          <h3>
            Competitions <ArrowRight size={16} />
          </h3>
          <p>Register for a round or view the standings.</p>
        </Link>
        <Link className="minorC" href="/divisions/coding">
          Competitive Coding &amp; Hackathons ↗
        </Link>
      </div>
    </main>
  );
}
function Code() {
  const params = useSearchParams(),
    match = params.get("match"),
    slug = params.get("problem"),
    contest = params.get("contest"),
    view = params.get("view");
  const [user, setUser] = useState<Student>(),
    [loaded, ready] = useState(false),
    [history, setHistory] = useState<Item[]>([]),
    [summary, setSummary] = useState<Summary>(),
    [revision, reload] = useState(0),
    [issue, notice] = useState(""),
    [now, setTime] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    const tick = () => setTime(Date.now());
    const timer = setInterval(tick, 60000);
    admit()
      .then((u) => {
        if (live) setUser(u);
      })
      .catch(() => {})
      .finally(() => {
        if (live) {
          tick();
          ready(true);
        }
      });
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!user) return;
    let live = true;
    async function collect() {
      let cursor;
      const h: Item[] = [];
      do {
        const r = await request({ action: "activity", cursor });
        h.push(
          ...r.rows.map(fromRow).filter((i: Item) => i.kind === "Submission"),
        );
        cursor = r.rows.length === 100 ? r.rows.at(-1).$id : null;
      } while (live && cursor);
      if (live) setHistory(h);
    }
    Promise.all([
      collect(),
      request({ action: "summary" }, "judge").then((s) => {
        if (live) setSummary(s);
      }),
    ])
      .then(() => {
        if (live) notice("");
      })
      .catch(() => {
        if (live) notice("Some coding statistics are unavailable.");
      });
    return () => {
      live = false;
    };
  }, [user, revision]);
  const member = {
    user,
    history,
    login: () => dialog.current?.showModal(),
    refresh: () => reload((v) => v + 1),
  };
  const index = problems.findIndex((p) => p.slug === slug);
  const contestView = !!contest || view === "contests" || view === "manage";
  return (
    <>
      <div className="cbar">
        <Link href="/code" className="logo">
          <Image src="/mark.svg" width={38} height={32} alt="" />
          CICADA <em>Code</em>
        </Link>
        <Link className={!contestView ? "activeC" : ""} href="/code">
          Problems
        </Link>
        <Link
          className={contestView ? "activeC" : ""}
          href="/code?view=contests"
        >
          Contests
        </Link>
        <div className="toolsC">
          {user?.admin && (
            <Link href="/code?view=manage" aria-label="Host competitions">
              <ShieldCheck size={18} />
              <span>Host</span>
            </Link>
          )}
          {user ? (
            <>
              <Link href="/dashboard" aria-label="Dashboard">
                <LayoutDashboard size={17} />
                <span>Dashboard</span>
              </Link>
              <Link href="/chat" aria-label="Chat">
                <MessageSquare size={17} />
              </Link>
            </>
          ) : (
            loaded && <button onClick={member.login}>Sign in</button>
          )}
        </div>
      </div>
      {issue && (
        <button className="warnC" onClick={member.refresh}>
          {issue} Retry
        </button>
      )}
      {!loaded ? (
        <div className="ccWrap" role="status">
          Loading CICADA Code…
        </div>
      ) : match ? (
        <Matches key={match} id={match} problem={slug} {...member} />
      ) : contestView ? (
        <Contests
          key={(contest || "list") + view}
          {...member}
          id={contest}
          manage={view === "manage"}
          problem={slug}
        />
      ) : index >= 0 ? (
        <Workspace
          key={String(slug) + (user?.$id || "")}
          {...member}
          n={index}
        />
      ) : (
        <Library {...member} now={now} summary={summary} />
      )}
      <dialog ref={dialog}>
        <div className="panel">
          <button
            aria-label="Close"
            className="close round"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <SignIn
            done={(u) => {
              setUser(u);
              dialog.current?.close();
            }}
          />
        </div>
      </dialog>
    </>
  );
}
export default function Page() {
  return (
    <Suspense>
      <Code />
    </Suspense>
  );
}
