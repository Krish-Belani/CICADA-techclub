import { useRef, useState, type PointerEvent } from "react";
import type { Lines } from "./types";
export function Ink({ lines }: { lines: Lines }) {
  return (
    <>
      {lines.map((l, i) => (
        <polyline
          key={i}
          points={l.join(" ")}
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </>
  );
}
export function SketchView({ lines }: { lines: Lines }) {
  return (
    <svg
      className="sketchSM"
      viewBox="0 0 256 256"
      role="img"
      aria-label="Anonymous sketch"
    >
      <Ink lines={lines} />
    </svg>
  );
}
export function Pad({
  lines,
  change,
  disabled = false,
  one = false,
  start,
}: {
  lines: Lines;
  change: (v: Lines) => void;
  disabled?: boolean;
  one?: boolean;
  start?: () => void;
}) {
  const drawing = useRef<number | null>(null),
    current = useRef<Lines>([]),
    [cursor, move] = useState([128, 128]),
    [down, pen] = useState(false);
  function point(e: PointerEvent<SVGSVGElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top].map((n) =>
      Math.max(0, Math.min(255, Math.round((n * 256) / b.width))),
    );
  }
  function add(xy: number[], first = false) {
    let a = first ? (one ? [] : lines) : current.current;
    if (first) a = [...a, xy];
    else {
      const last = a.at(-1);
      if (!last || Math.hypot(xy[0] - last.at(-2)!, xy[1] - last.at(-1)!) < 2)
        return;
      a = [...a.slice(0, -1), [...last, ...xy]];
    }
    if (a.length > 32 || a.flat().length > 2400) return;
    current.current = a;
    change(a);
  }
  return (
    <div className="padSM">
      <svg
        viewBox="0 0 256 256"
        tabIndex={0}
        role="application"
        aria-label="Drawing pad. Space toggles the pen, arrows move it."
        onPointerDown={(e) => {
          if (disabled || !e.isPrimary || e.button !== 0) return;
          start?.();
          drawing.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          add(point(e), true);
        }}
        onPointerMove={(e) => {
          if (!disabled && drawing.current === e.pointerId) add(point(e));
        }}
        onLostPointerCapture={() => (drawing.current = null)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === " ") {
            e.preventDefault();
            if (!down) {
              start?.();
              add(cursor, true);
            }
            pen(!down);
            return;
          }
          const delta: Record<string, number[]> = {
            ArrowUp: [0, -8],
            ArrowLeft: [-8, 0],
            ArrowRight: [8, 0],
            ArrowDown: [0, 8],
          };
          if (!Object.hasOwn(delta, e.key)) return;
          e.preventDefault();
          const next = cursor.map((v, j) =>
            Math.min(255, Math.max(0, v + delta[e.key][j])),
          );
          move(next);
          if (down) add(next);
        }}
      >
        <Ink lines={lines} />
        <circle
          cx={cursor[0]}
          cy={cursor[1]}
          r="5"
          fill={down ? "#ff733e" : "#0682bb"}
        />
      </svg>
      <div className="rowSM">
        <button
          type="button"
          disabled={disabled || !lines.length}
          onClick={() => {
            pen(false);
            change(lines.slice(0, -1));
          }}
        >
          Undo
        </button>
        <button
          type="button"
          disabled={disabled || !lines.length}
          onClick={() => {
            pen(false);
            change([]);
          }}
        >
          Clear
        </button>
        <small>{one ? "One stroke" : "Draw here"}</small>
      </div>
    </div>
  );
}
