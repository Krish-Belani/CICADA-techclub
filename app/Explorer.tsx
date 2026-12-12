"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Terminal, Radio } from "lucide-react";
import { type Item, dateLabel } from "../lib/club";
import "./explorer.css";
const questions = [
  {
    title: "What would you like to make?",
    choices: [
      "A prediction tool",
      "A campus app",
      "A visual report",
      "A faster algorithm",
      "A weekend prototype",
    ],
  },
  {
    title: "What do you enjoy most?",
    choices: [
      "Training models",
      "Shipping features",
      "Finding patterns",
      "Solving puzzles",
      "Pitching with a team",
    ],
  },
  {
    title: "Pick a workshop",
    choices: [
      "Neural networks",
      "Web development",
      "Data storytelling",
      "Contest strategies",
      "Design sprints",
    ],
  },
];
const routes = {
  events: "/#events",
  join: "/dashboard",
  projects: "/campus?tab=projects",
  about: "/#about",
  code: "/code",
  campus: "/campus",
};
function Glow() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = matchMedia(
      "(pointer:fine) and (min-width:961px) and (prefers-reduced-motion:no-preference)",
    );
    const dots = Array.from(layer.current!.children) as HTMLElement[];
    let prev: HTMLElement | null = null;
    function clear() {
      if (prev) {
        prev.style.removeProperty("transform");
        prev = null;
      }
      for (const d of dots) d.style.opacity = "0";
    }
    function move(e: PointerEvent) {
      if (!media.matches || e.pointerType !== "mouse") return;
      const target = (e.target as Element).closest<HTMLElement>(
        ".slideMode details,.hero .primary,#explore .primary",
      );
      if (target !== prev) clear();
      prev = target;
      if (target) {
        const r = target.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        target.style.transform =
          target.tagName === "DETAILS"
            ? "perspective(900px) rotateX(" +
              -5 * y +
              "deg) rotateY(" +
              6 * x +
              "deg) scale(.985)"
            : "translate(" + x * 13 + "px," + y * 10 + "px)";
      }
      dots.forEach((d) => {
        d.style.transform =
          "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
        d.style.opacity = "1";
      });
    }
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", clear);
    media.addEventListener("change", clear);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", clear);
      media.removeEventListener("change", clear);
      clear();
    };
  }, []);
  return (
    <div className="glowLayer" aria-hidden ref={layer}>
      <i />
      <i />
      <i />
    </div>
  );
}
export function Explorer({
  divisions,
  items,
  open,
}: {
  divisions: Item[];
  items: Item[];
  open: (page: string, item?: Item) => void;
}) {
  const router = useRouter(),
    [active, select] = useState(0),
    [quiz, answer] = useState<number[] | null>(null),
    [command, write] = useState(""),
    [error, show] = useState(""),
    [now, tick] = useState(0);
  useEffect(() => {
    const update = () => tick(Date.now());
    const id = setInterval(update, 60000);
    queueMicrotask(update);
    return () => clearInterval(id);
  }, []);
  const updates = items
    .filter((i) => ["Result", "Announcement", "Social"].includes(i.kind))
    .slice(0, 3);
  const upcoming = items
    .filter(
      (i) =>
        ["Event", "Contest", "Hackathon"].includes(i.kind) &&
        Date.parse(i.date || "") > now,
    )
    .sort((a, b) => Date.parse(a.date!) - Date.parse(b.date!))
    .slice(0, 3);
  const current = divisions[active] || divisions[0],
    q = quiz && questions[quiz.length];
  function choose(i: number) {
    const next = [...(quiz || []), i];
    answer(next);
    if (next.length === questions.length)
      select(
        next.find((n) => next.filter((v) => v === n).length > 1) ?? next[0],
      );
  }
  function run(value: string) {
    const cmd = value.trim().toLowerCase();
    if (!Object.hasOwn(routes, cmd)) {
      show("Try " + Object.keys(routes).join(", "));
      return;
    }
    show("");
    write("");
    router.push(routes[cmd as keyof typeof routes]);
  }
  return (
    <section id="explore" className="frame blockwrap">
      <Glow />
      <div className="kicker">
        <span />
        Division finder
      </div>
      <h2>
        Find your orbit<em>.</em>
      </h2>
      <div className="constellation">
        <div className="orbitMap">
          <svg viewBox="0 0 100 100" aria-hidden>
            {[17, 30, 40, 48].map((r) => (
              <circle key={r} cx="50" cy="50" r={r} />
            ))}
            {divisions.map((d, i) => {
              const a = (i * 2 * Math.PI) / divisions.length;
              return (
                <line
                  key={d.key}
                  x1="50"
                  y1="50"
                  x2={50 + Math.sin(a) * 40}
                  y2={50 - Math.cos(a) * 40}
                  className={d === current ? "lit" : ""}
                />
              );
            })}
          </svg>
          <Image alt="CICADA" width={66} height={66} src="/mark.svg" />
          {divisions.map((d, i) => {
            const a = (i * 2 * Math.PI) / divisions.length;
            return (
              <button
                aria-pressed={d === current}
                aria-label={d.title}
                title={d.title}
                key={d.key}
                onClick={() => {
                  select(i);
                  answer(null);
                }}
                style={{
                  left: 50 + 40 * Math.sin(a) + "%",
                  top: 50 - 40 * Math.cos(a) + "%",
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </button>
            );
          })}
        </div>
        <div className="orbitDetail" aria-live="polite">
          {q ? (
            <>
              <small>Question {(quiz?.length || 0) + 1} / 3</small>
              <h3>{q.title}</h3>
              <div className="orbitChoices">
                {q.choices.map((v, i) => (
                  <button key={v} onClick={() => choose(i)}>
                    {v}
                  </button>
                ))}
              </div>
              <button className="link" onClick={() => answer(null)}>
                Cancel quiz
              </button>
            </>
          ) : (
            <>
              <small>
                {quiz ? "Your suggested division" : "Select a numbered star"} ·{" "}
                {String(divisions.indexOf(current) + 1).padStart(2, "0")}
              </small>
              <h3>{current.title}</h3>
              <p>{current.text}</p>
              <div className="actions flex-wrap">
                <button
                  className="btn primary"
                  onClick={() => open("Community", current)}
                >
                  Meet the team <ArrowRight size={17} />
                </button>
                <button className="link" onClick={() => answer([])}>
                  {quiz ? "Retake quiz" : "Take the quiz"}
                </button>
              </div>
              {divisions.length > 6 && (
                <select
                  aria-label="Browse divisions"
                  value={active}
                  onChange={(e) => {
                    select(Number(e.target.value));
                    answer(null);
                  }}
                >
                  {divisions.map((d, i) => (
                    <option key={d.key} value={i}>
                      {d.title}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}
        </div>
      </div>
      <div className="exploreFoot">
        <div>
          <small>
            <Radio size={16} /> Club activity
          </small>
          {[...upcoming, ...updates].map((i) => (
            <button
              className="newsSignal"
              key={i.key}
              onClick={() =>
                open(i.kind === "Contest" ? "CICADA Code" : "Details", i)
              }
            >
              <span>
                {i.kind} · {dateLabel(i.date || i.created)}
              </span>
              {i.title} ↗
            </button>
          ))}
          {!updates.length && !upcoming.length && (
            <p>No new announcements or upcoming events.</p>
          )}
          <Link href="/campus" className="link">
            Explore Campus <ArrowRight size={16} />
          </Link>
        </div>
        <div>
          <small>
            <Terminal size={16} /> CICADA terminal
          </small>
          <p>Type a command or choose a shortcut.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(command);
            }}
          >
            <em>~ $</em>
            <input
              value={command}
              aria-label="Club command"
              placeholder="events"
              autoComplete="off"
              onChange={(e) => write(e.target.value)}
            />
            <button aria-label="Run command">
              <ArrowRight size={20} />
            </button>
          </form>
          <div className="orbitChoices">
            {Object.keys(routes).map((cmd) => (
              <button key={cmd} onClick={() => run(cmd)}>
                {cmd}
              </button>
            ))}
          </div>
          <span role="status">{error}</span>
        </div>
      </div>
    </section>
  );
}
