"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDownRight,
  RotateCcw,
  Check,
  Radio,
  Settings2,
} from "lucide-react";
import { request } from "../../../lib/club";
import { admit } from "../../../lib/auth";
import { SwarmArt, Hook } from "./Intro";
import { Feed, Court, Guide, Quiz, stages } from "./Stages";
import { Experiment } from "./Experiment";
import { Race, Lead } from "./Show";
import { api, pct, type Run, type Desk, type Info, type Bundle } from "./types";
import "./swarm.css";
const labels = ["Samosa", "Bicycle", "Library", "Exam night"];
const fallback: Info = {
  labels,
  counts: labels.map((label) => ({ label, total: 0, accepted: 0 })),
  quizzes: [],
  active: "",
  history: [],
};
export default function Swarm() {
  const [info, update] = useState<Info>(),
    [desk, setDesk] = useState<Desk>(),
    [bundle, load] = useState<Bundle>(),
    [stage, select] = useState(0),
    [serial, reset] = useState(0),
    [busy, working] = useState(false),
    [message, say] = useState(""),
    [offline, warn] = useState(false);
  const signed = useRef(false),
    lock = useRef(false),
    seen = useRef(""),
    panel = useRef<HTMLHeadingElement>(null);
  const refresh = useCallback(async () => {
    const v: Info = await request({ action: "swarmInfo" });
    update(v);
    warn(false);
    if (signed.current) setDesk(await api("desk"));
    if (v.active && seen.current !== v.active) {
      load(await request({ action: "swarmBundle" }));
      seen.current = v.active;
    }
  }, []);
  const run: Run = async (work, message = "") => {
    if (lock.current) return;
    lock.current = true;
    working(true);
    say("");
    try {
      await work();
      say(message);
    } catch (e) {
      say(e instanceof Error ? e.message : "Try again.");
    } finally {
      working(false);
      lock.current = false;
    }
  };
  useEffect(() => {
    let gone = false;
    const start = async () => {
      const member = await admit().catch(() => null);
      signed.current = !!member;
      if (!gone) {
        await refresh();
        if (
          location.hash === "#lead" &&
          (member?.admin || member?.leads?.includes("ai"))
        ) {
          select(7);
          requestAnimationFrame(() =>
            panel.current?.scrollIntoView({ block: "start" }),
          );
        }
      }
    };
    start().catch(() => warn(true));
    const timer = setInterval(() => {
      if (!document.hidden && !lock.current)
        request({ action: "swarmInfo" })
          .then((v) => {
            update(v);
            warn(false);
            if (v.active !== seen.current)
              void refresh().catch(() => warn(true));
          })
          .catch(() => warn(true));
    }, 60000);
    return () => {
      gone = true;
      clearInterval(timer);
    };
  }, [refresh]);
  const data = info || fallback,
    active = data.history.find((x) => x.key === data.active);
  const props = {
    info: data,
    desk,
    bundle,
    run,
    refresh: async () => {
      seen.current = "";
      await refresh();
    },
    busy,
  };
  const choose = (i: number) => {
    select(i);
    say("");
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    });
  };
  return (
    <main className="swarmSM">
      <div className="wrapSM">
        <div className="navSM">
          <Link href="/#divisions">
            <ArrowLeft size={17} /> CICADA
          </Link>
          <div className="rowSM">
            <Link href="/chat?room=intelligence">Division chat</Link>
            <Link href="/dashboard">
              {desk ? "Dashboard" : "Student login"}
            </Link>
          </div>
        </div>
        <section className="heroSM">
          <div>
            <small>AI &amp; Data Science / IIM Sambalpur</small>
            <h1>
              Swarm
              <br />
              Mind<em>.</em>
            </h1>
            <p>
              Teach a cicada to recognise campus life. Each sketch helps build a
              model trained on student drawings.
            </p>
            <div className="rowSM">
              <a href="#lab" className="hotSM">
                Enter the lab <ArrowDownRight size={20} />
              </a>
              <a href="#molts">
                {active ? pct(active.accuracy) + " accuracy" : "Baby Swarm"} ·{" "}
                {data.history.length}{" "}
                {data.history.length === 1 ? "molt" : "molts"}
              </a>
            </div>
          </div>
          <div className="visualSM">
            <SwarmArt count={desk?.passed.length || 0} />
            <Hook />
          </div>
        </section>
        <section id="lab">
          <div className="titleSM">
            <div>
              <small>Learning path</small>
              <h2>
                Six experiments<em>.</em>
              </h2>
            </div>
            <div className="rowSM">
              <button onClick={() => choose(6)} aria-pressed={stage === 6}>
                <Radio size={16} /> Showdown Night
              </button>
              {desk?.lead && (
                <button onClick={() => choose(7)}>
                  <Settings2 size={16} /> Lead desk
                </button>
              )}
            </div>
          </div>
          <div className="tabsSM">
            {stages.map(([name], i) => (
              <button
                key={name}
                disabled={busy}
                aria-pressed={stage === i}
                onClick={() => choose(i)}
              >
                <span>
                  0{i + 1} {desk?.passed.includes(i) && <Check size={18} />}
                </span>
                {name}
              </button>
            ))}
          </div>
          <div
            className="boardSM"
            key={stage + "-" + serial + "-" + data.labels.join("|")}
          >
            <div className="titleSM">
              <div>
                <small>
                  {stage < 6 ? "Stage 0" + (stage + 1) : "Workshop"}
                </small>
                <h2 ref={panel} tabIndex={-1}>
                  {stages[stage]?.[0] ||
                    (stage === 6 ? "Live race" : "Lead desk")}
                </h2>
                <p>{stages[stage]?.[1]}</p>
              </div>
              <div className="rowSM">
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      seen.current = "";
                      await refresh();
                    }, "Up to date.")
                  }
                >
                  Refresh
                </button>
                {stage < 6 && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      reset(serial + 1);
                      say("");
                    }}
                  >
                    <RotateCcw size={15} /> Reset
                  </button>
                )}
              </div>
            </div>
            {offline && (
              <p role="alert">
                Shared data is unavailable. Local practice still works.
              </p>
            )}
            {stage < 6 && <Guide stage={stage} />}
            {stage === 0 ? (
              <Feed {...props} />
            ) : stage === 1 ? (
              <Court {...props} />
            ) : stage === 6 ? (
              <Race {...props} />
            ) : stage === 7 ? (
              desk?.lead && <Lead {...props} />
            ) : (
              <Experiment props={props} stage={stage} />
            )}
            {stage < 6 && (
              <>
                <Quiz stage={stage} props={props} />
                <button className="hotSM" onClick={() => choose(stage + 1)}>
                  Next · {stages[stage + 1]?.[0] || "Showdown Night"} →
                </button>
              </>
            )}
          </div>
        </section>
        <section id="molts" className="splitSM">
          <div>
            <small>Model timeline</small>
            <h2>{active ? "Published molts" : "Baby Swarm"}</h2>
            {!active && (
              <p>
                Still collecting sketches. The first molt needs 50 distinct
                approved examples per category and a separate test set. No
                accuracy score yet.
              </p>
            )}
            {data.history.map((m, j) => (
              <article key={m.key}>
                <small>
                  Molt {data.history.length - j} ·{" "}
                  {new Date(m.date).toLocaleDateString("en-IN")}{" "}
                  {m.key === data.active && "· Active"}
                </small>
                <h3>{pct(m.accuracy)} accuracy</h3>
                <p>
                  {m.size} training drawings · {m.tested} locked tests
                </p>
                {Object.entries(m.errors).map(([k, n]) => (
                  <p key={k}>
                    {k} · {n}
                  </p>
                ))}
                {desk?.lead && m.key !== data.active && (
                  <button
                    onClick={() =>
                      run(async () => {
                        await api("rollback", { key: m.key });
                        await refresh();
                      }, "Version restored.")
                    }
                  >
                    Restore this molt
                  </button>
                )}
              </article>
            ))}
          </div>
          <div>
            <small>Contribution board</small>
            <h2>{desk ? desk.passed.length + " / 6 badges" : "Your cicada"}</h2>
            <p>
              {desk
                ? desk.alias + " · " + 15 * desk.passed.length + " XP"
                : "Sign in to earn a badge and 15 XP for each perfect stage quiz."}
            </p>
            {desk?.passed.map((i) => (
              <span className="badgeSM" key={i}>
                ✓ {stages[i][0]}
              </span>
            ))}
            <h3>Accepted drawings</h3>
            {!desk?.ranking.length && (
              <p>
                {desk
                  ? "No accepted drawings yet."
                  : "Member rankings are visible after login."}
              </p>
            )}
            {desk?.ranking.map((v, i) => (
              <div key={i} className="scoreSM">
                {v.alias}
                <b>{v.n}</b>
              </div>
            ))}
          </div>
        </section>
        {(busy || message) && (
          <div className="toastSM" role="status">
            {busy ? "Working…" : message}
            {!busy && (
              <button onClick={() => say("")} aria-label="Dismiss">
                ×
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
