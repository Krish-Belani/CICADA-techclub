import { useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
function next(s: string) {
  for (let k = Math.min(3, s.length); k >= 0; k--) {
    const tail = s.slice(s.length - k);
    let left = 0,
      right = 0;
    for (let j = k; j < s.length; j++)
      if (s.slice(j - k, j) === tail) {
        if (s[j] === "L") left++;
        else right++;
      }
    if (left !== right)
      return { guess: left > right ? "L" : "R", left, right, tail };
  }
  return { guess: "L", left: 0, right: 0, tail: "" };
}
export function Hook() {
  const [rounds, play] = useState<
    (ReturnType<typeof next> & { tap: string; hit: boolean })[]
  >([]);
  const s = rounds.map((r) => r.tap).join("");
  const prediction = next(s);
  const done = s.length === 20;
  const score = rounds.filter((r) => r.hit).length;
  const example = [...rounds].reverse().find((r) => r.tail);
  return (
    <div className="hookSM">
      <div className="rowSM">
        <small>Warm-up · {s.length} / 20</small>
        <button aria-label="Restart game" onClick={() => play([])}>
          <RotateCcw size={17} />
        </button>
      </div>
      <h2>{done ? score + " / 20 predicted" : "Can you be random?"}</h2>
      {!done ? (
        <>
          <p>
            Tap left or right 20 times. The cicada guesses before each tap. Keep
            it guessing.
          </p>
          <div className="tapsSM">
            {["L", "R"].map((v, i) => (
              <button
                key={v}
                onClick={() =>
                  play([
                    ...rounds,
                    { ...prediction, tap: v, hit: prediction.guess === v },
                  ])
                }
              >
                {i ? "Right" : <ArrowLeft />}
                {i ? <ArrowRight /> : "Left"}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>
          {score > 10
            ? "The cicada beat chance this round."
            : score === 10
              ? "Exactly the chance average."
              : "You beat the cicada."}{" "}
          It counted what you did after patterns of up to three taps. A tie
          falls back to a shorter pattern, then left.{" "}
          {example &&
            "After " +
              example.tail +
              ", it counted " +
              example.left +
              " left and " +
              example.right +
              " right and chose " +
              example.guess +
              "."}
        </p>
      )}
      <div className="ticksSM" aria-label="Tap history">
        {Array.from({ length: 20 }, (_, i) => (
          <i data-hit={done ? String(rounds[i].hit) : undefined} key={i}>
            {s[i]}
          </i>
        ))}
      </div>
      {done && (
        <div className="rowSM">
          <small>Orange · correct guesses</small>
          <button onClick={() => play([])}>Play again</button>
        </div>
      )}
    </div>
  );
}
export function SwarmArt({ count }: { count: number }) {
  const knots = Array.from({ length: 145 }, (_, i) => {
    const t = i * 2.39996,
      r = Math.sqrt(i / 145);
    return [
      Math.round(r * 151 * Math.cos(t)),
      Math.round(r * 68 * Math.sin(t)),
    ];
  });
  return (
    <svg viewBox="0 0 660 440" aria-hidden="true" className="artSM">
      <defs>
        <radialGradient id="haloSM">
          <stop stopColor="#207594" stopOpacity=".52" />
          <stop offset="1" stopColor="#031526" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wingSM" x2="1" y2="0">
          <stop stopColor="#ff9061" />
          <stop offset=".4" stopColor="#ff6330" />
          <stop offset="1" stopColor="#5ccfff" />
        </linearGradient>
        <g id="netSM">
          <ellipse rx="157" ry="72" stroke="#ff8757" fill="none" opacity=".4" />
          {knots.map(([x, y], i) => (
            <g key={i}>
              <path
                d={knots
                  .slice(0, i)
                  .filter(([a, b]) => Math.hypot(x - a, y - b) < 29)
                  .map(([a, b]) => "M" + x + " " + y + "L" + a + " " + b)
                  .join(" ")}
                stroke={x < 20 ? "#ff7845" : "#88dcff"}
                opacity=".54"
                strokeWidth=".84"
              />
              <circle
                cx={x}
                cy={y}
                r={i % 11 === 0 ? 4 : (i % 3) + 1}
                fill={x < 20 ? "#ff9462" : "#81dfff"}
              />
            </g>
          ))}
        </g>
      </defs>
      <ellipse cx="330" cy="214" rx="325" ry="218" fill="url(#haloSM)" />
      {[101, 148, 192].map((r, i) => (
        <circle
          key={r}
          cx="330"
          cy="214"
          r={r}
          fill="none"
          stroke="#77bcd6"
          opacity=".29"
          strokeDasharray={i === 1 ? "3 8" : "1 5"}
        />
      ))}
      {[1, -1].map((side) => (
        <g key={side} transform={"translate(330 171) scale(" + side + " 1)"}>
          <use
            href="#netSM"
            transform="rotate(55) translate(126 0) scale(.72 .66)"
            opacity=".8"
          />
          <use
            href="#netSM"
            transform="rotate(-16) translate(161 0) scale(.96 .91)"
          />
          <path
            d="M20 -26 Q 52 -93 118 -115 M20 -24 Q75 -78 153 -87"
            fill="none"
            stroke="#ff9163"
            strokeWidth="2"
          />
          <circle cx="30" cy="-22" r="9" fill="#ff7439" />
        </g>
      ))}
      <path
        d="M330 116L360 154L352 232L330 296L308 232L300 154Z"
        fill="#082844"
        stroke="#ff7344"
        strokeWidth="3"
      />
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          transform={
            "translate(330 " +
            (148 + i * 12) +
            ") scale(" +
            (1 - i * 0.056) +
            " 1)"
          }
          d="M-24 0L0 15L24 0"
          fill="none"
          stroke={i < 3 + count ? "#ff743e" : "#72c4e6"}
          strokeWidth="4"
        />
      ))}
      <circle className="heartSM" cx="330" cy="179" r="9" fill="#ff793e" />
    </svg>
  );
}
