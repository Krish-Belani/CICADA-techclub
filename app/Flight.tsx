"use client";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type * as THREE from "three";

export function Flight() {
  const ref = useRef<HTMLCanvasElement>(null),
    last = useRef(0),
    power = useRef(0),
    audio = useRef<AudioContext | null>(null);
  const [level, display] = useState(0),
    [sound, enable] = useState(false);
  const calm = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    navigator.hardwareConcurrency <= 2;
  function stir() {
    const now = performance.now();
    if (power.current === 4 || now - last.current < 190) return;
    last.current = now;
    power.current = Math.min(4, power.current + 1);
    display(power.current);
    if (!calm()) {
      document
        .querySelector(".hero .copy")
        ?.animate(
          [
            { translate: "0" },
            { translate: "4px -2px" },
            { translate: "-2px 2px" },
            { translate: "0" },
          ],
          { duration: 270 },
        );
    }
    if (sound && audio.current) {
      const a = audio.current,
        t = a.currentTime,
        osc = a.createOscillator(),
        gain = a.createGain();
      osc.type = "triangle";
      osc.frequency.value = 110 + power.current * 35;
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.4);
      gain.gain.value = 0.035;
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start();
      osc.stop(t + 0.45);
    }
  }
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    const timer = setInterval(() => {
      if (power.current && performance.now() - last.current > 4300) {
        power.current = 0;
        display(0);
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const showStill = () => canvas.classList.add("still");
    canvas.classList.remove("still");
    if (calm()) return showStill();
    let clean = () => {},
      closed = false;
    import("three")
      .then((T) => {
        if (closed) return;
        if (!canvas.getContext("webgl2", { alpha: true, antialias: true }))
          return showStill();
        const renderer = new T.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
        });
        const w = innerWidth < 760 ? 600 : 1050;
        renderer.setSize(w, (w * 2) / 3, false);
        let slowFrames = 0;
        const scene = new T.Scene(),
          camera = new T.PerspectiveCamera(35, 1.5, 0.1, 30);
        camera.position.z = 4;
        const body = new T.Group();
        scene.add(body);
        const shell = new T.MeshStandardMaterial({
            color: 0x154569,
            metalness: 0.52,
            roughness: 0.31,
          }),
          dark = new T.MeshStandardMaterial({
            color: 0x06182c,
            metalness: 0.48,
            roughness: 0.32,
          }),
          copper = new T.MeshStandardMaterial({
            color: 0xff7028,
            metalness: 0.46,
            roughness: 0.31,
            emissive: 0x702000,
          }),
          eye = new T.MeshStandardMaterial({
            color: 0xff782b,
            emissive: 0xff590c,
            emissiveIntensity: 0.5,
          }),
          ice = new T.MeshBasicMaterial({ color: 0xa8e5ff });
        const ellipsoid = (
          g: THREE.Group,
          m: THREE.Material,
          x: number,
          y: number,
          z: number,
          a: number,
          b: number,
          c: number,
        ) => {
          const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 20), m);
          mesh.position.set(x, y, z);
          mesh.scale.set(a, b, c);
          g.add(mesh);
          return mesh;
        };
        const vein = (
          g: THREE.Group,
          pts: number[][],
          r: number,
          m: THREE.Material,
        ) => {
          const curve = new T.CatmullRomCurve3(
            pts.map((v) => new T.Vector3(v[0], v[1], v[2] || 0)),
          );
          g.add(new T.Mesh(new T.TubeGeometry(curve, 16, r, 5, false), m));
        };
        scene.add(new T.HemisphereLight(0xffffff, 0x639bdb, 1.4));
        const light = new T.DirectionalLight(0xffe0bb, 3.3);
        light.position.set(-2, 4, 4);
        scene.add(light);
        const edge = new T.DirectionalLight(0x66cfff, 5);
        edge.position.set(3, -2, 1);
        scene.add(edge);
        for (let j = 0; j < 8; j++) {
          const r = 0.195 * (1 - (j / 9) ** 2);
          ellipsoid(body, dark, 0, -0.09 - j * 0.104, 0, r, 0.152, r * 0.85);
          ellipsoid(
            body,
            copper,
            0,
            -0.13 - j * 0.104,
            0,
            r * 0.97,
            0.098,
            r * 0.87,
          );
          ellipsoid(
            body,
            shell,
            0,
            -0.098 - j * 0.104,
            0.014,
            r * 0.97,
            0.098,
            r * 0.88,
          );
        }
        ellipsoid(body, dark, 0, 0.14, 0.04, 0.258, 0.32, 0.175);
        ellipsoid(body, copper, 0, 0.31, 0.038, 0.26, 0.187, 0.178);
        ellipsoid(body, shell, 0, 0.28, 0.065, 0.243, 0.169, 0.177);
        const head = new T.Group();
        head.position.y = 0.5;
        body.add(head);
        ellipsoid(head, dark, 0, 0, 0.064, 0.267, 0.145, 0.161);
        ellipsoid(head, shell, 0, 0.056, 0.105, 0.16, 0.102, 0.123);
        const wings: THREE.Group[] = [];
        for (const side of [-1, 1]) {
          const eyeBall = ellipsoid(
            head,
            eye,
            side * 0.204,
            0.037,
            0.13,
            0.089,
            0.106,
            0.089,
          );
          eyeBall.rotation.z = -side * 0.45;
          ellipsoid(head, ice, side * 0.21, 0.08, 0.207, 0.018, 0.015, 0.012);
          vein(
            head,
            [
              [side * 0.1, 0.08, 0.1],
              [side * 0.164, 0.23, 0.14],
              [side * 0.25, 0.27, 0.12],
            ],
            0.008,
            copper,
          );
          vein(
            body,
            [
              [side * 0.096, 0.438, 0.19],
              [side * 0.155, 0.265, 0.211],
              [side * 0.07, 0.06, 0.214],
              [0, -0.063, 0.194],
            ],
            0.018,
            copper,
          );
          for (let j = 0; j < 3; j++) {
            const y = 0.34 - j * 0.2;
            vein(
              body,
              [
                [side * 0.13, y, -0.08],
                [side * 0.31, y + 0.055, -0.1],
                [side * 0.45, y + 0.16 - j * 0.21, -0.14],
                [side * 0.53, y + 0.17 - j * 0.27, -0.12],
              ],
              0.018,
              copper,
            );
          }
          for (const back of [true, false]) {
            const wing = new T.Group();
            body.add(wing);
            wings.push(wing);
            wing.position.set(side * 0.15, back ? 0.08 : 0.26, 0.04);
            wing.scale.x = side;
            if (back) {
              wing.scale.multiplyScalar(0.74);
              wing.rotation.z = -0.46;
              wing.position.z = -0.03;
            }
            const geo = new T.Shape();
            geo.moveTo(0, 0);
            geo.bezierCurveTo(0.43, 0.14, 1.26, 0.34, 1.49, 0.12);
            geo.bezierCurveTo(1.67, -0.11, 1.21, -0.45, 0.63, -0.315);
            geo.quadraticCurveTo(0.25, -0.24, 0, 0);
            const membrane = new T.Mesh(
              new T.ShapeGeometry(geo, 24),
              new T.MeshPhysicalMaterial({
                color: back ? 0x1982ae : 0x4599c1,
                side: T.DoubleSide,
                transparent: true,
                opacity: back ? 0.27 : 0.39,
                metalness: 0.52,
                roughness: 0.3,
                depthWrite: false,
              }),
            );
            wing.add(membrane);
            const line = new T.Line(
              new T.BufferGeometry().setFromPoints(geo.getPoints(60)),
              new T.LineBasicMaterial({ color: 0xb6e9ff }),
            );
            wing.add(line);
            vein(
              wing,
              [
                [0, 0],
                [0.47, 0.131],
                [1, 0.214],
                [1.34, 0.194],
                [1.489, 0.12],
              ],
              0.013,
              copper,
            );
            vein(
              wing,
              [
                [0.02, 0],
                [0.5, -0.045],
                [0.95, 0.03],
                [1.5, 0.098],
              ],
              0.007,
              ice,
            );
            vein(
              wing,
              [
                [0, 0],
                [0.35, -0.16],
                [0.86, -0.19],
                [1.38, -0.13],
              ],
              0.007,
              ice,
            );
            for (let i = 0; i < 6; i++) {
              const x = 0.35 + i * 0.17;
              vein(
                wing,
                [
                  [x - 0.19, -0.02],
                  [x, -0.17],
                  [x + 0.13, -0.31 + 0.028 * (i - 2) ** 2],
                ],
                0.004,
                ice,
              );
              vein(
                wing,
                [
                  [x, 0.005],
                  [x + 0.085, 0.13 + 0.016 * Math.min(i, 4)],
                ],
                0.004,
                copper,
              );
            }
          }
        }
        const dust = new Float32Array(270 * 3);
        for (let i = 0; i < dust.length; i += 3) {
          const a = Math.random() * 6.28,
            r = 0.5 + Math.random();
          dust[i] = Math.cos(a) * r;
          dust[i + 1] = Math.sin(a) * r;
          dust[i + 2] = Math.random() * 0.6;
        }
        const sparks = new T.Points(
          new T.BufferGeometry().setAttribute(
            "position",
            new T.BufferAttribute(dust, 3),
          ),
          new T.PointsMaterial({
            size: 0.016,
            color: 0xff862e,
            transparent: true,
          }),
        );
        scene.add(sparks);
        let tx = innerWidth * 0.7,
          ty = innerHeight * 0.5,
          dx = 0,
          dy = 0,
          frame = 0,
          prev = 0,
          visible = true;
        const move = (e: PointerEvent) => {
          tx = e.clientX;
          ty = e.clientY;
        };
        const obs = new IntersectionObserver(
          ([e]) => (visible = e.isIntersecting),
        );
        obs.observe(canvas.parentElement!);
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerdown", move);
        function tick(t: number) {
          frame = requestAnimationFrame(tick);
          if (
            !visible ||
            document.hidden ||
            t - prev < 15 ||
            (prev && document.documentElement.hasAttribute("data-intro"))
          )
            return;
          if (prev && t - prev > 75 && ++slowFrames === 6)
            renderer.setSize(540, 360, false);
          prev = t;
          const age = (t - last.current) / 1000,
            level = power.current,
            energy = level * Math.min(1, Math.max(0, 4.2 - age)),
            flight =
              level === 4
                ? Math.min(1, Math.max(0, age * 3), Math.max(0, 4.15 - age))
                : 0;
          const b = canvas!.parentElement!.getBoundingClientRect();
          dx += ((tx - b.left - b.width / 2) * flight - dx) * 0.075;
          dy += ((ty - b.top - b.height / 2) * flight - dy) * 0.075;
          canvas!.style.transform =
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            (1 - 0.7 * flight) +
            ")";
          body.position.set(
            Math.sin(t * 0.072) * energy * 0.009,
            0.04 * Math.sin(t * 0.0018) + Math.cos(t * 0.091) * energy * 0.008,
            0,
          );
          body.rotation.z = -0.43 + 0.05 * Math.sin(t * 0.001) + flight * 0.42;
          body.rotation.x = 0.26 + 0.09 * Math.sin(t * 0.0014);
          head.rotation.y = Math.max(
            -0.5,
            Math.min(0.5, (tx - b.left - b.width / 2) / 500),
          );
          head.rotation.x = (ty / innerHeight - 0.5) * 0.6;
          eye.emissive.setRGB(1, Math.max(0, 0.16 - energy * 0.14), 0.003);
          eye.emissiveIntensity = 0.62 + energy * 0.38;
          wings.forEach(
            (w, i) =>
              (w.rotation.y =
                (i < 2 ? 1 : -1) *
                (0.22 +
                  (ty / innerHeight - 0.5) * 0.26 +
                  (i < 2 ? 1 : -1) * head.rotation.y * 0.24 +
                  (0.14 + energy * 0.105) *
                    Math.sin(t * (level ? 0.034 : 0.0026) + (i % 2) * 0.4))),
          );
          sparks.visible = level > 0 && age < 0.85;
          sparks.scale.setScalar(0.1 + age * 1.55);
          sparks.material.opacity = 1 - age / 0.85;
          renderer.render(scene, camera);
          canvas!.parentElement?.classList.add("rendered");
        }
        frame = requestAnimationFrame(tick);
        clean = () => {
          cancelAnimationFrame(frame);
          obs.disconnect();
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerdown", move);
          scene.traverse((o) => {
            if (
              o instanceof T.Mesh ||
              o instanceof T.Line ||
              o instanceof T.Points
            ) {
              o.geometry.dispose();
              o.material.dispose();
            }
          });
          renderer.dispose();
          canvas.style.transform = "";
          canvas.parentElement?.classList.remove("rendered");
        };
      })
      .catch(() => {
        if (!closed) showStill();
      });
    return () => {
      closed = true;
      clean();
    };
  }, []);
  return (
    <>
      <canvas className="flight" ref={ref} aria-hidden />
      <button className="bugHit" onClick={stir} aria-label="Wake the cicada" />
      <div className="bugTools">
        <button
          aria-label="Buzz sound"
          aria-pressed={sound}
          onClick={() => {
            if (!sound) {
              audio.current ??= new AudioContext();
              void audio.current.resume();
            }
            enable(!sound);
          }}
        >
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <span
          role="meter"
          aria-label="Anger"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={level}
        >
          {[1, 2, 3, 4].map((i) => (
            <i key={i} className={i <= level ? "hot" : ""} />
          ))}
        </span>
        <small>
          {["Tap to wake", "Alert", "Irritated", "Angry", "Maximum"][level]}
        </small>
      </div>
    </>
  );
}

export function Wake() {
  return (
    <svg
      viewBox="0 0 1440 350"
      preserveAspectRatio="none"
      className="wake"
      aria-hidden
    >
      <defs>
        <linearGradient id="sea">
          <stop stopColor="#6cbde0" />
          <stop offset=".52" stopColor="#115586" />
          <stop offset="1" stopColor="#70ceff" />
        </linearGradient>
      </defs>
      {Array.from({ length: 42 }, (_, i) => (
        <path
          key={i}
          d={`M-80 ${50 + i * 4} C280 ${20 + i * 8} 373 ${345 - i * 5} 800 ${198 + i * 2} S1280 ${62 + i * 7} 1550 ${32 + i * 2}`}
          stroke="url(#sea)"
          strokeWidth=".85"
          strokeDasharray={i % 9 ? "1.4 6" : "1.2 2.8"}
          fill="none"
          opacity={0.46 - i * 0.008}
        />
      ))}
    </svg>
  );
}
