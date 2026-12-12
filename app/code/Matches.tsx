"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { request, dateLabel } from "../../lib/club";
import type { Member } from "./page";
import { Workspace, type Challenge } from "./Workspace";
type Match = {
  title: string;
  now: number;
  waiting?: boolean;
  host: boolean;
  duel: boolean;
  end: number;
  tasks: (Challenge & { n: number })[];
  scores: { alias: string; mine: boolean; done: number[]; time: number }[];
};
export function Matches({
  id,
  problem,
  ...member
}: Member & { id: string; problem: string | null }) {
  const router = useRouter();
  const [data, set] = useState<Match>(),
    [list, recent] = useState<{ title: string; date: string; key: string }[]>(),
    [error, fail] = useState(""),
    [now, tick] = useState(0),
    [rev, refresh] = useState(0),
    [busy, wait] = useState(false);
  const lobby = id === "new",
    url = "/code?match=" + encodeURIComponent(id);
  useEffect(() => {
    if (!member.user) return;
    let active = true,
      delta = 0,
      loading = false;
    async function update() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const r = await request(
          { action: lobby ? "matches" : "match", ref: id },
          "judge",
        );
        if (!active) return;
        fail("");
        if (lobby) recent(r.matches);
        else {
          delta = r.now - Date.now();
          tick(r.now);
          set(r);
        }
      } catch (e) {
        if (active) fail((e as Error).message);
      } finally {
        loading = false;
      }
    }
    void update();
    const timer = lobby ? undefined : setInterval(update, 5000),
      clock = lobby
        ? undefined
        : setInterval(() => tick(Date.now() + delta), 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", update);
    };
  }, [id, lobby, member.user, rev]);
  async function act(action: string) {
    wait(true);
    fail("");
    try {
      const r = await request({ action, ref: id }, "judge");
      if (r.key) router.push("/code?match=" + r.key);
      else refresh((v) => v + 1);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const task =
      problem !== null && data?.tasks?.find((t) => t.n === Number(problem)),
    left = Math.max(0, Math.ceil(((data?.end || 0) - now) / 1000)),
    time = left
      ? Math.floor(left / 60) +
        ":" +
        String(left % 60).padStart(2, "0") +
        " remaining"
      : "Time’s up";
  if (member.user && task && data)
    return (
      <>
        <div className="timerC">
          {time} · {data.title}
        </div>
        <Workspace
          {...member}
          refresh={() => refresh((v) => v + 1)}
          match
          key={task.n}
          n={task.n}
          refId={id}
          custom={data.duel ? undefined : task}
          blocked={!left}
        />
      </>
    );
  return (
    <main className="ccWrap">
      <section className="boxC padC stackC">
        <Link className="link" href={lobby ? "/code" : "/code?match=new"}>
          ← {lobby ? "Problems" : "My matches"}
        </Link>
        <h1>
          {lobby ? "Duels & virtual rounds" : data?.title || "Private match"}
        </h1>
        {error && <p role="alert">{error}</p>}
        {!member.user ? (
          <button className="btn primary" onClick={member.login}>
            Student login
          </button>
        ) : lobby ? (
          <>
            <p>
              Invite another member to a 15-minute duel. The first accepted
              solution wins. Practice matches don’t change your rating.
            </p>
            <div className="actions flex-wrap">
              <button
                disabled={busy}
                className="btn primary"
                onClick={() => act("createDuel")}
              >
                Create a duel
              </button>
              <Link className="link" href="/code?view=contests">
                Replay a completed round ↗
              </Link>
            </div>
            <h2>Recent matches</h2>
            {list?.map((m) => (
              <Link className="link" key={m.key} href={"/code?match=" + m.key}>
                {m.title} · {dateLabel(m.date)} ↗
              </Link>
            ))}
            {list && !list.length && <p>No matches yet.</p>}
          </>
        ) : !data ? (
          !error && <p>Checking match…</p>
        ) : data.waiting ? (
          data.host ? (
            <>
              <p>
                Send this private link to one member. The timer starts when they
                accept. Unclaimed invites expire after 24 hours.
              </p>
              <input
                readOnly
                aria-label="Duel invitation"
                value={window.location.origin + url}
                onFocus={(e) => e.target.select()}
              />
              <p>Waiting for your opponent…</p>
            </>
          ) : (
            <>
              <p>One problem. 15 minutes. First solve wins.</p>
              <button
                className="btn primary"
                disabled={busy}
                onClick={() => act("acceptDuel")}
              >
                Accept duel
              </button>
            </>
          )
        ) : (
          <>
            <h2 className="activeC">{time}</h2>
            <p>
              {data.duel
                ? data.scores[0].done.length
                  ? data.scores[0].alias + " won the duel"
                  : left
                    ? "First accepted solution wins."
                    : "Draw · No solves"
                : "Personal practice · Official standings stay unchanged."}
            </p>
            {data.scores.map((s, i) => (
              <div key={i}>
                <b>
                  {s.alias} {s.mine && "· You"}
                </b>{" "}
                · {s.done.length} solved · {Math.round(s.time / 1000)}s
              </div>
            ))}
            {data.tasks.map((t) => (
              <Link key={t.n} className="link" href={url + "&problem=" + t.n}>
                {data.scores.find((s) => s.mine)?.done.includes(t.n)
                  ? "✓ "
                  : ""}
                {t.title} <ArrowUpRight size={16} />
              </Link>
            ))}
          </>
        )}
      </section>
    </main>
  );
}
