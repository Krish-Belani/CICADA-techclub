export const flags = {
  left: 1,
  right: 2,
  jump: 4,
  light: 8,
  heavy: 16,
  guard: 32,
  dash: 64,
  forward: 128,
  back: 256,
};
export const weapons = [
  {
    name: "Katana",
    style: "Quick counters",
    light: [5, 4, 12, 163, 10],
    heavy: [18, 6, 23, 199, 24],
  },
  {
    name: "Greatsword",
    style: "Slow, crushing hits",
    light: [9, 5, 16, 174, 14],
    heavy: [24, 7, 31, 213, 34],
  },
  {
    name: "Spear",
    style: "Long reach",
    light: [7, 3, 15, 206, 9],
    heavy: [21, 4, 24, 252, 20],
  },
];
export function attack(weapon: number, move: number) {
  const [wind, live, end, reach, power] =
    move === 0
      ? [0, 0, 0, 0, 0]
      : move === 1
        ? weapons[weapon].light
        : weapons[weapon].heavy;
  return {
    wind,
    live,
    end,
    reach,
    power,
    name: ["Ready", "Light", "Heavy"][move],
  };
}
export const maxHp = 200,
  roundSeconds = 90,
  dashCooldown = 42;
// Ground contact, push-off and braking, in arena units per physics step.
const dodgeSpeed = [3, 7, 13, 18, 21, 21, 19, 16, 13, 10, 7, 4, 2, 1];
export function dodgeDepth(p: Fighter) {
  return p.dash ? Math.sin((Math.PI * (p.dash - 0.5)) / dodgeSpeed.length) : 0;
}
export function hurtRadius(p: Fighter) {
  return 32 - dodgeDepth(p) * 10;
}
export const tick = 1000 / 60,
  floor = 445,
  radius = 462;
