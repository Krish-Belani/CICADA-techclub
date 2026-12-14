"use client";
import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  ChartNoAxesCombined,
  Check,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  Gamepad2,
  Megaphone,
  MoveHorizontal,
  Orbit as OrbitIcon,
  Rocket,
  Shuffle,
  Sparkles,
  Terminal,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { defaults, type Item } from "../lib/club";
import Image from "next/image";
import Link from "next/link";
import "./orbit.css";

type Track = {
  choices: [string, string, string];
  summary?: string;
  label: string;
  icon: typeof BrainCircuit;
  prompt: string;
  options: string[];
  answer: number;
  why: string;
};
const tracks: Record<string, Track> = {
  intelligence: {
    choices: ["A prediction tool", "Training models", "Neural networks"],
    label: "AI & ML",
    icon: BrainCircuit,
    prompt: "Which task is an example of classification?",
    options: ["Predict rent", "Detect spam", "Estimate sales"],
    answer: 1,
    why: "Spam filters assign a category to each message. Rent and sales are numbers to predict.",
  },
  build: {
    choices: ["A campus app", "Shipping features", "Web development"],
    label: "Software",
    icon: CodeXml,
    prompt: "Which language styles a web button?",
    options: ["CSS", "HTML", "SQL"],
    answer: 0,
    why: "CSS controls appearance. HTML defines the button and SQL works with data.",
  },
  analytics: {
    choices: ["A visual report", "Finding patterns", "Data storytelling"],
    label: "Analytics",
    icon: ChartNoAxesCombined,
    prompt:
      "One salary is unusually high. Which measure best represents a typical salary?",
    options: ["Mean", "Maximum", "Median"],
    answer: 2,
    why: "The median is the middle value, so a single extreme salary has little effect.",
  },
  coding: {
    choices: ["A faster algorithm", "Solving puzzles", "Contest strategies"],
    label: "Coding",
    icon: Terminal,
    prompt:
      "A sorted list doubles in size. How many extra steps can binary search need?",
    options: ["One", "Two", "Twice as many"],
    answer: 0,
    why: "Each step cuts the search space in half. One extra step cancels the doubling.",
  },
  hackathons: {
    choices: ["A weekend prototype", "Pitching with a team", "Design sprints"],
    label: "Hackathons",
    icon: Rocket,
    prompt: "You have an hour left. What makes the strongest demo?",
    options: ["More features", "One working flow", "A longer pitch"],
    answer: 1,
    why: "One complete flow lets judges see a user solve a real problem in the time available.",
  },
};
// The club can rename its core rooms without changing their chat keys.
const variants: Record<string, Track> = {
  "AI & Data Science": { ...tracks.intelligence, label: "AI & Data" },
  "Game Development": {
    label: "Game Dev",
    icon: Gamepad2,
    summary:
      "Build a playable level, tune the controls and playtest it with other students.",
    choices: ["A playable game", "Designing levels", "Game physics"],
    prompt: "Which setting makes a jumping character fall back to the ground?",
    options: ["Friction", "Gravity", "Camera zoom"],
    answer: 1,
    why: "Gravity pulls the character down, slowing the climb and then accelerating the fall.",
  },
  "PR & Media": {
    label: "PR & Media",
    icon: Megaphone,
    summary:
      "Plan a launch, interview a team or turn a club event into a photo story.",
    choices: ["A launch campaign", "Telling stories", "Event photography"],
    prompt: "Which headline gives readers the most useful detail?",
    options: ["Big news!", "Don’t miss out", "Robotics demo at 4 PM"],
    answer: 2,
    why: "Naming the event and the time helps readers decide whether they can attend.",
  },
};
function trackFor(d: Item) {
  if (!Object.hasOwn(tracks, d.key)) return undefined;
  return Object.hasOwn(variants, d.title) ? variants[d.title] : tracks[d.key];
}
const questions = [
  "What would you like to make?",
  "What do you enjoy most?",
  "Pick a workshop",
];

const wrap = (n: number, count: number) => ((n % count) + count) % count;
const pad = (n: number) => String(n).padStart(2, "0");
const shortest = (diff: number, count: number) =>
  wrap(diff + Math.floor(count / 2), count) - Math.floor(count / 2);

