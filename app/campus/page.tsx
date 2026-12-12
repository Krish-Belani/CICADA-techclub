"use client";
import { useEffect, useState, useRef, Suspense, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  ArrowBigUp,
  Medal,
  Plus,
  MessageCircle,
  Check,
} from "lucide-react";
import { admit } from "../../lib/auth";
import { request, dateLabel, type Student } from "../../lib/club";
import { problems } from "../../functions/judge/problems.mjs";
import SignIn from "../SignIn";
import "./campus.css";
const tabs = {
  progress: "My progress",
  projects: "Project showcase",
  teams: "Find a team",
  skills: "Skill exchange",
  mentors: "Mentorship",
  polls: "Live polls",
  questions: "Q&A",
};
type Tab = keyof typeof tabs;
const prompts = {
  projects:
    "Show what you built. Include a demo or source and tell people how to contribute.",
  teams: "Looking for teammates? Share your goal, open roles and timeline.",
  skills: "Offer a skill and say what you’d like to learn in return.",
  mentors: "Offer a mentoring session or ask for guidance on a specific topic.",
  polls: "Organisers publish polls here. You can change your vote.",
  questions:
    "Ask anonymously. Organisers review questions before publication. Replies use your alias.",
};
type Candidate = { alias: string; week: number; division: string; xp: number };
type Stats = {
  me: Candidate;
  leaders: Candidate[];
  number: string;
  today: number;
  days: Record<number, number>;
  badges: string[];
  divisions: { key: string; title: string; week: number }[];
};
type Reply = { key: string; mine: boolean; alias: string; text: string };
type Post = Reply & {
  title: string;
  created: string;
  pending: boolean;
  demo?: string;
  github?: string;
  options?: string[];
  counts: number[];
  choice: number;
  replies: Reply[];
  connections: {
    alias: string;
    text: string;
    key: string;
    status?: string;
    reply?: string;
  }[];
};
type Feed = {
  staff: boolean;
  alias: string;
  eventTitle: string;
  posts: Post[];
};
type Send = (op: string, extra?: object) => Promise<boolean>;
function Progress({
  data: d,
  user,
  send,
}: {
  data: Stats;
  user: Student;
  send: Send;
}) {
  const division = d.divisions.find((t) => t.key === d.me.division);
  const p = problems[d.today % problems.length];
  return (
    <div className="campGrid">
      <div>
        <article className="clubIdentity">
          <div className="campRow">
            <Image alt="CICADA" src="/mark.svg" width={52} height={52} />
            <small>
              IIM SAMBALPUR
              <br />
              CLUB MEMBER
            </small>
          </div>
          <h2>{user.name}</h2>
          <p>
            {division?.title || "CICADA"} · {d.me.alias}
          </p>
          <div className="campRow">
            <small>ID / {d.number}</small>
            <b>
              Level {1 + Math.floor(d.me.xp / 100)} · {d.me.xp} XP
            </b>
          </div>
          <progress
            max="100"
            value={d.me.xp % 100}
            aria-label="Level progress"
          />
        </article>
        <article>
          <small>Daily challenge</small>
          <h2>{p.title}</h2>
          <Link className="link" href={"/code?problem=" + p.slug}>
            Solve in CICADA Code <ArrowUpRight size={17} />
          </Link>
        </article>
        <article>
          <h2>Contributions</h2>
          <p>Last 20 weeks · {d.me.week} XP this week</p>
          <div className="campHeat">
            {Array.from({ length: 140 }, (_, i) => {
              const day = d.today - 139 + i,
                n = d.days[day] || 0,
                label =
                  new Date(day * 86400000).toISOString().slice(0, 10) +
                  " · " +
                  n +
                  " XP";
              return (
                <span
                  role="img"
                  key={day}
                  title={label}
                  aria-label={label}
                  style={{
                    background: n ? "var(--orange)" : "var(--edge)",
                    opacity: n ? Math.min(1, 0.4 + n / 100) : 1,
                  }}
                />
              );
            })}
          </div>
          <div className="actions">
            {d.badges.map((b) => (
              <b className="campBadge" key={b}>
                <Medal size={18} />
                {b}
              </b>
            ))}
          </div>
          <p>
            Earn 20 XP per first solve in practice or published results, 30 for
            check-in and 50 per hackathon project.
          </p>
        </article>
      </div>
      <div>
        <article>
          <small>Division battle · Weekly</small>
          <h2>Choose your division</h2>
          <p>
            Joining shares your alias, division and weekly XP with members.
            Scores reset Monday at midnight IST.
          </p>
          <select
            aria-label="Battle division"
            value={d.me.division}
            onChange={(e) => send("affiliation", { division: e.target.value })}
          >
            <option value="">Private · No ranking</option>
            {d.divisions.map((t) => (
              <option key={t.key} value={t.key}>
                {t.title}
              </option>
            ))}
          </select>
          {d.divisions.map((t) => (
            <div key={t.key} className="battle">
              <div className="campRow">
                <span>{t.title}</span>
                <b>{t.week}</b>
              </div>
              <progress
                aria-label={t.title}
                max={d.divisions[0].week || 1}
                value={t.week}
              />
            </div>
          ))}
        </article>
        <article>
          <h2>Weekly leaders</h2>
          {d.leaders.map((m, i) => (
            <div key={i} className="campRow battle">
              <span>
                {i + 1}. {m.alias}
              </span>
              <b>{m.week} XP</b>
            </div>
          ))}
          {!d.leaders.length && (
            <p>Join a division to start the leaderboard.</p>
          )}
        </article>
      </div>
    </div>
  );
}
function Connect({ p, send, tab }: { p: Post; send: Send; tab: string }) {
  const action =
    tab === "teams"
      ? "Request to join"
      : tab === "mentors"
        ? "Request mentorship"
        : tab === "skills"
          ? "Offer an exchange"
          : "Offer to contribute";
  if (p.mine && !p.connections.length) return null;
  return (
    <details className="connectClub">
      <summary>
        {p.mine
          ? p.connections.length + " private requests"
          : p.connections.length
            ? "My private request"
            : action}
      </summary>
      {!p.mine && !p.connections.length && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send("connect", {
              key: p.key,
              text: new FormData(e.currentTarget).get("text"),
            });
          }}
        >
          <label>
            Only the author will see this note and your alias
            <textarea
              name="text"
              placeholder="What would you like to work on together?"
              required
              maxLength={300}
            />
          </label>
          <button className="btn">Send request</button>
        </form>
      )}
      {p.connections.map((note) => (
        <div className="battle" key={note.key}>
          <b>
            {note.alias} · {note.status || "Pending"}
          </b>
          <p>{note.text}</p>
          {note.reply && <p>Next steps · {note.reply}</p>}
          {p.mine ? (
            !note.status && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send("respond", {
                    key: p.key,
                    note: note.key,
                    status: "accepted",
                    text: new FormData(e.currentTarget).get("text"),
                  });
                }}
              >
                <label>
                  Private reply
                  <textarea
                    name="text"
                    maxLength={300}
                    placeholder="Suggest a meeting time or share your team invite."
                    required
                  />
                </label>
                <div className="actions">
                  <button className="btn">Accept &amp; reply</button>
                  <button
                    className="link"
                    type="button"
                    onClick={() =>
                      send("respond", {
                        key: p.key,
                        note: note.key,
                        status: "declined",
                      })
                    }
                  >
                    Decline
                  </button>
                </div>
              </form>
            )
          ) : (
            <button
              className="link"
              onClick={() => send("withdraw", { key: p.key, note: note.key })}
            >
              Remove request
            </button>
          )}
        </div>
      ))}
    </details>
  );
}
function Board({
  data: d,
  tab,
  send,
}: {
  data: Feed;
  tab: Exclude<Tab, "progress">;
  send: Send;
}) {
  const [filter, search] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  async function post(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      values = Object.fromEntries(new FormData(form));
    if (
      await send("post", {
        ...values,
        options: String(values.options || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      })
    ) {
      form.reset();
      dialog.current?.close();
    }
  }
  const posts = d.posts.filter((p) =>
    (p.title + " " + p.text).toLowerCase().includes(filter.toLowerCase()),
  );
  const remove = (key: string, reply = false) => {
    if (confirm("Remove this contribution?"))
      void send(reply ? "removeReply" : "remove", { key });
  };
  return (
    <>
      <div className="campRow">
        <div>
          <small>
            {d.eventTitle || "Club-wide"} · {d.alias}
          </small>
          <h2>{tabs[tab]}</h2>
          <p>{prompts[tab]}</p>
        </div>
        {(tab !== "polls" || d.staff) && (
          <button
            className="btn primary"
            onClick={() => dialog.current?.showModal()}
          >
            <Plus size={18} />
            {tab === "questions"
              ? "Ask anonymously"
              : tab === "polls"
                ? "New poll"
                : "New post"}
          </button>
        )}
      </div>
      <dialog ref={dialog}>
        <div className="panel">
          <button
            className="close round"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
          >
            ×
          </button>
          <h2>{tabs[tab]}</h2>
          <p>{prompts[tab]}</p>
          <form onSubmit={post}>
            <label>
              Title
              <input name="title" maxLength={100} required />
            </label>
            <label>
              Details
              <textarea name="text" maxLength={700} required />
            </label>
            {tab === "projects" && (
              <>
                <label>
                  Live demo
                  <input name="demo" type="url" placeholder="https://…" />
                </label>
                <label>
                  GitHub repository
                  <input
                    name="github"
                    type="url"
                    placeholder="https://github.com/…"
                  />
                </label>
              </>
            )}
            {tab === "polls" && (
              <label>
                2–6 choices, one per line
                <textarea name="options" required />
              </label>
            )}
            <button className="btn primary">
              {tab === "questions" ? "Send for review" : "Publish"}
            </button>
          </form>
        </div>
      </dialog>
      <input
        type="search"
        value={filter}
        onChange={(e) => search(e.target.value)}
        aria-label="Search posts"
        placeholder="Search posts"
      />
      <div className="campPosts">
        {posts.map((p) => (
          <article key={p.key}>
            <div className="campRow">
              <small>
                {p.alias} · {dateLabel(p.created)}
              </small>
              {(p.mine || d.staff) && (
                <button onClick={() => remove(p.key)}>Remove</button>
              )}
            </div>
            <h2>{p.title}</h2>
            <p>{p.text}</p>
            {p.pending ? (
              <div className="campRow">
                Awaiting review{" "}
                {d.staff && (
                  <button
                    className="btn"
                    onClick={() => send("approve", { key: p.key })}
                  >
                    Approve
                  </button>
                )}
              </div>
            ) : (
              <>
                {tab === "projects" && (
                  <div className="actions">
                    {p.demo && (
                      <a
                        className="link"
                        href={p.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Demo ↗
                      </a>
                    )}
                    {p.github && (
                      <a
                        className="link"
                        href={p.github}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        GitHub ↗
                      </a>
                    )}
                    <button
                      className="btn"
                      disabled={p.mine || p.choice === 0}
                      onClick={() => send("vote", { key: p.key, choice: 0 })}
                    >
                      <ArrowBigUp size={16} />
                      {p.counts[0]} {p.choice === 0 ? "Upvoted" : "Upvotes"}
                    </button>
                  </div>
                )}
                {!["questions", "polls"].includes(tab) && (
                  <Connect tab={tab} p={p} send={send} />
                )}
                {p.options?.map((o, i) => (
                  <button
                    key={o}
                    className="campRow pollChoice"
                    aria-pressed={p.choice === i}
                    onClick={() => send("vote", { key: p.key, choice: i })}
                  >
                    {o}
                    <b>
                      {p.choice === i && <Check size={16} />}
                      {p.counts[i]}
                    </b>
                  </button>
                ))}
                <details>
                  <summary>
                    <MessageCircle size={16} />
                    {p.replies.length} replies ·{" "}
                    {tab === "teams" ? "Join the conversation" : "Reply"}
                  </summary>
                  {p.replies.map((r) => (
                    <div className="battle" key={r.key}>
                      <div className="campRow">
                        <b>{r.alias}</b>
                        {(r.mine || d.staff) && (
                          <button onClick={() => remove(r.key, true)}>
                            Remove
                          </button>
                        )}
                      </div>
                      <p>{r.text}</p>
                    </div>
                  ))}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      if (
                        await send("reply", {
                          key: p.key,
                          text: new FormData(form).get("text"),
                        })
                      )
                        form.reset();
                    }}
                  >
                    <input
                      aria-label="Reply"
                      placeholder="Reply to members…"
                      name="text"
                      maxLength={400}
                      required
                    />
                    <button className="link">Send reply ↗</button>
                  </form>
                </details>
              </>
            )}
          </article>
        ))}
      </div>
      {!posts.length && (
        <article>
          {filter ? "No matching posts." : "No posts here yet."}
        </article>
      )}
    </>
  );
}
function Content({
  tab,
  event,
  user,
}: {
  tab: Tab;
  event: string;
  user: Student;
}) {
  const [stats, setStats] = useState<Stats>(),
    [feed, setFeed] = useState<Feed>(),
    [error, fail] = useState("");
  const lock = useRef(false),
    sequence = useRef(0);
  const send: Send = async (op, extra = {}) => {
    if (lock.current) return false;
    const writing = op !== "progress" && op !== "board";
    if (writing) lock.current = true;
    const turn = ++sequence.current;
    try {
      const result = await request({
        action: "campus",
        op,
        tab,
        event,
        ...extra,
      });
      if (turn !== sequence.current) return false;
      if (tab === "progress") setStats(result);
      else setFeed(result);
      fail("");
      return true;
    } catch (e) {
      if (turn !== sequence.current) return false;
      const message = e instanceof Error ? e.message : "Try again.";
      fail(message);
      if (op === "post") alert(message);
      return false;
    } finally {
      if (writing) lock.current = false;
    }
  };
  useEffect(() => {
    const update = () => {
      if (!document.hidden)
        void send(tab === "progress" ? "progress" : "board");
    };
    update();
    const timer = setInterval(
      update,
      tab === "progress" ? 60000 : tab === "polls" ? 5000 : 15000,
    );
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
    // This component is keyed by board, event and account.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="link"
            onClick={() => send(tab === "progress" ? "progress" : "board")}
          >
            Retry
          </button>
        </p>
      )}
      {stats ? (
        <Progress data={stats} user={user} send={send} />
      ) : feed && tab !== "progress" ? (
        <Board tab={tab} data={feed} send={send} />
      ) : (
        !error && <p>Loading campus…</p>
      )}
    </>
  );
}
function Campus() {
  const params = useSearchParams(),
    key = params.get("tab") || "",
    tab: Tab = Object.hasOwn(tabs, key) ? (key as Tab) : "progress",
    event = params.get("event") || "";
  const [user, set] = useState<Student | null>();
  useEffect(() => {
    admit()
      .then(set)
      .catch(() => set(null));
  }, []);
  return (
    <main className="campus frame">
      <div className="campRow">
        <Link className="logo" href="/">
          <Image alt="" src="/mark.svg" width={44} height={44} /> CICADA
        </Link>
        <Link
          className="link"
          href={event ? "/events/" + encodeURIComponent(event) : "/dashboard"}
        >
          {event ? "Back to event" : "Dashboard"} ↗
        </Link>
      </div>
      <h1>
        Campus<em>.</em>
      </h1>
      <div className="campTabs">
        {(Object.keys(tabs) as Tab[]).map((t) => (
          <Link
            key={t}
            aria-current={tab === t ? "page" : undefined}
            href={
              "/campus?tab=" +
              t +
              (event && ["teams", "questions", "polls"].includes(t)
                ? "&event=" + encodeURIComponent(event)
                : "")
            }
          >
            {tabs[t]}
          </Link>
        ))}
      </div>
      {user === undefined ? (
        <p>Checking membership…</p>
      ) : user ? (
        <Content
          key={tab + event + user.$id}
          tab={tab}
          event={event}
          user={user}
        />
      ) : (
        <article className="panel">
          <p>Sign in with your institute account to join Campus.</p>
          <SignIn done={set} />
        </article>
      )}
    </main>
  );
}
export default function Page() {
  return (
    <Suspense>
      <Campus />
    </Suspense>
  );
}
