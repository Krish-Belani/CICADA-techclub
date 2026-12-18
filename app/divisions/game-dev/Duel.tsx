"use client";
import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  Maximize,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Users,
  Bot,
  Globe2,
} from "lucide-react";
import { Match, type Mode } from "./engine";
import { weapons, maxHp, roundSeconds, dashCooldown } from "./physics";
import { connect, generate } from "./room";
import { Learn, Lab, useLab } from "./Learn";
const controls = [
  ["KeyW", "ArrowUp", 128, "Forward"],
  ["KeyS", "ArrowDown", 256, "Back"],
  ["KeyA", "ArrowLeft", 1, "Left"],
  ["KeyD", "ArrowRight", 2, "Right"],
  ["Space", "Enter", 4, "Jump"],
  ["ShiftLeft", "ShiftRight", 64, "Dash"],
  ["KeyF", "KeyJ", 8, "Light"],
  ["KeyG", "KeyK", 16, "Heavy"],
  ["KeyH", "KeyL", 32, "Guard"],
] as const;
const names = ["Ember", "Ion"];
const keyName = (k: string) =>
  k
    .replace("Key", "")
    .replace(/Shift.*/, "Shift")
    .replace("ArrowLeft", "←")
    .replace("ArrowRight", "→")
    .replace("ArrowUp", "↑")
    .replace("ArrowDown", "↓");
