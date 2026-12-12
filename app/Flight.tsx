"use client";
import { useEffect, useRef } from "react";

// An elliptical abdomen and four veined wings, sampled in local coordinates.
// Each particle rises from the wake to its own point on the cicada.
export function Flight({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (
      !canvas ||
      paused ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let dispose = () => {},
      closed = false;
    import("three").then((T) => {
      if (closed || !canvas.getContext("webgl2", { alpha: true })) return;
      const renderer = new T.WebGLRenderer({ canvas, alpha: true });
      const scene = new T.Scene(),
        camera = new T.PerspectiveCamera(37, 1.5, 0.1, 20);
      camera.position.z = 3;
      const group = new T.Group();
      group.rotation.z = -0.66;
      scene.add(group);
      const geometry = new T.BufferGeometry(),
        colors = [],
        points = [],
        seeds = [];
      const random = Math.random;
      for (let i = 0; i < 5000; i++) {
        const side = random() > 0.5 ? 1 : -1,
          t = random(),
          theta = random() * Math.PI * 2;
        let x, y, z;
        const wing = i < 3000,
          front = i < 1920;
        if (wing) {
          const width = (front ? 0.23 : 0.16) * Math.sin(Math.PI * t) ** 0.62;
          x = side * (0.09 + t * (front ? 1.33 : 0.94));
          y =
            (front ? 0.21 : 0.09) -
            t * (front ? 0.38 : 0.65) +
            width * Math.cos(theta);
          z = 0.08 + 0.18 * t + 0.025 * Math.sin(theta);
        } else {
          const radius =
            0.195 * Math.sin(Math.PI * t) ** 0.66 * (0.7 + 0.4 * t);
          x = radius * Math.cos(theta);
          z = radius * Math.sin(theta);
          y = t * 1.45 - 0.89;
        }
        points.push(x, y, z);
        seeds.push(random());
        colors.push(...(wing && i % 3 ? [0.38, 0.67, 0.9] : [1, 0.32, 0.065]));
      }
      geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(points, 3),
      );
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geometry.setAttribute("seed", new T.Float32BufferAttribute(seeds, 1));
      const material = new T.ShaderMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { time: { value: 0 } },
        vertexShader: `
 uniform float time; attribute float seed; varying vec4 tint;
 void main(){
 float intro=1.-smoothstep(0.,1.6,time-seed*.65);
 vec3 p=position;
 float r=seed*139.;
 p.x+=sin(r+time*.4)*(.024+intro*1.7);
 p.y-=intro*(seed*1.9+.4);
 p.z+=cos(r)*intro+.055*sin(time*2.+seed)*abs(p.x);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=1.+seed*2.1;
 tint=vec4(color,(.18+.52*intro)*(.57+.43*sin(time*1.6+r)));
 }`,
        fragmentShader: `varying vec4 tint; void main(){if(distance(gl_PointCoord,vec2(.5))>.5)discard;gl_FragColor=tint;}`,
      });
      group.add(new T.Points(geometry, material));
      renderer.setSize(1350, 900, false);
      let frame = 0,
        last = 0,
        tx = 0,
        ty = 0,
        visible = true;
      const start = performance.now();
      function move(e: PointerEvent) {
        tx = (e.clientX / innerWidth - 0.5) * 0.26;
        ty = (e.clientY / innerHeight - 0.5) * 0.2;
      }
      function tick(t: number) {
        frame = requestAnimationFrame(tick);
        if (!visible || t - last < 32) return;
        last = t;
        material.uniforms.time.value = (t - start) / 1000;
        group.rotation.y += (tx - group.rotation.y) * 0.06;
        group.rotation.x += (ty - group.rotation.x) * 0.06;
        renderer.render(scene, camera);
      }
      const observer = new IntersectionObserver(
        ([e]) => (visible = e.isIntersecting),
      );
      observer.observe(canvas);
      window.addEventListener("pointermove", move);
      frame = requestAnimationFrame(tick);
      dispose = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", move);
        observer.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.clear();
        renderer.dispose();
      };
    });
    return () => {
      closed = true;
      dispose();
    };
  }, [paused]);
  return <canvas className="flight" ref={ref} aria-hidden />;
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