type Drag = {
  pointer: number;
  x: number;
  y: number;
  centerX: number;
  centerY: number;
  angle: number;
  horizontal: boolean;
  steps: number;
  moving: boolean;
};
function MapWheel({
  divisions,
  turn,
  onStep,
  solved,
  shuffle,
}: {
  divisions: Item[];
  turn: number;
  onStep: (step: number) => void;
  solved: Set<string>;
  shuffle: () => void;
}) {
  const orbit = useRef<HTMLDivElement>(null);
  const gesture = useRef<Drag | null>(null);
  const [twist, rotate] = useState<number | null>(null);
  const count = divisions.length,
    active = wrap(turn, count);
  // Use a rolling five-slot window for clubs with additional divisions.
  const slots = count > 6 ? 5 : count,
    stepAngle = 360 / slots;
  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const centerX = box.left + box.width / 2,
      centerY = box.top + box.height / 2;
    const mx = e.clientX - centerX,
      my = e.clientY - centerY;
    gesture.current = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      centerX,
      centerY,
      angle: Math.atan2(my, mx),
      horizontal:
        e.pointerType === "touch" || Math.hypot(mx, my) < box.width * 0.23,
      steps: 0,
      moving: false,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    if (e.pointerType === "mouse" && e.buttons === 0) {
      end(e, true);
      return;
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moving) {
      if ((drag.horizontal ? Math.abs(dx) : Math.hypot(dx, dy)) < 7) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.moving = true;
    }
    if (drag.horizontal) {
      drag.steps = -dx / (e.currentTarget.clientWidth * 0.26);
    } else {
      const angle = Math.atan2(
        e.clientY - drag.centerY,
        e.clientX - drag.centerX,
      );
      const delta = drag.angle - angle;
      drag.steps +=
        (Math.atan2(Math.sin(delta), Math.cos(delta)) * slots) / (2 * Math.PI);
      drag.angle = angle;
    }
    rotate(drag.steps);
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const drag = gesture.current;
    if (drag?.pointer !== e.pointerId) return;
    gesture.current = null;
    rotate(null);
    if (!drag.moving || cancel) return;
    const amount =
      Math.sign(drag.steps) * Math.floor(Math.abs(drag.steps) + 0.68);
    if (amount) onStep(amount);
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const change: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: 1,
      ArrowUp: -1,
      Home: -active,
      End: count - 1 - active,
    };
    if (!Object.hasOwn(change, e.key) || e.altKey || e.ctrlKey || e.metaKey)
      return;
    e.preventDefault();
    onStep(change[e.key]);
    requestAnimationFrame(() =>
      orbit.current
        ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        ?.focus({ preventScroll: true }),
    );
  }
  const nodes =
    count > 6
      ? Array.from({ length: 5 }, (_, i) => turn + i - 2)
      : divisions.map((_, i) => i);
  return (
    <div className="orbitScene">
      <div
        className="orbitMap"
        ref={orbit}
        role="group"
        aria-label="Division orbit"
        aria-describedby="orbitHelp"
        onKeyDown={keys}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) end(e, true);
        }}
        data-spinning={twist !== null || undefined}
        style={
          {
            "--rotation": (turn + (twist ?? 0)) * stepAngle + "deg",
          } as CSSProperties
        }
      >
        <div className="orbitArt" aria-hidden>
          <Image
            className="orbitStars"
            src="/orbit-stars.webp"
            width={1600}
            height={1340}
            unoptimized
            alt=""
            draggable={false}
          />
          <Image
            className="orbitWorld"
            src="/orbit-planet.webp"
            width={840}
            height={840}
            unoptimized
            alt=""
            draggable={false}
          />
        </div>
        <svg
          className="orbitRails"
          viewBox="0 0 620 500"
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="orbitLight" x1="0" y1="0" x2="1" y2="0">
              <stop stopColor="#73caff" stopOpacity=".15" />
              <stop offset=".67" stopColor="#73caff" stopOpacity=".62" />
              <stop offset="1" stopColor="#ff8658" />
            </linearGradient>
          </defs>
          <ellipse
            cx="310"
            cy="250"
            rx="285"
            ry="220"
            stroke="#80c4f53d"
            strokeDasharray="2 7"
          />
          <ellipse
            cx="310"
            cy="250"
            rx="232.5"
            ry="178"
            stroke="url(#orbitLight)"
            strokeWidth="1.3"
          />
          <ellipse cx="310" cy="250" rx="219" ry="167" stroke="#98cbfa25" />
          <ellipse
            cx="310"
            cy="250"
            rx="232.5"
            ry="178"
            pathLength={100}
            stroke="#b2e5ff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray=".14 39 .1 23 .15 37.61"
            className="orbitComets"
          />
          {solved.size > 0 && (
            <g
              key={solved.size}
              className="orbitBurst"
              stroke="#ff985c"
              strokeLinecap="round"
            >
              {Array.from({ length: 36 }, (_, i) => (
                <line
                  key={i}
                  x1="406"
                  y1="250"
                  x2={474 + (i % 5) * 17}
                  y2="250"
                  transform={`rotate(${i * 10} 310 250)`}
                  pathLength={100}
                  strokeWidth={i % 3 === 0 ? 2 : 1}
                />
              ))}
            </g>
          )}
        </svg>
        <button
          className="worldButton"
          aria-label="Spin to a random division"
          onClick={shuffle}
          type="button"
        >
          <Shuffle size={21} />
        </button>
        {nodes.map((n) => {
          const index = wrap(n, count),
            division = divisions[index];
          const track = trackFor(division);
          const Icon = track?.icon ?? OrbitIcon;
          const label =
            defaults[index]?.title === division.title ||
            Object.hasOwn(variants, division.title)
              ? track?.label
              : division.title;
          return (
            <button
              className="orbitNode"
              key={division.key}
              type="button"
              aria-pressed={index === active}
              aria-controls="orbitPanel"
              aria-label={division.title}
              title={division.title}
              onClick={() => onStep(shortest(index - active, count))}
              style={{ "--bearing": n * stepAngle + "deg" } as CSSProperties}
            >
              <span className="nodeCore">
                <Icon size={23} strokeWidth={1.75} />
                {solved.has(division.key) && (
                  <span className="nodeDone">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="nodeCaption" aria-hidden>
                {label}
              </span>
            </button>
          );
        })}
      </div>
      <div className="spinBar">
        <span id="orbitHelp">
          <MoveHorizontal size={17} />
          Drag to spin
          <span className="sr-only">
            {" "}
            or use the arrow keys to explore divisions.
          </span>
        </span>
        <button type="button" onClick={shuffle}>
          <Shuffle size={15} />
          Surprise me
        </button>
      </div>
    </div>
  );
}

