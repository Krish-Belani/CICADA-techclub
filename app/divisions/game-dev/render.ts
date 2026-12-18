import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  attack,
  dodgeDepth,
  hurtRadius,
  phase,
  volumes,
  type Fighter,
  type Hit,
  type Tune,
  type World,
} from "./physics";
const colors = [0xff5823, 0x1edbff];
const V = T.Vector3;
export function renderer(canvas: HTMLCanvasElement) {
  const small = window.innerWidth < 700 || navigator.hardwareConcurrency <= 4;
  const gl = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !small,
    powerPreference: "high-performance",
  });
  const gpu = gl.getContext(),
    debug = gpu.getExtension("WEBGL_debug_renderer_info"),
    software =
      debug &&
      /swiftshader|llvmpipe/i.test(
        gpu.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      );
  gl.setSize(
    software ? 600 : small ? 960 : 1440,
    software ? 260 : small ? 416 : 624,
    false,
  );
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(33, 1200 / 520, 1, 5000);
  const metal = (color: number, metalness = 0.46) =>
    new T.MeshStandardMaterial({
      color,
      roughness: 0.33,
      metalness,
      flatShading: true,
    });
  const bright = (color: number, opacity = 1) =>
    new T.MeshBasicMaterial({
      color,
      transparent: opacity !== 1,
      opacity,
      depthWrite: opacity === 1,
      side: T.DoubleSide,
    });
  const dark = metal(0x11192e),
    iron = metal(0x475779),
    white = metal(0xe4f2ff),
    gold = metal(0xffae46),
    sole = bright(0x040818);
  const cube = new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
    gem = new T.DodecahedronGeometry(0.6),
    tube = new T.CylinderGeometry(0.42, 0.58, 1, 7),
    spike = new T.ConeGeometry(0.6, 1, 5);
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
    a = 1,
    b = 1,
    d = 1,
  ) {
    const t = new T.Mesh(geo, m);
    t.position.set(x, y, z);
    t.scale.set(a, b, d);
    parent.add(t);
    return t;
  }
  function box(
    g: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    tilt = 0,
  ) {
    const t = mesh(g, cube, m, x, y, z, a, b, d);
    t.rotation.z = tilt;
    return t;
  }
  scene.add(new T.HemisphereLight(0xd8efff, 0xff9566, 1.75));
  for (const [x, y, z, color, power] of [
    [-430, 250, -300, 0xff7236, 5],
    [380, 230, -380, 0x30bfff, 5],
    [0, 480, 320, 0xfffaff, 2.4],
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const ring = (r: number, w: number, y: number, m: T.Material) => {
    const t = mesh(scene, new T.RingGeometry(r, r + w, 128), m, 0, y, 0);
    t.rotation.x = -Math.PI / 2;
    return t;
  };
  mesh(scene, new T.CylinderGeometry(511, 490, 37, 96), dark, 0, -19, 0);
  ring(0, 506, 0, metal(0x253445, 0.78));
  for (const r of [84, 92, 251, 391, 456, 490]) ring(r, 2, 0.4, iron);
  ring(467, 4, 1, bright(0xff853a));
  ring(475, 1, 1, bright(0xffc282));
  ring(129, 2, 1, bright(0x66bbdc));
  for (let i = 0; i < 48; i++) {
    const g = group(scene);
    g.rotation.y = (Math.PI * i) / 24;
    box(g, dark, 0, 0.3, 354, 2, 0.6, 208);
    box(g, i % 4 ? iron : gold, 0, 0.6, 442, i % 4 ? 4 : 12, 1, 22);
    if (i % 4 === 0) {
      box(g, dark, 0, 0, 499, 234, 11, 32);
      box(g, bright(i % 8 ? colors[0] : colors[1]), 0, 7, 499, 135, 2, 5);
    }
  }
  function duel(i: number) {
    const root = group(scene),
      body = group(root),
      armor = metal(i ? 0x1e77b9 : 0xdc3b12),
      trim = bright(colors[i]),
      hot = bright(i ? 0xb3ffff : 0xffeeb6);
    const shadow = mesh(
      scene,
      new T.CircleGeometry(1, 32),
      bright(0x020918, 0.68),
    );
    shadow.rotation.x = -Math.PI / 2;
    const torso = group(body),
      head = group(torso, 4, 30);
    mesh(torso, tube, dark, 0, -23, 0, 39, 46, 45).rotation.z = Math.PI;
    mesh(torso, gem, armor, 1, -6, 0, 48, 36, 68);
    box(torso, iron, -21, -7, 0, 13, 41, 36, 0.13);
    box(torso, trim, -29, 0, 0, 4, 19, 12);
    for (let j = 0; j < 3; j++)
      box(torso, j === 2 ? armor : iron, 2, -25 - 8 * j, 0, 33, 7, 38);
    box(torso, hot, 24, -5, 0, 4, 12, 13, 0.8);
    mesh(head, gem, dark, 0, 0, 0, 37, 43, 34);
    mesh(head, gem, armor, -3, 6, 0, 38, 34, 37);
    box(head, sole, 12, 1, 0, 18, 13, 35, -0.14);
    box(head, hot, 18, 2, 0, 9, 4, 34, -0.16);
    box(head, iron, 13, -10, 0, 13, 15, 17, -0.22);
    const scarf = group(torso, -14, 13);
    mesh(torso, tube, trim, 0, 13, 0, 46, 10, 44);
    const ribbons = Array.from({ length: 9 }, (_, j) =>
      box(scarf, j === 8 ? hot : armor, -j * 11, 0, 0, 14, 14 - j, 5),
    );
    const limbs: {
      sign: number;
      boot: T.Group;
      hand: T.Group;
      elbow: T.Mesh;
      knee: T.Mesh;
      thigh: T.Group;
      shin: T.Group;
      upper: T.Group;
      lower: T.Group;
    }[] = [];
    for (const sign of [-1, 1]) {
      mesh(head, spike, trim, -6, 21, sign * 15, 10, 42, 11).rotation.z = i
        ? -0.45
        : 0.87;
      box(head, armor, -6, -5, sign * 16, 17, 24, 5, -0.25);
      box(head, hot, -5, 0, sign * 19, 11, 3, 2);
      for (let j = 0; j < 3; j++)
        box(
          torso,
          j === 2 ? iron : armor,
          -3 - j * 4,
          -46 - j * 8,
          sign * (21 + j * 2),
          39,
          10,
          7,
          0.18,
        );
      const shoulder = group(torso, 0, -1, sign * 31);
      mesh(shoulder, gem, dark, 0, 0, 0, 37, 35, 37);
      for (let j = 0; j < 3; j++)
        box(
          shoulder,
          j === 1 ? trim : armor,
          -2,
          10 - j * 7,
          sign * (5 + j * 4),
          40 - j * 2,
          8,
          25 - j * 3,
          0.12,
        );
      mesh(shoulder, spike, white, -13, 12, sign * 8, 11, 25, 11).rotation.z =
        0.9;
      function bone(w: number, m: T.Material) {
        const g = group(body);
        mesh(g, tube, dark, 0, 0.5, 0, w, 1, w);
        mesh(g, tube, m, 0, 0.55, 0, w * 1.25, 0.66, w * 1.25);
        mesh(g, tube, trim, 0, 0.25, 0, w * 1.22, 0.09, w * 1.22);
        box(g, iron, w * 0.45, 0.51, 0, w * 0.28, 0.57, w * 0.52);
        return g;
      }
      const boot = group(body),
        hand = group(body);
      box(boot, dark, 6, 0, 0, 40, 18, 24);
      box(boot, trim, 6, -7, 0, 41, 3, 25);
      box(boot, armor, 12, 5, 0, 26, 10, 23, 0.1);
      mesh(hand, gem, iron, 0, 0, 0, 23, 25, 21);
      const elbow = mesh(body, gem, dark, 0, 0, 0, 23, 23, 23),
        knee = mesh(body, gem, armor, 0, 0, 0, 29, 29, 26);
      limbs.push({
        sign,
        boot,
        hand,
        elbow,
        knee,
        thigh: bone(24, dark),
        shin: bone(23, armor),
        upper: bone(18, iron),
        lower: bone(20, armor),
      });
    }
    const grip = group(limbs[1].hand);
    const blades = [0, 1, 2].map((j) => {
      const g = group(grip),
        w = j === 1 ? 23 : 9,
        l = j === 0 ? 98 : j === 1 ? 113 : 141;
      box(g, iron, 0, j === 2 ? 33 : -6, 0, 7, j === 2 ? 133 : 43, 7);
      box(g, gold, 0, 14, 0, 34, 5, 13);
      if (j === 2) {
        mesh(g, spike, white, 0, 117, 0, 22, 65, 14);
        box(g, trim, 0, 64, 4, 4, 142, 4);
      } else {
        box(g, white, 0, l / 2 + 14, 0, w, l, 7);
        box(g, trim, w / 2, l / 2 + 14, 0, 5, l, 8);
        box(g, dark, -w * 0.19, l / 2 + 11, 0, w * 0.28, l - 7, 8);
        mesh(g, spike, hot, 0, l + 21, 0, w, 21, 7);
      }
      return g;
    });
    const flash = mesh(
      body,
      new T.SphereGeometry(1, 9, 7),
      bright(0xfff3cc, 0.46),
      0,
      100,
      0,
      46,
      72,
      47,
    );
    const streaks = Array.from({ length: 4 }, (_, n) =>
      box(
        body,
        bright(colors[i], 0.72),
        -87 - n * 11,
        51 + n * 25,
        0,
        145,
        3,
        4,
      ),
    );
    const guard = mesh(
      body,
      new T.SphereGeometry(1, 16, 12),
      bright(colors[i], 0.24),
      5,
      92,
      0,
      79,
      96,
      75,
    );
    const halo = mesh(body, new T.TorusGeometry(72, 2, 6, 48), hot, 49, 93, 0);
    halo.rotation.y = Math.PI / 2;
    const arc = mesh(
      body,
      new T.RingGeometry(0.75, 1, 40, 1, -1.38, 2.76),
      bright(colors[i], 0.64),
      0,
      93,
      0,
    );
    const edge = mesh(
      body,
      new T.RingGeometry(0.98, 1, 40, 1, -1.38, 2.76),
      hot,
      0,
      93,
      0,
    );
    const wires = [0x4eff9c, 0x368dff, 0xff3352].map((color) =>
      mesh(
        root,
        new T.BoxGeometry(),
        new T.MeshBasicMaterial({
          color,
          wireframe: true,
          depthTest: false,
          transparent: true,
        }),
      ),
    );
    const up = new V(0, 1, 0);
    function pose(g: T.Group, a: T.Vector3, b: T.Vector3) {
      const delta = b.clone().sub(a);
      g.position.copy(a);
      g.scale.y = delta.length();
      g.quaternion.setFromUnitVectors(up, delta.normalize());
    }
    function joint(a: T.Vector3, b: T.Vector3, l: number, s: number) {
      const h = b.clone().sub(a),
        normal = new V(-h.y, h.x, 0).normalize();
      return a
        .clone()
        .lerp(b, 0.5)
        .addScaledVector(
          normal,
          s * Math.sqrt(Math.max(0, l * l - h.lengthSq() * 0.25)),
        );
    }
    return (p: Fighter, o: Tune, t: number, reduce: boolean) => {
      root.position.set(p.x, p.y, p.z);
      root.rotation.y = -p.angle;
      shadow.position.set(p.x, 2, p.z);
      shadow.scale.set(68 - p.y * 0.16, 43, 1);
      body.rotation.z = !p.hp ? 1.33 : p.stun ? 0.23 : 0;
      const m = attack(p.weapon, p.move),
        active = phase(p) === "Active",
        b = volumes(p, o);
      const load = p.move && p.age < m.wind ? p.age / m.wind : 0;
      const push =
        p.move && p.age >= m.wind
          ? 1 - Math.max(0, p.age - m.wind - m.live) / m.end
          : 0;
      // Project velocity into the fighter's forward and lateral axes.
      const speed = Math.hypot(p.vx, p.vz);
      const forward =
        (p.vx * Math.cos(p.angle) + p.vz * Math.sin(p.angle)) / (speed || 1);
      const side =
        (p.vz * Math.cos(p.angle) - p.vx * Math.sin(p.angle)) / (speed || 1);
      const dodge = dodgeDepth(p),
        land = Math.sin((Math.PI * p.landing) / 8);
      const run =
        p.dash || p.stun || p.y || p.move ? 0 : Math.min(1, speed / 7);
      const bob = reduce
        ? 0
        : Math.sin(t * 0.004 + i) * 2.8 - 4 * run * Math.abs(Math.sin(p.walk));
      const lean = run * 12 + dodge * 34;
      const x = p.stun ? -21 : forward * lean + push * 21 - load * 13,
        y =
          130 +
          bob -
          (p.guard ? 13 : dodge * 29 + land * 15 + load * 9 + push * 10);
      const lateral = side * lean;
      torso.position.set(x, y, lateral);
      torso.rotation.x = lateral * 0.007;
      torso.rotation.z = -x * 0.005;
      torso.rotation.y = (load - push) * 0.52;
      ribbons.forEach((r, j) => {
        r.position.y = Math.sin(j * 0.56 - t * 0.006) * j * 0.91 - j * 0.8;
        r.position.z = Math.sin(j * 0.41 + t * 0.004) * j * 0.7;
        r.rotation.z = Math.cos(j * 0.56 - t * 0.006) * -0.3;
      });
      for (const a of limbs) {
        const s = a.sign,
          walk = Math.sin(p.walk) * s * run;
        const hip = new V(
          x * 0.28,
          80 + (y - 130) * 0.4,
          s * 16 + lateral * 0.3,
        );
        a.boot.position.set(
          -s * (34 + push * 13) +
            walk * 30 * forward -
            s * dodge * forward * 12,
          10 +
            Math.max(0, Math.cos(p.walk) * s * run * 23) +
            Math.min(1, p.y / 50) * (s > 0 ? 18 : 42),
          s * 22 + walk * 18 * side + s * dodge * Math.abs(side) * 17,
        );
        const k = joint(hip, a.boot.position, 49, 1);
        a.knee.position.copy(k);
        pose(a.thigh, hip, k);
        pose(a.shin, k, a.boot.position);
        const h = new V(x, y, s * 30 + lateral);
        const tip = a.hand.position;
        tip.set(
          s > 0 ? x + 32 + push * 33 - load * 42 : x + 45 - push * 29,
          y + (s > 0 ? -32 + load * 61 + push * 7 : -20),
          s * 29 + lateral,
        );
        if (p.guard) tip.set(52, y + 2, s * 17);
        const e = joint(h, tip, 36, -1);
        a.elbow.position.copy(e);
        pose(a.upper, h, e);
        pose(a.lower, e, tip);
      }
      grip.rotation.z = p.guard
        ? -0.2
        : p.weapon === 2
          ? -1.49 + load * 0.38
          : -0.64 + load * 1.51 - push * (p.move === 2 ? 1.55 : 1);
      grip.rotation.y = active ? ((p.age - m.wind) / m.live) * 1.6 - 0.8 : 0.08;
      grip.scale.y = o.reach / 100;
      blades.forEach((g, j) => (g.visible = j === p.weapon));
      flash.visible = p.flash > 0 && !reduce;
      streaks.forEach((t, j) => {
        t.visible = !!p.dash && speed > 9 && !reduce && o.sparks;
        t.rotation.y = -Math.atan2(side, forward);
        t.position.x = -forward * (87 + j * 11);
        t.position.z = -side * (87 + j * 11);
      });
      const diameter = 2 * hurtRadius(p);
      guard.visible = p.guard;
      halo.visible = !!p.parry;
      for (const a of [arc, edge]) {
        a.visible = !!active;
        a.scale.set(b.length, b.half, 1);
        a.rotation.x = p.move === 2 ? 0.32 : 1.21;
      }
      for (const [j, w] of wires.entries()) {
        w.visible = o.boxes && (j !== 2 || active);
        w.position.set(
          j === 2 ? b.length / 2 : 0,
          [79.5, 69, (b.bottom + b.top) / 2][j],
          0,
        );
        w.scale.set(
          [diameter, 74, b.length][j],
          [159, 138, b.top - b.bottom][j],
          [diameter, 74, b.half * 2][j],
        );
      }
    };
  }
  const fighters = [duel(0), duel(1)];
  const sparks = Array.from({ length: 90 }, (_, j) => {
    const obj = mesh(
      scene,
      spike,
      bright(j % 3 ? 0xffaa42 : 0xfff9bf),
      0,
      0,
      0,
      3,
      12,
      3,
    );
    obj.visible = false;
    return { obj, v: new V(), life: 0 };
  });
  let cursor = 0,
    shake = 0,
    angle = 0,
    initial = true;
  const look = new V(),
    camTarget = new V();
  function burst(e: Hit, o: Tune) {
    if (o.shake && e.type !== "land") shake = e.power * 6;
    if (o.sparks)
      for (let i = 0; i < e.power * 21; i++) {
        const a = sparks[cursor++ % sparks.length];
        a.life = 12 + Math.random() * 21;
        a.obj.position.set(e.x, e.y, e.z);
        a.v.set(
          Math.random() * 24 - 12,
          Math.random() * 16,
          Math.random() * 24 - 12,
        );
        a.obj.visible = true;
      }
  }
  function draw(
    w: World,
    o: Tune,
    t: number,
    reduce: boolean,
    dt: number,
    seat: number,
    playing: boolean,
  ) {
    fighters.forEach((run, i) => run(w.p[i], o, reduce ? 0 : t, reduce));
    const a = w.p[seat],
      b = w.p[1 - seat],
      dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.hypot(dx, dz);
    const target = Math.atan2(dz, dx);
    const approach =
      initial || reduce || !playing || dt === 0 ? 1 : 1 - Math.pow(0.78, dt);
    angle +=
      Math.atan2(Math.sin(target - angle), Math.cos(target - angle)) * approach;
    const orbit = angle + (playing ? 2.55 : 1.57),
      dist = playing ? 535 + d * 0.58 : 735;
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2;
    look.lerp(camTarget.set(x, 109 + (a.y + b.y) * 0.28, z), approach);
    cam.position.lerp(
      camTarget.set(
        x + Math.cos(orbit) * dist,
        playing ? 310 + d * 0.4 : 193,
        z + Math.sin(orbit) * dist,
      ),
      approach,
    );
    cam.lookAt(look);
    initial = false;
    if (!reduce && shake > 0.35) {
      cam.position.y += Math.cos(t) * shake;
      shake *= Math.pow(0.73, dt);
    }
    for (const a of sparks)
      if (a.obj.visible) {
        a.life -= dt;
        a.obj.visible = a.life > 0 && !reduce && o.sparks;
        a.obj.position.addScaledVector(a.v, dt);
        a.v.y -= 0.78 * dt;
        if (a.obj.position.y < 2) {
          a.v.y = Math.abs(a.v.y) * 0.52;
          a.obj.position.y = 2;
        }
        a.obj.quaternion.setFromUnitVectors(
          new V(0, 1, 0),
          a.v.clone().normalize(),
        );
      }
    gl.render(scene, cam);
  }
  return {
    software,
    draw,
    burst,
    dispose() {
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      gl.dispose();
    },
  };
}
