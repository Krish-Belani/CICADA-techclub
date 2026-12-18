"use client";
import { useRef, useEffect, useState } from "react";
import { Flag, Volume2, VolumeX } from "lucide-react";
import { summary } from "./physics";
import { tone } from "./engine";
import { Learn, Lab, useLab } from "./Learn";
export const states = ["Waiting", "Counting", "Holding", "Go", "Result"];
export function useRace() {
  const [r, set] = useState({
    state: 0,
    lit: 0,
    fixed: false,
    poll: false,
    hz: 60,
    samples: [] as number[],
    early: false,
    jitter: 0,
    sound: false,
  });
  const live = useRef({
    state: 0,
    raf: 0,
    start: 0,
    go: 0,
    lit: 0,
    hold: 0,
    audio: undefined as AudioContext | undefined,
  });
  function patch(p: Partial<typeof r>) {
    set((v) => ({ ...v, ...p }));
  }
  useEffect(() => {
    const g = live.current;
    function cancel() {
      if (g.state > 0 && g.state < 4) {
        cancelAnimationFrame(g.raf);
        g.state = 0;
        set((prev) => ({ ...prev, state: 0, lit: 0 }));
      }
    }
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      cancelAnimationFrame(g.raf);
      void g.audio?.close();
    };
  }, []);
  function sound() {
    const g = live.current;
    if (!g.audio) g.audio = new AudioContext();
    void g.audio.resume();
    patch({ sound: !r.sound });
  }
  function press() {
    const g = live.current,
      t = performance.now();
    if (g.state === 5) return;
    if (g.state === 4 || g.state === 0) {
      g.state = 1;
      g.start = t;
      g.lit = 0;
      g.hold = r.fixed ? 1200 : 600 + Math.random() * 2300;
      patch({ state: 1, lit: 0, early: false });
      function frame() {
        const now = performance.now(),
          elapsed = now - g.start;
        const lit = Math.min(5, Math.floor(elapsed / 640));
        if (g.lit !== lit) {
          g.lit = lit;
          g.state = lit === 5 ? 2 : 1;
          patch({ lit, state: g.state });
          if (r.sound) tone(g.audio, 520);
        }
        if (elapsed >= 3200 + g.hold) {
          g.go = performance.now();
          g.state = 3;
          patch({ state: 3, lit: 0 });
          if (r.sound) tone(g.audio, 1020);
        } else g.raf = requestAnimationFrame(frame);
      }
      g.raf = requestAnimationFrame(frame);
    } else {
      const early = g.state !== 3;
      cancelAnimationFrame(g.raf);
      g.state = 5;
      const finish = () => {
        g.state = 4;
        const now = performance.now(),
          ms = Math.round(now - g.go);
        patch({
          state: 4,
          early,
          lit: 0,
          jitter: Math.round((now - t) * 10) / 10,
          samples: early ? r.samples : [...r.samples.slice(-49), ms],
        });
      };
      if (r.poll && !early) g.raf = requestAnimationFrame(finish);
      else finish();
    }
  }
  return { r, patch, press, sound };
}
export default function Lights() {
  const race = useRace(),
    { r, press, sound } = race,
    lab = useLab(),
    last = r.samples.at(-1),
    data = summary(r.samples);
  return (
    <>
      <section className="console">
        <div className="toolbar">
          <div className="modes">
            <Flag size={17} /> F1 LIGHTS OUT
          </div>
          <div className="icons">
            <button onClick={sound} aria-label="Sound" aria-pressed={r.sound}>
              {r.sound ? <Volume2 /> : <VolumeX />}
            </button>
          </div>
        </div>
        <div className="arcStage circuit">
          <div className="gantry" aria-label={r.lit + " lights on"}>
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} data-on={n <= r.lit}>
                <i />
                <i />
              </div>
            ))}
          </div>
          <div className="starting">
            <strong role="status">
              {r.state === 4
                ? r.early
                  ? "False start"
                  : last + " ms"
                : r.state === 3
                  ? "GO!"
                  : r.state
                    ? "Hold…"
                    : "Lights out"}
            </strong>
            <button
              className="fire"
              onPointerDown={(e) => {
                if (e.button === 0) press();
              }}
              onKeyDown={(e) => {
                if (["Space", "Enter"].includes(e.code)) {
                  e.preventDefault();
                  if (!e.repeat) press();
                }
              }}
              onClick={(e) => {
                if (!e.detail) press();
              }}
            >
              {r.state === 4
                ? "Try again"
                : r.state === 0
                  ? "Start run"
                  : "Launch"}
            </button>
          </div>
        </div>
        <div className="scoreArc">
          {[
            ["Attempts", r.samples.length],
            ["Best", data.min],
            ["Median", data.median],
            ["Mean", Math.round(data.mean)],
          ].map(([label, num], i) => (
            <div key={label}>
              <small>{label}</small>
              <b key={num}>{!i ? num : num ? num + " ms" : "—"}</b>
            </div>
          ))}
        </div>
      </section>
      <p className="tip">
        Start a run. When all five pairs of lights go dark, tap Launch or press
        Space. Move early and the run won’t count.
      </p>
      <Lab lab={lab} race={race} />
      <Learn lab={lab} race={race} />
    </>
  );
}