export function Orbit({
  divisions,
  meet,
}: {
  divisions: Item[];
  meet: (division: Item) => void;
}) {
  const [turn, setTurn] = useState(0),
    [quiz, setQuiz] = useState<number[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const panel = useRef<HTMLDivElement>(null);
  const quizButton = useRef<HTMLButtonElement>(null);
  const count = divisions.length,
    index = wrap(turn, count),
    current = divisions[index];
  const core = divisions.slice(0, defaults.length).map((d) => trackFor(d)!);
  const track = trackFor(current);
  const choice = track?.options.indexOf(answers[current.key]) ?? -1;
  const solved = new Set(
    core.flatMap((track, i) =>
      answers[divisions[i].key] === track.options[track.answer]
        ? [divisions[i].key]
        : [],
    ),
  );
  const total = core.length;
  const q = quiz && questions[quiz.length];
  const allSolved = solved.size === total;
  const matched = quiz?.length === questions.length;
  function step(n: number) {
    setTurn((t) => t + n);
    if (matched) setQuiz(null);
  }
  function shuffle() {
    step(shortest(1 + Math.floor(Math.random() * (count - 1)), count));
  }
  function focusPanel() {
    requestAnimationFrame(() => {
      const target = panel.current?.querySelector("h3");
      target?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "nearest" });
    });
  }
  function choose(i: number) {
    const next = [...(quiz || []), i];
    const pick =
      next.length === questions.length
        ? (next.find((n) => next.filter((v) => v === n).length > 1) ?? next[0])
        : i;
    step(shortest(pick - index, count));
    setQuiz(next);
    focusPanel();
  }
  function toggleQuiz() {
    if (q) {
      setQuiz(null);
      quizButton.current?.focus();
      return;
    }
    setQuiz([]);
    focusPanel();
  }
  function nextChallenge() {
    for (let n = 1; n < count; n++) {
      const next = divisions[wrap(index + n, count)];
      if (trackFor(next) && !solved.has(next.key)) {
        step(n);
        focusPanel();
        return;
      }
    }
  }
  return (
    <>
      <div className="orbitHeading">
        <div>
          <div className="kicker">
            <span />
            Division finder
          </div>
          <h2>
            Find your orbit<em>.</em>
          </h2>
        </div>
        <button
          ref={quizButton}
          type="button"
          className="btn quizStart"
          onClick={toggleQuiz}
          aria-controls="orbitPanel"
          aria-expanded={!!q}
        >
          {q ? <X size={17} /> : <Sparkles size={18} />}
          {q ? "Close quiz" : matched ? "Retake quiz" : "Take the quiz"}
        </button>
      </div>
      <div className="constellation">
        <MapWheel
          divisions={divisions}
          turn={turn}
          onStep={step}
          shuffle={shuffle}
          solved={solved}
        />
        <div className="orbitDetail" ref={panel} id="orbitPanel">
          {q && quiz ? (
            <div className="orbitQuiz" key={quiz.length}>
              <div className="orbitToolbar">
                <small>
                  Question {pad(quiz.length + 1)} / {pad(questions.length)}
                </small>
                <button
                  type="button"
                  className="orbitArrow"
                  onClick={toggleQuiz}
                  aria-label="Cancel quiz"
                >
                  <X size={19} />
                </button>
              </div>
              <div className="quizProgress">
                {questions.map((item, i) => (
                  <i key={item} data-lit={i <= quiz.length} />
                ))}
              </div>
              <h3 tabIndex={-1}>{q}</h3>
              <div className="orbitAnswers">
                {core.map(({ choices, icon: Icon }, i) => {
                  const v = choices[quiz.length];
                  return (
                    <button key={v} type="button" onClick={() => choose(i)}>
                      <Icon size={18} />
                      {v}
                      <ArrowRight size={15} />
                    </button>
                  );
                })}
              </div>
              {quiz.length > 0 && (
                <button
                  type="button"
                  className="link quizBack"
                  onClick={() => {
                    setQuiz(quiz.slice(0, -1));
                    focusPanel();
                  }}
                >
                  <ArrowLeft size={16} />
                  Previous question
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="orbitToolbar">
                <small>
                  {matched ? "Your suggested division" : "Division"}{" "}
                  <span>
                    {pad(index + 1)} <span>/ {pad(count)}</span>
                  </span>
                </small>
                <div>
                  <button
                    className="orbitArrow"
                    aria-label="Previous division"
                    type="button"
                    onClick={() => step(-1)}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    className="orbitArrow"
                    aria-label="Next division"
                    type="button"
                    onClick={() => step(1)}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
              <div className="orbitCopy" key={current.key}>
                <div aria-live="polite" aria-atomic="true">
                  <h3 tabIndex={-1}>{current.title}</h3>
                  <p>
                    {track?.summary &&
                    (!current.text || current.text === defaults[index]?.text)
                      ? track.summary
                      : current.text}
                  </p>
                </div>
                {matched && quiz && (
                  <p className="matchReason">
                    {quiz.filter((n) => n === index).length === 1
                      ? "Your answers span three divisions. Start with the one that fits what you want to make."
                      : "You picked " +
                        new Intl.ListFormat("en").format(
                          quiz.flatMap((n, i) =>
                            n === index
                              ? [core[n].choices[i].toLowerCase()]
                              : [],
                          ),
                        ) +
                        "."}
                  </p>
                )}
                {track && (
                  <div
                    className="orbitTask"
                    data-solved={solved.has(current.key)}
                  >
                    <div className="taskTop">
                      <span>
                        {allSolved ? (
                          <>
                            <Trophy size={15} />
                            Orbit complete
                          </>
                        ) : (
                          <>
                            <Zap size={15} /> Quick challenge
                          </>
                        )}
                      </span>
                      <span>
                        {solved.size} / {total} solved
                      </span>
                    </div>
                    <p>{track.prompt}</p>
                    <div className="taskOptions">
                      {track.options.map((option, i) => (
                        <button
                          type="button"
                          key={option}
                          aria-pressed={choice === i}
                          disabled={solved.has(current.key)}
                          onClick={() =>
                            setAnswers((a) => ({ ...a, [current.key]: option }))
                          }
                        >
                          {choice === i &&
                            (i === track.answer ? (
                              <Check size={15} />
                            ) : (
                              <X size={15} />
                            ))}
                          {option}
                        </button>
                      ))}
                    </div>
                    <div role="status">
                      {choice >= 0 && (
                        <p className="taskFeedback">
                          {choice === track.answer
                            ? (allSolved
                                ? "All challenges solved! "
                                : "Correct! ") + track.why
                            : "Not quite. Try another answer."}
                        </p>
                      )}
                    </div>
                    {allSolved && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setAnswers({});
                          focusPanel();
                        }}
                      >
                        Play again <ArrowRight size={15} />
                      </button>
                    )}
                    {solved.has(current.key) && !allSolved && (
                      <button
                        type="button"
                        className="link"
                        onClick={nextChallenge}
                      >
                        Next challenge <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="actions">
                <button
                  className="btn primary"
                  type="button"
                  onClick={() => meet(current)}
                >
                  Meet the team <ArrowUpRight size={18} />
                </button>
                {current.key === "intelligence" && (
                  <Link href="/divisions/ai" className="link">
                    Open AI lab <ArrowUpRight size={16} />
                  </Link>
                )}
                {divisions.length > 6 && (
                  <select
                    aria-label="Browse divisions"
                    value={index}
                    onChange={(e) =>
                      step(shortest(Number(e.target.value) - index, count))
                    }
                  >
                    {divisions.map((d, i) => (
                      <option key={d.key} value={i}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
