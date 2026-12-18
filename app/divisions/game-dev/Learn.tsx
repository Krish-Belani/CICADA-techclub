import { useState, useRef, useEffect, memo } from "react";
import { ChevronDown, ArrowUpRight, X, Search, Check } from "lucide-react";
import Link from "next/link";
import {
  duelGuide,
  raceGuide,
  starter,
  terms,
} from "../../../content/gamedev-explainers";
import { attack, phase, summary, validateTime, delays, flags } from "./physics";
import type { Match } from "./engine";
import type { useRace } from "./Lights";
export function useLab() {
  const [id, select] = useState(-1),
    origin = useRef<HTMLButtonElement | null>(null);
  function show(n: number, button: HTMLButtonElement) {
    origin.current = button;
    select(n);
    requestAnimationFrame(() => {
      const panel = document.getElementById("live-panel");
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView({ block: "end" });
    });
  }
  function back() {
    select(-1);
    origin.current?.focus();
  }
  return { id, show, back };
}
type Duel = {
  m: Match;
  s: ReturnType<Match["snapshot"]>;
  net: string;
  sound: () => void;
};
type Race = ReturnType<typeof useRace>;
type Props = { lab: ReturnType<typeof useLab>; duel?: Duel; race?: Race };
function Slider({
  label,
  value,
  max,
  min = 0,
  on,
}: {
  label: string;
  value: number;
  max: number;
  min?: number;
  on: (v: number) => void;
}) {
  return (
    <label>
      {label} <b>{value}</b>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        onChange={(e) => on(+e.target.value)}
      />
    </label>
  );
}
function Switch({ name, v, on }: { name: string; v: boolean; on: () => void }) {
  return (
    <button aria-pressed={v} onClick={on}>
      <i className="knob" />
      {name}
    </button>
  );
}
function Elo() {
  const [a, A] = useState(1200),
    [b, B] = useState(1400),
    p = 1 / (1 + 10 ** ((b - a) / 400));
  return (
    <>
      <Slider label="Ember" min={500} max={2400} value={a} on={A} />
      <Slider label="Ion" min={500} max={2400} value={b} on={B} />
      <p>
        Ember has a {Math.round(100 * p)}% chance. Win +
        {Math.round(32 * (1 - p))} / loss −{Math.round(p * 32)} at K = 32.
      </p>
    </>
  );
}
function DuelTools({ duel, id }: { duel: Duel; id: number }) {
  const { s, m, sound, net } = duel,
    { o, w, wins, mode, status } = s,
    p = w.p[0],
    swing = attack(p.weapon, p.move || 1),
    total = wins.reduce((a, b) => a + b, 0);
  const [guess, set] = useState("");
  const online = mode === "Online";
  const reach = (
    <Slider
      label="Reach %"
      min={60}
      max={160}
      value={o.reach}
      on={(reach) => m.configure({ reach })}
    />
  );
  const play = (
    <>
      <button onClick={() => (status === "playing" ? m.pause() : m.begin())}>
        {status === "playing"
          ? "Pause"
          : status === "paused"
            ? "Resume"
            : "Start duel"}
      </button>
      <button
        disabled={status === "finished"}
        onClick={() => {
          if (m.status === "ready") m.begin();
          m.pause();
          m.advance();
          m.changed();
        }}
      >
        Step 1 frame
      </button>
    </>
  );
  if (online && id < 9)
    return (
      <p>
        Shared rooms use standard rules. Choose Vs bot or Local 2P to
        experiment.
      </p>
    );
  return (
    <>
      {id <= 3 && play}
      {id === 0 && (
        <b>
          Frame {w.frame} · Input → simulation → draw · {phase(p)}
        </b>
      )}
      {id === 1 && (
        <>
          <Slider
            label="Draw limit (fps)"
            min={10}
            max={60}
            value={o.speed}
            on={(speed) => m.configure({ speed })}
          />
          <b>
            {s.rate} steps/s · {s.fps} draws/s
          </b>
        </>
      )}
      {id === 2 && (
        <>
          <Switch
            name="Wireframes"
            v={o.boxes}
            on={() => m.configure({ boxes: !o.boxes })}
          />
          {reach}
          <span>🔴 Strike · 🟢 Body · 🔵 Push</span>
        </>
      )}
      {id === 3 && (
        <>
          <div>
            <b>
              {phase(p)} · {p.age} frames
            </b>
            <div className="barArc">
              {[swing.wind, swing.live, swing.end].map((n, i) => (
                <span key={i} style={{ flex: n }}>
                  {["Start", "Hit", "Rest"][i]} {n}
                </span>
              ))}
              <i
                style={{
                  left:
                    (100 * p.age) / (swing.wind + swing.live + swing.end) + "%",
                }}
              />
            </div>
          </div>
          <span>Who acts first after blocking a katana jab?</span>
          {["Attacker", "Defender"].map((v) => (
            <button key={v} onClick={() => set(v)}>
              {v}
            </button>
          ))}
          <b role="status">
            {guess &&
              (guess === "Defender"
                ? "Correct · recovery outlasts block stun."
                : "Try again · count recovery too.")}
          </b>
        </>
      )}
      {id === 4 && (
        <b>
          {wins[0]} wins · {wins[1]} losses · {wins[2]} draws vs bot ·{" "}
          {total
            ? Math.round((wins[0] / total) * 100) + "% wins"
            : "Finish a bot round to measure"}
        </b>
      )}
      {id === 5 &&
        (["stop", "shake", "sparks", "sound"] as const).map((k, i) => (
          <Switch
            key={k}
            name={["Hit-stop", "Shake", "Sparks", "Sound"][i]}
            v={o[k]}
            on={() => (k === "sound" ? sound() : m.configure({ [k]: !o[k] }))}
          />
        ))}
      {id === 6 && (
        <>
          <Slider
            label="Buffer frames"
            value={o.buffer}
            max={15}
            on={(buffer) => m.configure({ buffer })}
          />
          Queued ·{" "}
          {p.queued & 16
            ? "Heavy"
            : p.queued & 8
              ? "Light"
              : p.queued
                ? "Jump"
                : "None"}
        </>
      )}
      {id === 7 && (
        <b>
          {mode !== "Bot"
            ? "Choose Vs bot"
            : (Object.entries(flags)
                .filter(([, v]) => v & w.decision)
                .map(([n]) => n)
                .join(" + ") || "Idle") +
              " · every " +
              delays[o.bot] +
              " frames · next check in " +
              w.wait}
        </b>
      )}
      {id === 8 && (
        <>
          <Slider
            label="Simulated latency (ms)"
            max={200}
            value={o.lag}
            on={(lag) => m.configure({ lag })}
          />
          <Switch
            name="Rollback"
            v={o.rollback}
            on={() => m.configure({ rollback: !o.rollback })}
          />
          <span>
            {o.rollback ? "Predict idle and replay" : "Delay opponent input"} ·{" "}
            {Math.round(o.lag * 0.06)} frames
          </span>
        </>
      )}
      {id === 9 && (
        <>
          <b>{net}</b>
          <p>
            Browser → router → peer · Join an online room for live traffic.
            Relay unavailable.
          </p>
        </>
      )}
      {id === 10 && <Elo />}
      {id === 11 && (
        <table>
          <caption>Illustrative wins / games</caption>
          <thead>
            <tr>
              {["Batch", "A", "B", "C", "D"].map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["A", "—", "8/10", "3/6", "2/4"],
              ["B", "2/10", "—", "1/3", "4/5"],
              ["C", "3/6", "2/3", "—", "3/3"],
              ["D", "2/4", "1/5", "0/3", "—"],
            ].map((row) => (
              <tr key={row[0]}>
                {row.map((n, j) => (
                  <td key={j}>{n}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
function RaceTools({ race, id }: { race: Race; id: number }) {
  const { r, patch } = race,
    last = r.samples.at(-1) || 0,
    d = summary(r.samples);
  const [result, set] = useState("");
  const [drift, measure] = useState(0);
  useEffect(() => {
    if (id !== 3) return;
    let start = performance.now();
    const h = setInterval(() => {
      const now = performance.now();
      measure(Math.round((now - start - 250) * 10) / 10);
      start = now;
    }, 250);
    return () => clearInterval(h);
  }, [id]);
  async function check() {
    set("Checking…");
    try {
      const res = await fetch("/api/game/validate?ms=20");
      set("Server · " + (await res.json()).result);
    } catch {
      set("Offline demo · " + validateTime(20));
    }
  }
  return (
    <>
      {id === 0 && (
        <>
          <div className="timeline">
            {["Eye", "Brain", "Muscle", "Device", "Screen"].map((v, i) => (
              <span key={v} style={{ animationDelay: (i * last) / 5 + "ms" }}>
                {v}
              </span>
            ))}
          </div>
          <b>{last ? last + " ms total" : "Finish a run first"}</b>
        </>
      )}
      {id === 1 && (
        <div className="timeline">
          {["Waiting", "Counting", "Holding", "Go", "Result"].map((v, i) => (
            <span key={v} data-lit={r.state === i}>
              {v}
            </span>
          ))}
        </div>
      )}
      {id === 2 && (
        <>
          <Switch
            name="Fixed delay"
            v={r.fixed}
            on={() => patch({ fixed: !r.fixed })}
          />
          Next run · {r.fixed ? "1,200 ms" : "Random"}
        </>
      )}
      {id === 3 && (
        <>
          <Switch
            name="Poll next frame"
            v={r.poll}
            on={() => patch({ poll: !r.poll })}
          />
          Last input delay {r.jitter} ms · timer drift {drift} ms
        </>
      )}
      {id === 4 && (
        <>
          <label>
            Simulated refresh · {r.hz} Hz
            <input
              type="range"
              min="0"
              max="2"
              value={[30, 60, 144].indexOf(r.hz)}
              onChange={(e) => patch({ hz: [30, 60, 144][+e.target.value] })}
            />
          </label>
          {last
            ? last +
              " ms → " +
              ((Math.ceil((last * r.hz) / 1000) * 1000) / r.hz).toFixed(1) +
              " ms"
            : "Try a run to compare."}
        </>
      )}
      {id === 5 && (
        <>
          <div className="histArc">
            {Array.from({ length: 9 }, (_, i) => {
              const n = r.samples.filter(
                (v) => Math.min(8, Math.floor(v / 75)) === i,
              ).length;
              return (
                <span key={i}>
                  {n}
                  <i
                    style={{ height: (60 * n) / (r.samples.length || 1) + 1 }}
                  />
                  {i * 75}
                  {i === 8 ? "+" : ""}
                </span>
              );
            })}
          </div>
          <b>
            75 ms bins · Min {d.min} / Median {d.median} / Mean{" "}
            {Math.round(d.mean)}
          </b>
        </>
      )}
      {id === 6 && (
        <>
          <button onClick={check}>Try to cheat · 20 ms</button>
          <output>{result}</output>
        </>
      )}
      {id === 7 && (
        <b>
          {r.state === 4
            ? r.early
              ? "False start · discarded"
              : "Counted · " + last + " ms"
            : r.state === 3
              ? "Launch now!"
              : "Press before lights out to test the penalty."}
        </b>
      )}
    </>
  );
}
export function Lab({ lab, duel, race }: Props) {
  if (lab.id < 0) return null;
  return (
    <section
      className="lab"
      key={lab.id}
      id="live-panel"
      tabIndex={-1}
      aria-label="Dev mode"
    >
      <div className="arcControls">
        <h3>DEV MODE · {(duel ? duelGuide : raceGuide).cards[lab.id][0]}</h3>
        <button
          onClick={() => {
            if (duel) duel.m.configure({ boxes: false });
            lab.back();
          }}
        >
          Back to lesson <X />
        </button>
      </div>
      <div className="arcControls">
        {duel ? (
          <DuelTools duel={duel} id={lab.id} />
        ) : (
          race && <RaceTools race={race} id={lab.id} />
        )}
      </div>
    </section>
  );
}
function Glossary() {
  const dialog = useRef<HTMLDialogElement>(null),
    [q, set] = useState("");
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>
        <Search />
        Glossary
      </button>
      <dialog ref={dialog} aria-label="Glossary">
        <button onClick={() => dialog.current?.close()}>
          Close <X />
        </button>
        <h3>Glossary</h3>
        <input
          aria-label="Search glossary"
          value={q}
          placeholder="Find a term"
          onChange={(e) => set(e.target.value)}
        />
        {Object.entries(terms)
          .sort()
          .filter((row) =>
            row.join(" ").toLowerCase().includes(q.toLowerCase()),
          )
          .map(([term, line]) => (
            <p key={term}>
              <strong>{term}</strong>
              <br />
              {line}
            </p>
          ))}
      </dialog>
    </>
  );
}
const Essentials = memo(function Essentials({ isRace }: { isRace: boolean }) {
  const [answers, set] = useState<number[]>([]),
    [copied, copy] = useState(false);
  const guide = isRace ? raceGuide : duelGuide;
  return (
    <>
      <h3>Quick check</h3>
      <div className="lessons">
        {guide.quiz.map(([q, options, correct, why], i) => (
          <article key={q}>
            <strong>{q}</strong>
            <div className="arcControls">
              {options.map((v, j) => (
                <button
                  key={v}
                  aria-pressed={answers[i] === j}
                  onClick={() =>
                    set((old) => {
                      const a = [...old];
                      a[i] = j;
                      return a;
                    })
                  }
                >
                  {v}
                </button>
              ))}
            </div>
            <p role="status">
              {answers[i] !== undefined &&
                (answers[i] === correct
                  ? "Correct. " + why
                  : "Try again. " + why)}
            </p>
          </article>
        ))}
      </div>
      <h3>Career connections</h3>
      <div className="lessons">
        {guide.careers.map(([name, href]) => (
          <a href={href} target="_blank" rel="noreferrer" key={name}>
            {name} ↗
          </a>
        ))}
      </div>
      <h3>Build it yourself</h3>
      <p>Run this five-line start sequence in a JavaScript console.</p>
      <pre>{starter}</pre>
      <div className="arcControls">
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(starter);
            copy(true);
          }}
        >
          {copied ? (
            <>
              <Check />
              Copied
            </>
          ) : (
            "Copy starter"
          )}
        </button>
        <Link href="/divisions/coding">Explore the coding division ↗</Link>
      </div>
    </>
  );
});
export function Learn({ duel, race, lab }: Props) {
  const [open, toggle] = useState(false);
  const guide = duel ? duelGuide : raceGuide;
  function show(id: number, el: HTMLButtonElement) {
    if (duel) {
      if (duel.s.mode !== "Online") duel.m.configure({ boxes: id === 2 });
      if (id === 0 && duel.s.mode !== "Online") duel.m.pause();
    }
    lab.show(id, el);
  }
  return (
    <details className="lesson" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>
        <span>
          <small>UNDER THE HOOD · {guide.cards.length} LESSONS</small>How this
          works
        </span>
        <ChevronDown />
      </summary>
      {open && (
        <>
          <div className="lessons">
            {guide.cards.map(([title, answer, analogy, deep, file], i) => (
              <article key={title}>
                <small>{String(i + 1).padStart(2, "0")}</small>
                <h3>{title}</h3>
                <p>
                  {answer} {analogy}
                </p>
                <details>
                  <summary>Go deeper</summary>
                  <p>{deep}</p>
                  <a
                    href={
                      "https://github.com/Krish-Belani/CICADA-techclub/blob/main/app/divisions/game-dev/" +
                      file
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read the code ↗
                  </a>
                </details>
                <div className="arcControls">
                  <button onClick={(e) => show(i, e.currentTarget)}>
                    Show me in the game <ArrowUpRight />
                  </button>
                  <Glossary />
                </div>
              </article>
            ))}
          </div>
          <h3>Try it yourself</h3>
          <p>{guide.experiment}</p>
          <div className="arcControls">
            {duel ? (
              <DuelTools id={2} duel={duel} />
            ) : (
              race && <RaceTools id={2} race={race} />
            )}
            <button onClick={(e) => show(2, e.currentTarget)}>
              Observe in game ↑
            </button>
            <button
              onClick={() =>
                duel
                  ? duel.m.configure({ reach: 100, boxes: false })
                  : race?.patch({ fixed: false })
              }
            >
              Reset experiment
            </button>
          </div>
          <Essentials isRace={!!race} />
        </>
      )}
    </details>
  );
}