export const tune = (reduce = false) => ({
  speed: 60,
  reach: 100,
  buffer: 6,
  bot: 1,
  shake: !reduce,
  sparks: !reduce,
  stop: true,
  sound: false,
  lag: 0,
  rollback: false,
  boxes: false,
});
export type Tune = ReturnType<typeof tune>;
function player(x: number, face: number, weapon: number) {
  return {
    x,
    z: 0,
    y: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    face,
    angle: face > 0 ? 0 : Math.PI,
    weapon,
    hp: maxHp,
    guard: false,
    parry: 0,
    stun: 0,
    block: 0,
    move: 0,
    age: 0,
    used: false,
    dash: 0,
    cool: 0,
    dodgeX: 0,
    dodgeZ: 0,
    landing: 0,
    queued: 0,
    expiry: 0,
    chain: 0,
    hits: 0,
    damage: 0,
    prior: 0,
    flash: 0,
    walk: 0,
  };
}
export type Fighter = ReturnType<typeof player>;
export type Hit = {
  x: number;
  y: number;
  z: number;
  dir: number;
  power: number;
  type: "hit" | "shield" | "burst" | "land" | "wall";
  by: number;
};
export function world(one = 0, two = 1) {
  return {
    p: [player(-235, 1, one), player(235, -1, two)],
    frame: 0,
    freeze: 0,
    decision: 0,
    wait: 0,
    seed: 127,
    over: false,
    notice: -100,
    lastHit: -100,
    lastBy: -1,
    contact: "",
    seconds: roundSeconds,
  };
}
export type World = ReturnType<typeof world>;
export function phase(p: Fighter) {
  const m = attack(p.weapon, p.move);
  return !p.move
    ? p.stun
      ? "Stunned"
      : p.block
        ? "Block stun"
        : p.guard
          ? p.parry
            ? "Parry"
            : "Guard"
          : p.dash
            ? "Dash"
            : p.y
              ? "Jump"
              : "Ready"
    : p.age < m.wind
      ? "Startup"
      : p.age < m.wind + m.live
        ? "Active"
        : "Recovery";
}
export function volumes(p: Fighter, o: Tune) {
  const length = (attack(p.weapon, p.move).reach * o.reach) / 100;
  return {
    length,
    half: p.weapon === 2 ? 36 : p.move === 2 ? 107 : 77,
    bottom: p.move === 2 ? 29 : 65,
    top: p.move === 2 ? 168 : 140,
  };
}
function connects(p: Fighter, q: Fighter, o: Tune) {
  const dx = q.x - p.x,
    dz = q.z - p.z,
    c = Math.cos(p.angle),
    s = Math.sin(p.angle),
    b = volumes(p, o),
    d = dx * c + dz * s,
    reach = hurtRadius(q);
  return (
    !p.used &&
    phase(p) === "Active" &&
    d >= -reach &&
    d <= b.length + reach &&
    Math.abs(dz * c - dx * s) <= b.half + reach &&
    q.y < p.y + b.top &&
    q.y + 159 > p.y + b.bottom
  );
}
function advance(
  p: Fighter,
  keys: number,
  o: Tune,
  events: Hit[],
  i: number,
  frame: number,
) {
  const pressed = keys & ~p.prior;
  p.prior = keys;
  if (pressed & 28) {
    p.queued = pressed & 28;
    p.expiry = frame + o.buffer;
  }
  if (frame > p.expiry) p.queued = 0;
  for (const n of [
    "stun",
    "block",
    "cool",
    "landing",
    "flash",
    "dash",
    "parry",
  ] as const)
    if (p[n]) p[n]--;
  if (p.move) {
    p.age++;
    const m = attack(p.weapon, p.move);
    if (p.age === m.wind) {
      const v = p.move === 2 ? 9 : 4;
      p.vx += Math.cos(p.angle) * v;
      p.vz += Math.sin(p.angle) * v;
    }
    if (p.age >= m.wind + m.live + m.end) {
      p.move = 0;
      p.age = 0;
    }
  }
  const free = !p.stun && !p.move && !p.block && !p.dash;
  const c = Math.cos(p.angle),
    s = Math.sin(p.angle);
  p.guard = !!(p.block || (free && keys & 32 && !p.y));
  if (p.guard && pressed & 32) p.parry = 5;
  if (!p.guard) p.parry = 0;
  if (free && !p.guard) {
    const f = Number(!!(keys & 128)) - Number(!!(keys & 256)),
      r = Number(!!(keys & 2)) - Number(!!(keys & 1));
    const n = Math.hypot(f, r) || 1,
      dx = (f * c - r * s) / n,
      dz = (f * s + r * c) / n;
    if (p.queued & 4 && !p.y) {
      p.vy = 16;
      p.queued &= ~4;
    }
    if (p.queued & 24) {
      p.move = p.queued & 16 ? 2 : 1;
      p.queued = 0;
      p.age = 0;
      p.used = false;
    } else if (pressed & flags.dash && !p.cool && !p.y && !p.vy) {
      p.dash = dodgeSpeed.length;
      p.cool = dashCooldown;
      p.dodgeX = f || r ? dx : c;
      p.dodgeZ = f || r ? dz : s;
    } else {
      // Limit the change in velocity, including reversals and diagonal steps.
      const airborne = p.y > 0 || p.vy > 0;
      const speed = f < 0 ? 5.3 : r ? 6.25 : 7;
      const ax = dx * speed - p.vx,
        az = dz * speed - p.vz;
      const grip = airborne
        ? f || r
          ? 0.29
          : 0.045
        : p.landing
          ? 0.84
          : !f && !r
            ? 1.55
            : 1.18;
      const gain = Math.min(1, grip / (Math.hypot(ax, az) || 1));
      p.vx += ax * gain;
      p.vz += az * gain;
    }
  } else if (!p.dash) {
    const k = p.stun ? 0.945 : p.y ? 0.95 : 0.76;
    p.vx *= k;
    p.vz *= k;
  }
  if (p.dash) {
    const speed = dodgeSpeed[dodgeSpeed.length - p.dash];
    p.vx = p.dodgeX * speed;
    p.vz = p.dodgeZ * speed;
  } else if (!p.y && !p.stun && !p.move) {
    p.walk += Math.hypot(p.vx, p.vz) / 27;
  }
  p.x += p.vx;
  p.z += p.vz;
  const d = Math.hypot(p.x, p.z);
  if (d > radius) {
    const nx = p.x / d,
      nz = p.z / d,
      v = nx * p.vx + nz * p.vz;
    p.x = nx * radius;
    p.z = nz * radius;
    const bounce = p.stun && v > 5;
    p.vx -= nx * v * (bounce ? 1.65 : 1);
    p.vz -= nz * v * (bounce ? 1.65 : 1);
    if (bounce) {
      p.vy = Math.max(6, p.vy);
      events.push({
        type: "wall",
        x: p.x,
        z: p.z,
        y: p.y + 70,
        dir: p.face,
        power: 1,
        by: i,
      });
    }
  }
  p.y += p.vy;
  p.vy -= 1.03;
  if (p.y <= 0) {
    if (p.vy < -6) p.landing = 7;
    if (p.vy < -6)
      events.push({
        type: "land",
        x: p.x,
        z: p.z,
        y: 2,
        dir: p.face,
        power: 1,
        by: i,
      });
    p.y = 0;
    p.vy = 0;
  }
}
export const delays = [29, 16, 9];
export function botInput(w: World, o: Tune) {
  const [a, b] = w.p,
    dist = Math.hypot(a.x - b.x, a.z - b.z);
  if (--w.wait <= 0) {
    w.seed = (Math.imul(w.seed, 1664525) + 1013904223) >>> 0;
    const v = w.seed / 4294967296;
    w.wait = delays[o.bot];
    w.decision =
      dist > weapons[b.weapon].light[3] + 5
        ? 128 | (dist > 375 && v < 0.3 ? 64 : dist > 245 && v > 0.88 ? 4 : 0)
        : a.move && v < [0.15, 0.48, 0.64][o.bot]
          ? 32
          : v < 0.22 - o.bot * 0.1
            ? 1
            : v < 0.46 - o.bot * 0.1
              ? 32
              : v > 0.71
                ? 16
                : 8;
  }
  return w.wait === delays[o.bot] ? w.decision : w.decision & 419;
}
export function step(w: World, k1: number, k2: number | null, o: Tune): Hit[] {
  const effects: Hit[] = [];
  if (w.over) return effects;
  w.frame++;
  w.seconds = Math.ceil((roundSeconds * 60 - w.frame) / 60);
  if (w.frame >= roundSeconds * 60) {
    w.over = true;
    return effects;
  }
  if (w.freeze > 0) {
    w.freeze--;
    for (const [i, key] of [k1, k2 ?? 0].entries()) {
      if (key & ~w.p[i].prior & 28) {
        w.p[i].queued = key & 28;
        w.p[i].expiry = w.frame + w.freeze + o.buffer;
      }
    }
    return effects;
  }
  const [a, b] = w.p,
    keys = [k1, k2 ?? botInput(w, o)];
  // Both fighters aim from the same pre-movement positions. A committed
  // strike or dodge keeps its original direction until recovery.
  for (let i = 0; i < 2; i++) {
    const p = w.p[i],
      q = w.p[1 - i];
    if (!p.move && p.stun <= 1 && p.block <= 1 && p.dash <= 1) {
      p.angle = Math.atan2(q.z - p.z, q.x - p.x);
      p.face = q.x >= p.x ? 1 : -1;
    }
  }
  for (let i = 0; i < 2; i++) advance(w.p[i], keys[i], o, effects, i, w.frame);
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  if (d < 74 && Math.abs(a.y - b.y) < 138) {
    const shift = (74 - d) / 2,
      x = d ? dx / d : 1,
      z = d ? dz / d : 0;
    a.x -= x * shift;
    a.z -= z * shift;
    b.x += x * shift;
    b.z += z * shift;
  }
  const hits = w.p.map((p, i) => (connects(p, w.p[1 - i], o) ? p.move : 0));
  for (const [i, m] of hits.entries()) {
    if (!m) continue;
    const p = w.p[i],
      q = w.p[1 - i],
      blocked = q.guard && (m === 1 || q.parry > 0);
    const kick = (target: Fighter, v: number) => {
      target.vx = Math.cos(p.angle) * v;
      target.vz = Math.sin(p.angle) * v;
    };
    p.used = true;
    w.notice = w.frame;
    w.freeze = o.stop ? (blocked ? 3 : m === 2 ? 7 : 4) : 0;
    if (blocked) {
      if (q.parry) {
        p.stun = 21;
        p.move = 0;
        w.contact = "Perfect parry";
        q.parry = 0;
      } else {
        q.block = 9;
        w.contact = "Light blocked";
      }
      kick(q, 5);
      kick(p, -4);
    } else {
      const damage = attack(p.weapon, m).power;
      q.hp = Math.max(0, q.hp - damage);
      p.damage += damage;
      p.hits++;
      q.move = 0;
      q.dash = 0;
      q.landing = 0;
      q.guard = false;
      q.block = 0;
      q.flash = 6;
      kick(q, m === 2 ? 21 : 8);
      q.vy = m === 2 ? 11.5 : 2.4;
      q.stun = m === 2 ? 27 : 14;
      p.chain = w.lastBy === i && w.frame - w.lastHit < 63 ? p.chain + 1 : 1;
      w.lastBy = i;
      w.lastHit = w.frame;
      w.contact = attack(p.weapon, m).name + " · " + damage + " damage";
    }
    effects.push({
      type: blocked ? "shield" : m === 2 ? "burst" : "hit",
      dir: p.face,
      x: q.x,
      z: q.z,
      y: q.y + 98,
      power: m,
      by: i,
    });
  }
  if (!a.hp || !b.hp) w.over = true;
  return effects;
}
export function summary(samples: number[]) {
  const a = [...samples].sort((x, y) => x - y),
    n = a.length;
  return {
    min: a[0] ?? 0,
    median: n ? (a[Math.floor(n / 2)] + a[Math.ceil(n / 2) - 1]) / 2 : 0,
    mean: n ? a.reduce((x, y) => x + y, 0) / n : 0,
  };
}
export function validateTime(ms: number) {
  return !Number.isFinite(ms) || ms < 100
    ? "Rejected · under the 100 ms rule"
    : ms > 1500
      ? "Flagged · unusually long response"
      : "Within practice range";
}