export default function Duel() {
  const [m] = useState(() => new Match()),
    [s, draw] = useState(() => m.snapshot()),
    [info, setInfo] = useState(""),
    [room, setRoom] = useState(""),
    [code, setCode] = useState(""),
    [pending, wait] = useState(false),
    [net, stats] = useState("Offline"),
    [copied, copy] = useState(false);
  const [loaded, load] = useState("Loading arena"),
    canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const lab = useLab();
  const { w, status, mode, seat, connected, o } = s,
    online = mode === "Online",
    local = mode === "Local",
    playing = status === "playing",
    locked = playing || status === "paused";
  const [a, b] = w.p;
  useEffect(() => {
    let alive = true;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    function reduce() {
      m.assign({ reduce: mq.matches });
      m.configure({ shake: !m.reduce, sparks: !m.reduce });
    }
    m.assign({ changed: () => draw(m.snapshot()) });
    mq.addEventListener("change", reduce);
    queueMicrotask(() => {
      if (alive) reduce();
    });
    import("./render")
      .then(({ renderer }) => {
        if (!alive) return;
        m.assign({ view: renderer(canvas.current!) });
        load("");
      })
      .catch(() => {
        if (alive) load("Enable WebGL 2 and reload for 3D play");
      });
    const stop = m.run();
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.code === "Escape" && !e.repeat && e.type === "keydown") {
        if (m.status === "playing") m.pause();
        else if (m.status === "paused") m.begin();
        return;
      }
      if (m.status !== "playing" && m.status !== "paused") return;
      if (
        e.target instanceof HTMLButtonElement &&
        ["Enter", "Space"].includes(e.code) &&
        !e.target.closest(".pad")
      )
        return;
      const c = controls.find(
        (c) => c[0] === e.code || (m.mode === "Local" && c[1] === e.code),
      );
      if (!c) return;
      e.preventDefault();
      if (!e.repeat)
        m.press(c[0] === e.code ? 0 : 1, c[2], e.type === "keydown");
    }
    const blur = () => {
      m.clear();
      m.pause();
    };
    const observer = new IntersectionObserver((entries) => {
      m.assign({ visible: entries[0].isIntersecting });
      if (!entries[0].isIntersecting && m.mode !== "Online") blur();
    });
    observer.observe(canvas.current!);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    return () => {
      alive = false;
      observer.disconnect();
      stop();
      mq.removeEventListener("change", reduce);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
      m.link?.close();
      m.view?.dispose();
      void m.audio?.close();
    };
  }, [m]);
  function reset(mode: Mode) {
    m.reset(mode);
    setRoom("");
    wait(false);
    setInfo("");
    stats("Offline");
    copy(false);
  }
  function lobby(host: boolean) {
    const key = host ? generate() : code.toUpperCase().replace(/[\s-]/g, "");
    setInfo(host ? "Creating room…" : "Joining room…");
    wait(true);
    m.assign({ seat: host ? 0 : 1 });
    m.assign({
      link: connect(key, host, {
        waiting() {
          setRoom(key);
          setInfo("Waiting for player two · expires in 5 minutes");
        },
        open() {
          m.assign({ connected: true });
          m.sync();
          m.changed();
          wait(false);
          setRoom("");
          setInfo(
            host
              ? "Player connected · you host"
              : "Connected · you control Ion",
          );
          stats("Connecting…");
        },
        fail(e) {
          reset("Online");
          setInfo(e);
        },
        update: (s) => m.receive(s),
        input: (n, w) => m.receiveKeys(n, w),
        stats,
      }),
    });
  }
  function begin() {
    m.begin();
    canvas.current?.focus({ preventScroll: true });
  }
  function sound() {
    if (!m.o.sound) m.sound();
    m.configure({ sound: !m.o.sound });
  }
  const result = a.hp === b.hp ? "Draw" : names[a.hp > b.hp ? 0 : 1] + " wins";
  return (
    <>
      <section className="console" ref={stage}>
        <div className="toolbar">
          <div className="modes">
            {(["Bot", "Local", "Online"] as const).map((name, i) => {
              const Icon = [Bot, Users, Globe2][i];
              return (
                <button
                  key={name}
                  disabled={locked && mode !== name}
                  aria-pressed={mode === name}
                  onClick={() => mode !== name && reset(name)}
                >
                  <Icon />
                  {["Vs bot", "Local 2P", "Online"][i]}
                </button>
              );
            })}
          </div>
          {mode === "Bot" && (
            <select
              aria-label="Bot difficulty"
              value={o.bot}
              onChange={(e) => m.configure({ bot: +e.target.value })}
            >
              <option value={0}>Easy</option>
              <option value={1}>Medium</option>
              <option value={2}>Aggro</option>
            </select>
          )}
          <div className="icons">
            {locked && !seat && (
              <button
                aria-label={playing ? "Pause" : "Resume"}
                onClick={() => (playing ? m.pause() : begin())}
              >
                {playing ? <Pause /> : <Play />}
              </button>
            )}
            <button onClick={sound} aria-label="Sound" aria-pressed={o.sound}>
              {o.sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              aria-label="Fullscreen"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : stage.current?.requestFullscreen?.()
              }
            >
              <Maximize />
            </button>
          </div>
        </div>
        {online && (
          <div className="lobby">
            {!pending && !connected ? (
              <>
                <button className="fire" onClick={() => lobby(true)}>
                  Create room
                </button>
                <span>or</span>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    lobby(false);
                  }}
                >
                  <input
                    value={code}
                    aria-label="Room code"
                    placeholder="Room code"
                    autoComplete="off"
                    maxLength={12}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                  />
                  <button disabled={!code.trim()}>Join room</button>
                </form>
              </>
            ) : (
              <>
                {room && (
                  <button
                    className="roomCode"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(room);
                        copy(true);
                      } catch {
                        setInfo("Select and copy the code manually.");
                      }
                    }}
                  >
                    {room}
                    {copied ? <Check /> : <Copy />}
                  </button>
                )}
                <button onClick={() => reset("Online")}>
                  {connected ? "Leave room" : "Cancel"}
                </button>
              </>
            )}
            <span role="status">{info}</span>
            {connected ? (
              <span>{net}</span>
            ) : (
              <small>
                Both players need a{" "}
                <a href="/" target="_blank" rel="noreferrer">
                  club sign-in
                </a>
                . Share only with friends. A direct connection can reveal
                network addresses to your opponent.
              </small>
            )}
          </div>
        )}
        <div className="arcStage arena">
          <canvas
            ref={canvas}
            width={1200}
            height={520}
            tabIndex={0}
            aria-label="Batch Rumble 3D duel. Move with WASD, jump with Space, dash with Shift, attack with F and G, guard with H."
          />
          <div className="hud">
            {[a, b].map((p, i) => (
              <div className="life" key={i}>
                <div>
                  <b>{names[i]}</b>{" "}
                  <span>
                    {mode === "Bot" && i
                      ? "CPU"
                      : local
                        ? "P" + (i + 1)
                        : i === seat
                          ? "YOU"
                          : "P" + (i + 1)}{" "}
                    · {weapons[p.weapon].name}
                  </span>
                  <strong>{p.hp}</strong>
                </div>
                <div className="meter">
                  <i style={{ width: (100 * p.hp) / maxHp + "%" }} />
                </div>
                {playing && (
                  <div className="dashMeter" aria-label="Dash recharge">
                    <i
                      style={{
                        width:
                          ((dashCooldown - p.cool) / dashCooldown) * 100 + "%",
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
            <strong className="clock" key={w.seconds}>
              {String(w.seconds).padStart(2, "0")}
            </strong>
          </div>
          {playing && w.contact && w.frame - w.notice < 39 && (
            <div className="hitNote">
              {w.notice === w.lastHit &&
              w.lastBy >= 0 &&
              w.p[w.lastBy].chain > 1
                ? w.p[w.lastBy].chain + "× · "
                : ""}
              {w.contact}
            </div>
          )}
          {!playing && (
            <div className="centerStage">
              {status === "finished" || status === "paused" ? (
                <strong role="status">
                  {status === "paused" ? "Paused" : result}
                </strong>
              ) : null}
              {loaded ? (
                <span className="loading">{loaded}</span>
              ) : online && (!connected || seat) ? (
                <span className="loading">
                  {connected
                    ? "Waiting for host"
                    : room
                      ? "Share your code"
                      : "Private duel"}
                </span>
              ) : (
                <button className="fire" onClick={begin}>
                  <Play fill="currentColor" />
                  {status === "paused"
                    ? "Resume"
                    : status === "finished"
                      ? "Rematch"
                      : "Start duel"}
                </button>
              )}
              {status === "paused" && !online && (
                <button onClick={() => reset(mode)}>End practice</button>
              )}
            </div>
          )}
        </div>
        {!locked && (
          <div className="armory">
            {[seat, ...(local ? [1] : [])].map((i) => (
              <div key={i}>
                <label>{local ? names[i] : "Weapon"}</label>
                {weapons.map((g, j) => (
                  <button
                    key={j}
                    aria-pressed={w.p[i].weapon === j}
                    onClick={() => m.select(i, j)}
                  >
                    {g.name}
                  </button>
                ))}
                <span>{weapons[w.p[i].weapon].style}</span>
              </div>
            ))}
          </div>
        )}
        {[0, ...(local ? [1] : [])].map((i) => (
          <div className="pad" key={i}>
            {local && <b>P{i + 1}</b>}
            {controls.map((c) => (
              <button
                key={c[2]}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  m.press(i, c[2], true);
                }}
                onPointerUp={() => m.press(i, c[2], false)}
                onLostPointerCapture={() => m.press(i, c[2], false)}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  if (!e.detail) {
                    m.press(i, c[2], true);
                    m.press(i, c[2], false);
                  }
                }}
              >
                <kbd>{keyName(i ? c[1] : c[0])}</kbd>
                {c[3]}
              </button>
            ))}
          </div>
        ))}
      </section>
      <p className="tip">
        Win by knockout or lead on health after {roundSeconds} seconds. Hold a
        direction and tap Shift or Dash to dodge on the ground. Guard just
        before a strike to parry. Heavy blows break a held guard.
      </p>
      <Lab lab={lab} duel={{ m, s, net, sound }} />
      <Learn lab={lab} duel={{ m, s, net, sound }} />
    </>
  );
}
