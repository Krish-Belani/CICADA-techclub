"use client";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Ticket,
  CodeXml,
  Flame,
  Megaphone,
  UserRound,
  MessagesSquare,
  ShieldCheck,
  Check,
  Clock3,
  Lightbulb,
  ChartNoAxesColumn,
} from "lucide-react";
import {
  request,
  fromRow,
  dateLabel,
  type Student,
  type Item,
} from "../../lib/club";
import { codingStats } from "../../lib/stats.mjs";
type Props = {
  user: Student;
  items: Item[];
  revision: number;
  offline: boolean;
  open: (page: string, item?: Item) => void;
};
export function Loading() {
  return (
    <main
      className="dash frame skeleton"
      aria-busy="true"
      aria-label="Loading your dashboard"
    >
      <div />
      <section className="dashGrid">
        <div />
        <div />
        <div />
        <div />
      </section>
    </main>
  );
}
function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const clock = [
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
  return (seconds >= 86400 ? Math.floor(seconds / 86400) + "d " : "") + clock;
}
export function Dashboard({ user, items, revision, offline, open }: Props) {
  const [data, set] = useState<{
    history: Item[];
    completed: number;
    total: number;
  }>();
  const [failure, fail] = useState(false),
    [retry, reload] = useState(0);
  const [now, tick] = useState(Date.now),
    [more, expand] = useState(false),
    [all, showAll] = useState(false);
  useEffect(() => {
    let alive = true;
    const activity = async () => {
      const records: Item[] = [];
      let cursor;
      do {
        const r = await request({ action: "activity", cursor });
        records.push(...r.rows.map(fromRow));
        cursor = r.rows.length === 100 ? r.rows.at(-1).$id : null;
      } while (alive && cursor);
      return records;
    };
    Promise.all([activity(), request({ action: "profileProgress" })])
      .then(([history, p]) => {
        if (alive) {
          set({ history, total: p.total, completed: p.completed });
          fail(false);
        }
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [user.$id, revision, retry]);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const indiaDay = Math.floor((now + 19800000) / 86400000);
  const stats = useMemo(
    () => codingStats(data?.history || [], indiaDay * 86400000),
    [data, indiaDay],
  );
  if (failure && !data)
    return (
      <main className="frame dash">
        <p>We couldn’t load your dashboard.</p>
        <button className="btn" onClick={() => reload((v) => v + 1)}>
          Try again
        </button>
        <button className="link" onClick={() => open("Profile")}>
          My profile
        </button>
      </main>
    );
  if (!data) return <Loading />;
  const registrations = data.history.filter((i) => i.kind === "Registration");
  const next = items
    .filter(
      (i) =>
        ["Event", "Contest", "Hackathon"].includes(i.kind) &&
        Date.parse(i.date || "") > now,
    )
    .sort((a, b) => Date.parse(a.date!) - Date.parse(b.date!));
  const news = items.filter((i) => ["Announcement", "Result"].includes(i.kind));
  const peak = Math.max(1, ...stats.week.map((d) => d.count));
  const pct = Math.round((data.completed / data.total) * 100);
  function details(item: Item) {
    open(item.kind === "Contest" ? "CICADA Code" : "Details", item);
  }
  return (
    <main className="dash frame">
      <section className="welcome">
        <div>
          <div className="kicker">
            <span />
            Student dashboard
          </div>
          <h1>
            Welcome, {user.name}
            <em>.</em>
          </h1>
        </div>
        <div className="actions">
          {!user.admin && !!user.leads?.length && (
            <Link href="/admin/operations" className="btn">
              <ShieldCheck size={18} />
              Division admin
            </Link>
          )}
          <Link className="btn primary" href="/campus">
            My campus ↗
          </Link>
          <Link href="/divisions/logistics" className="btn">
            Event calendar
          </Link>
          {user.admin && (
            <button className="btn" onClick={() => open("Admin")}>
              <ShieldCheck size={18} />
              Admin
            </button>
          )}
          <button className="btn primary" onClick={() => open("Profile")}>
            <UserRound size={18} />
            My profile
          </button>
        </div>
      </section>
      {(failure || offline) && (
        <p role="alert">
          Some updates couldn’t load.{" "}
          <button className="accent" onClick={() => location.reload()}>
            Refresh
          </button>
        </p>
      )}
      <div className="dashGrid">
        <div className="dashColumn">
          <section className="tile agenda">
            <h2>
              <CalendarDays />
              Coming up
            </h2>
            {next.length ? (
              next.slice(0, more ? undefined : 3).map((i) => (
                <button
                  key={i.key}
                  className="eventLine"
                  onClick={() => details(i)}
                >
                  <span className="calendar">
                    {new Date(i.date!).toLocaleDateString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      month: "short",
                    })}
                    <b>
                      {new Date(i.date!).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "2-digit",
                      })}
                    </b>
                  </span>
                  <span className="eventCopy">
                    <small>
                      {i.kind}
                      {registrations.some((r) => r.ref === i.key) &&
                        " · Registered"}
                    </small>
                    <strong>{i.title}</strong>
                    <span>{dateLabel(i.date)}</span>
                  </span>
                  <span className="timer">
                    <span>
                      <Clock3 size={14} />
                      {i.kind === "Event" ? "Starts in" : "Closes in"}
                    </span>
                    {countdown(Date.parse(i.date!) - now)}
                  </span>
                  <ArrowUpRight size={18} />
                </button>
              ))
            ) : (
              <div className="dashEmpty">
                <p>
                  No upcoming events or contests. Practice a problem while you
                  wait.
                </p>
                <button className="link" onClick={() => open("CICADA Code")}>
                  Start coding <ArrowRight size={16} />
                </button>
              </div>
            )}
            {next.length > 3 && (
              <button className="link" onClick={() => expand(!more)}>
                {more ? "Show fewer" : "Show all " + next.length}
              </button>
            )}
          </section>
          <section className="tile">
            <h2>
              <Ticket />
              My registrations <span>{registrations.length}</span>
            </h2>
            {!registrations.length ? (
              <div className="dashEmpty">
                <p>Your event and hackathon sign-ups will appear here.</p>
                <Link href="/divisions/logistics#calendar" className="link">
                  Browse events <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              registrations.slice(0, all ? undefined : 4).map((i) => {
                const event = items.find((e) => e.key === i.ref);
                const content = (
                  <>
                    <span className="check">
                      <Check size={16} />
                    </span>
                    <span>
                      <strong>{i.title}</strong>
                      <span>
                        {i.team ? i.team + " · " : ""}
                        {event
                          ? dateLabel(event.date)
                          : "Registered " + dateLabel(i.created)}
                      </span>
                    </span>
                  </>
                );
                return event ? (
                  <button
                    key={i.key}
                    className="dashLine"
                    onClick={() => details(event)}
                  >
                    {content}
                    <ArrowUpRight size={18} />
                  </button>
                ) : (
                  <div className="dashLine" key={i.key}>
                    {content}
                  </div>
                );
              })
            )}
            {registrations.length > 4 && (
              <button className="link" onClick={() => showAll(!all)}>
                {all ? "Show fewer" : "Show all registrations"}
              </button>
            )}
          </section>
          <section className="tile">
            <h2>
              <Megaphone />
              Announcements
            </h2>
            {news.length ? (
              news.map((i) => (
                <button
                  className="dashLine"
                  key={i.key}
                  onClick={() => details(i)}
                >
                  <span>
                    <strong>{i.title}</strong>
                    <span>{i.text}</span>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
              ))
            ) : (
              <p>You’re up to date. Club news and results will appear here.</p>
            )}
          </section>
        </div>
        <div className="dashColumn">
          <section className="tile progressTile">
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(var(--orange) " + pct + "%, #193950 0)",
              }}
            >
              <b>{pct}%</b>
            </div>
            <div>
              <h2>Profile completion</h2>
              <p>
                {data.completed} of {data.total} fields filled
              </p>
              <button className="link" onClick={() => open("Profile")}>
                {pct === 100 ? "Review profile" : "Complete profile"}{" "}
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
          <section className="tile coding">
            <h2>
              <ChartNoAxesColumn />
              Coding activity
            </h2>
            <div className="numbers">
              <span>
                <b>{stats.solved}</b>Solved
              </span>
              <span>
                <b>{stats.attempts}</b>Submissions
              </span>
              <span>
                <b>
                  <Flame size={22} />
                  {stats.streak}
                </b>
                Day streak
              </span>
            </div>
            <div className="week" aria-label="Daily submissions in India time">
              {stats.week.map((day) => (
                <div
                  key={day.label}
                  title={day.label + " · " + day.count + " submissions"}
                >
                  <span>{day.count}</span>
                  <div>
                    <b
                      style={{
                        height: Math.max(3, (day.count / peak) * 100) + "%",
                      }}
                    />
                  </div>
                  {day.label}
                </div>
              ))}
            </div>
            <p>
              {stats.attempts
                ? stats.accepted +
                  " accepted · Streaks count submission days in IST."
                : "Submit your first solution to start a streak."}
            </p>
          </section>
          <section className="tile">
            <h2>Quick actions</h2>
            <div className="quick">
              <button onClick={() => open("CICADA Code")}>
                <CodeXml />
                CICADA Code
              </button>
              <Link href="/chat">
                <MessagesSquare />
                Club chat
              </Link>
              <Link href="/#events">
                <CalendarDays />
                All events
              </Link>
              <button onClick={() => open("Contact")}>
                <Lightbulb />
                Suggestion
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
