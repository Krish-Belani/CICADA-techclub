import {
  world,
  step,
  tick,
  tune,
  botInput,
  type Tune,
  type World,
  type Hit,
} from "./physics";
import type { renderer } from "./render";
import type { connect, Status, Snapshot } from "./room";
export type Mode = "Bot" | "Local" | "Online";
export function tone(ctx: AudioContext | undefined, f: number, d = 0.13) {
  if (!ctx) return;
  const a = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  a.type = "triangle";
  a.frequency.setValueAtTime(f, t);
  a.frequency.exponentialRampToValueAtTime(f * 0.35, t + d);
  gain.gain.setValueAtTime(0.17, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
  a.connect(gain);
  gain.connect(ctx.destination);
  a.start();
  a.stop(t + d);
}
export class Match {
  w = world();
  o = tune();
  status: Status = "ready";
  mode: Mode = "Bot";
  seat = 0;
  weapon = 0;
  connected = false;
  link?: ReturnType<typeof connect>;
  view?: ReturnType<typeof renderer>;
  audio?: AudioContext;
  held = [0, 0];
  taps = [0, 0];
  remote = 0;
  lastPacket = 0;
  visible = true;
  changed = () => {};
  reduce = false;
  wins = [0, 0, 0];
  frames = 0;
  fps = 0;
  rate = 0;
  sim = 0;
  past: { w: World; a: number; b: number }[] = [];
  assign(v: Partial<Match>) {
    Object.assign(this, v);
  }
  snapshot() {
    return {
      w: structuredClone(this.w),
      status: this.status,
      mode: this.mode,
      seat: this.seat,
      connected: this.connected,
      o: { ...this.o },
      wins: [...this.wins],
      fps: this.fps,
      rate: this.rate,
    };
  }
  sound() {
    if (!this.audio) this.audio = new AudioContext();
    void this.audio.resume();
  }
  effect(e: Hit) {
    this.view?.burst(e, this.o);
    if (this.o.sound)
      tone(
        this.audio,
        e.type === "shield" ? 880 : e.type === "land" ? 120 : 200 / e.power,
      );
  }
  configure(o: Partial<Tune>) {
    if (o.lag !== undefined || o.rollback !== undefined) this.past = [];
    Object.assign(this.o, o);
    this.changed();
  }
  select(seat: number, weapon: number) {
    if (this.status === "playing" || this.status === "paused") return;
    this.w.p[seat].weapon = weapon;
    if (seat === this.seat) this.weapon = weapon;
    this.sync();
    this.changed();
  }
  reset(mode: Mode) {
    this.link?.close();
    this.link = undefined;
    this.connected = false;
    this.seat = 0;
    this.mode = mode;
    this.o = { ...tune(this.reduce), sound: this.o.sound };
    this.w = world(this.weapon);
    this.status = "ready";
    this.clear();
    this.changed();
  }
  sync() {
    if (!this.connected) return;
    this.link?.send(
      this.seat
        ? { keys: this.held[0], weapon: this.weapon }
        : { w: this.w, status: this.status },
    );
  }
  receive(s: Snapshot) {
    if (s.w.lastHit !== this.w.lastHit && s.w.lastBy >= 0) {
      const p = s.w.p[1 - s.w.lastBy];
      this.effect({
        x: p.x,
        y: p.y + 99,
        z: p.z,
        dir: p.face,
        by: s.w.lastBy,
        type: "hit",
        power: 1,
      });
    }
    const refresh =
      this.status !== s.status ||
      this.w.p.some((p, i) => p.weapon !== s.w.p[i].weapon);
    this.w = s.w;
    this.status = s.status;
    if (refresh) this.changed();
  }
  receiveKeys(n: number, weapon: number) {
    this.lastPacket = performance.now();
    this.taps[1] |= n & ~this.remote;
    this.remote = n;
    if (
      (this.status === "ready" || this.status === "finished") &&
      this.w.p[1].weapon !== weapon
    ) {
      this.w.p[1].weapon = weapon;
      this.changed();
    }
  }
  clear() {
    this.taps = [0, 0];
    this.held = [0, 0];
    this.remote = 0;
    this.sync();
  }
  press(i: number, key: number, on: boolean) {
    if (this.status !== "playing" && this.status !== "paused") return;
    if (on) {
      this.held[i] |= key;
      this.taps[i] |= key;
    } else this.held[i] &= ~key;
    if (this.seat) this.sync();
  }
  begin() {
    if (this.seat || (this.mode === "Online" && !this.connected)) return;
    if (this.status !== "paused") {
      this.w = world(this.w.p[0].weapon, this.w.p[1].weapon);
      this.w.seed = Math.floor(Math.random() * 1e8);
      this.past = [];
      this.clear();
    }
    this.status = "playing";
    this.changed();
    this.sync();
  }
  pause() {
    if (!this.seat && this.status === "playing") {
      this.status = "paused";
      this.clear();
      this.changed();
    }
  }
  advance() {
    if (this.seat || this.w.over) return;
    this.sim++;
    let events: Hit[];
    const a = this.held[0] | this.taps[0],
      b = (this.connected ? this.remote : this.held[1]) | this.taps[1];
    this.taps = [0, 0];
    const lag = Math.round(this.o.lag / tick);
    if (lag) {
      // Record true inputs, reveal the opponent's move only after the simulated delay.
      const key = this.mode === "Bot" ? botInput(this.w, this.o) : b;
      const history = this.past;
      history.push({ w: structuredClone(this.w), a, b: key });
      const sent = history.length > lag ? history.shift() : undefined;
      if (this.o.rollback) {
        if (sent) {
          const { seed, wait, decision } = this.w;
          this.w = sent.w;
          step(this.w, sent.a, sent.b, this.o);
          for (const entry of history.slice(0, -1)) {
            entry.w = structuredClone(this.w);
            step(this.w, entry.a, 0, this.o);
          }
          history[history.length - 1].w = structuredClone(this.w);
          Object.assign(this.w, { seed, wait, decision });
        }
        events = step(this.w, a, 0, this.o);
      } else events = step(this.w, a, sent?.b ?? 0, this.o);
    } else events = step(this.w, a, this.mode === "Bot" ? null : b, this.o);
    events.forEach((e) => this.effect(e));
    if (this.w.over) {
      this.status = "finished";
      if (this.mode === "Bot") {
        const [p, q] = this.w.p;
        this.wins[p.hp === q.hp ? 2 : p.hp > q.hp ? 0 : 1]++;
      }
      this.changed();
      this.sync();
    }
  }
  run() {
    let last = 0,
      paint = 0,
      sent = 0,
      ui = 0,
      second = 0,
      bank = 0,
      raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      bank += Math.min(150, now - (last || now));
      last = now;
      if (this.connected && now - this.lastPacket > 1100) this.remote = 0;
      if (this.status === "playing" && !this.seat) {
        while (bank >= tick) {
          this.advance();
          bank -= tick;
        }
      } else bank = 0;
      if (this.connected && now - sent >= (this.seat ? 170 : 40)) {
        this.sync();
        sent = now;
      }
      if (this.status === "playing" && now - ui > 90) {
        this.changed();
        ui = now;
      }
      if (now - second >= 1000) {
        this.rate = Math.round((this.sim * 1000) / (now - second));
        this.fps = Math.round((this.frames * 1000) / (now - second));
        second = now;
        this.frames = this.sim = 0;
      }
      if (
        this.visible &&
        this.view &&
        now - paint >=
          1000 /
            (this.status !== "playing"
              ? this.reduce || this.view.software
                ? 4
                : 20
              : this.view.software
                ? Math.min(15, this.o.speed)
                : this.o.speed) -
            1
      ) {
        const dt = Math.min(5, (now - paint) / tick);
        this.view.draw(
          this.w,
          this.o,
          this.status === "paused" ? this.w.frame * tick : now,
          this.reduce,
          this.status === "paused" ? 0 : dt,
          this.seat,
          this.status !== "ready",
        );
        paint = now;
        this.frames++;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }
}
