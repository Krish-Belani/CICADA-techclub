"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Orbit } from "./Orbit";
import { ArrowRight, Terminal, Radio } from "lucide-react";
import { type Item, dateLabel } from "../lib/club";
import "./explorer.css";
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
        ".slideMode details",
      );
      if (target !== prev) clear();
      prev = target;
      if (target) {
        const r = target.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        target.style.transform =
          "perspective(900px) rotateX(" +
          -5 * y +
          "deg) rotateY(" +
          6 * x +
          "deg) scale(.985)";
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
    <section className="frame blockwrap">
      <Glow />
      <div id="explore">
        <Orbit divisions={divisions} meet={(item) => open("Community", item)} />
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
