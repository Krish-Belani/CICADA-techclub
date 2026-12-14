import { api } from "./types";
import { useEffect, useRef, useState } from "react";
import { Pad } from "./Pad";
import { pixels } from "../../../functions/api/pixels.mjs";
import { pct, type Props, type Lines, type Sample } from "./types";
import type { Stats, Net } from "./ml";

function Grid({ cells, title }: { cells: number[]; title: string }) {
  const max = Math.max(0.00001, ...cells.map(Math.abs));
  return (
    <svg
      aria-label={title}
      role="img"
      viewBox="0 0 16 16"
      className="weightsSM"
    >
      {cells.map((v, i) => (
        <rect
          key={i}
          x={i % 16}
          y={Math.floor(i / 16)}
          width={1}
          height={1}
          fill={v < 0 ? "#62ccff" : "#ff723c"}
          opacity={0.04 + (0.96 * Math.abs(v)) / max}
        />
      ))}
    </svg>
  );
}
function trace(line: number[]) {
  const p = Array.from({ length: line.length / 2 }, (_, i) =>
    line.slice(i * 2, i * 2 + 2),
  );
  const d = [0];
  for (let i = 1; i < p.length; i++)
    d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const length = d.at(-1)!;
  if (length < 30) throw Error("Draw one longer gesture.");
  return Array.from({ length: 24 }, (_, i) => {
    const t = (i / 23) * length,
      j = d.findIndex((v) => v >= t);
    if (j <= 0) return [0, 0];
    return p[j].map(
      (v, k) =>
        (p[j - 1][k] -
          p[0][k] +
          ((v - p[j - 1][k]) * (t - d[j - 1])) / (d[j] - d[j - 1])) /
        length,
    );
  }).flat();
}
function Forest({ spell }: { spell: string }) {
  return (
    <svg
      className="forestSM"
      viewBox="0 0 480 200"
      aria-label={"Night forest · " + spell}
      role="img"
    >
      <defs>
        <linearGradient id="nightSM" x2="0" y2="1">
          <stop stopColor="#030e25" />
          <stop
            offset="1"
            stopColor={spell === "Dawn" ? "#ff723c" : "#175583"}
          />
        </linearGradient>
      </defs>
      <rect width="480" height="200" fill="url(#nightSM)" />
      <circle
        cx="332"
        cy={spell === "Dawn" ? 104 : 58}
        r={spell === "Dawn" ? 52 : 23}
        fill={spell === "Dawn" ? "#ffd697" : "#e8faff"}
      />
      {Array.from({ length: 36 }, (_, i) => (
        <circle
          key={i}
          fill="white"
          opacity=".7"
          cx={(i * 173) % 480}
          cy={(i * 77) % 96}
          r=".9"
        />
      ))}
      {[0, 1, 2].map((j) => (
        <g key={j} fill={["#13416a", "#0a2a4a", "#021224"][j]}>
          {Array.from({ length: 23 }, (_, i) => (
            <path
              key={i}
              transform={
                "translate(" +
                (i * 23 - 12 + j * 7) +
                " " +
                (108 + j * 37 + Math.sin(i * 8 + j) * 23) +
                ") scale(" +
                (0.6 + (i % 5) * 0.12) +
                ")"
              }
              d="M0 -48L-16 -12H-10L-22 13H-15L-29 43H-23V160H23V43H29L15 13H22L10 -12H16Z"
            />
          ))}
        </g>
      ))}
      {spell === "Fireflies" &&
        Array.from({ length: 45 }, (_, i) => (
          <circle
            className="flySM"
            style={{ animationDelay: -i * 0.31 + "s" }}
            key={i}
            cx={(i * 137) % 480}
            cy={80 + ((i * 41) % 116)}
            r={1 + (i % 3)}
            fill="#ffe17e"
          />
        ))}
      {spell === "Rain" &&
        Array.from({ length: 85 }, (_, i) => (
          <path
            className="rainSM"
            style={{ animationDelay: -i * 0.19 + "s" }}
            key={i}
            d={"M" + ((i * 127) % 490) + " " + ((i * 29) % 208) + "l-4 12"}
            stroke="#8cd8ff"
          />
        ))}
    </svg>
  );
}
const spells = ["Dawn", "Rain", "Fireflies"];
function Chart({ logs }: { logs: Stats[] }) {
  const max = Math.max(0.1, ...logs.flatMap((l) => [l.loss, l.val_loss || 0]));
  const path = (k: "loss" | "val_loss") =>
    logs
      .map((s, i) =>
        [(i * 300) / Math.max(1, logs.length - 1), 83 - (s[k] * 78) / max].join(
          ",",
        ),
      )
      .join(" ");
  const last = logs.at(-1)!;
  return (
    <div className="chartSM">
      <small>
        Epoch {logs.length} · loss {last.loss.toFixed(3)} · fit {pct(last.acc)}
      </small>
      <svg viewBox="-3 0 306 88" role="img" aria-label="Loss by epoch">
        <polyline
          points={path("loss")}
          fill="none"
          stroke="#ff7a41"
          strokeWidth="2"
        />
        {last.val_loss != null && (
          <polyline
            points={path("val_loss")}
            fill="none"
            stroke="#79d6ff"
            strokeWidth="2"
          />
        )}
      </svg>
      {last.val_loss != null ? (
        <p>
          Orange · training &nbsp; Blue · validation {last.val_loss.toFixed(3)}{" "}
          ({pct(last.val_acc)} correct).{" "}
          {last.val_loss > logs[0].val_loss && last.loss < logs[0].loss
            ? "Validation loss rose as training loss fell. Watch for overfitting."
            : "Watch for the two lines drifting apart."}
        </p>
      ) : (
        <p>
          Training fit only. Add at least three examples per category to reserve
          one per class for validation.
        </p>
      )}
    </div>
  );
}
type Report = {
  scores: number[];
  heat: number[];
  filters: number[][];
  guess: string;
  correct: boolean;
};
export function Experiment({ stage, props }: { stage: number; props: Props }) {
  const { info, bundle, run, busy, desk } = props;
  const wand = stage === 5,
    attack = stage === 4,
    friend = stage === 3;
  const [shared, setShared] = useState(!wand && !friend && !!bundle);
  const labels = wand ? spells : shared && bundle ? bundle.labels : info.labels;
  const [label, setLabel] = useState(labels[0]),
    [lines, change] = useState<Lines>([]),
    [local, collect] = useState<Sample[]>([]);
  const [trained, ready] = useState<string[]>([]),
    net = useRef<Net | null>(null);
  const [epochs, setEpochs] = useState(wand ? 40 : 16),
    [layers, setLayers] = useState(1),
    [rate, setRate] = useState(0.01),
    [logs, log] = useState<Stats[]>([]);
  const [report, result] = useState<Report>(),
    [matrix, setMatrix] = useState<number[][]>([]),
    [target, choose] = useState(""),
    [reveal, show] = useState(""),
    [budget, limit] = useState(2),
    [base, baseline] = useState<{ guess: string; n: number }>();
  const [history, record] = useState<boolean[]>([]);
  const [at, browse] = useState(0);
  const source = shared && bundle ? bundle.examples : local;
  const preview = source[at % source.length];
  const classes = labels.filter((l) => source.some((s) => s.label === l));
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      net.current?.dispose();
    };
  }, []);
  const input = () => {
    if (lines.flat().length < 6) throw Error("Draw a longer line first.");
    return {
      label,
      image: pixels(lines),
      signal: wand ? trace(lines[0]) : undefined,
    };
  };
  function clearModel() {
    net.current?.dispose();
    net.current = null;
    ready([]);
    log([]);
    result(undefined);
    setMatrix([]);
    show("");
    record([]);
    baseline(undefined);
  }
  function add() {
    const sample = input();
    collect([...local, sample]);
    change([]);
    result(undefined);
    if (wand) setLabel(spells[(spells.indexOf(label) + 1) % 3]);
  }
  async function train() {
    const names = classes;
    if (names.length < (wand ? 3 : 2))
      throw Error(
        wand
          ? "Record all three spells first."
          : "Add examples for two or more categories.",
      );
    clearModel();
    const canHold = names.every(
      (l) => source.filter((r) => r.label === l).length >= 3,
    );
    const val = canHold
      ? names.map((l) => source.find((r) => r.label === l)!)
      : [];
    if (attack && !canHold)
      throw Error(
        "Use three examples per class so the blue team gets an unseen test set.",
      );
    let train = source.filter((v) => !val.includes(v));
    if (attack) {
      if (!names.includes(target))
        throw Error("Red team, select a class to change.");
      const decoy = names[(names.indexOf(target) + 1) % names.length];
      const selected = train.filter((x) => x.label === target).slice(0, budget);
      train = train.map((x) =>
        selected.includes(x) ? { ...x, label: decoy } : x,
      );
    }
    const ml = await import("./ml");
    const model = await ml.fit(
      train,
      names,
      epochs,
      layers,
      rate,
      (s) => log((old) => [...old, s]),
      val,
    );
    if (!alive.current) {
      model.dispose();
      return;
    }
    net.current = model;
    ready(names);
    if (attack) {
      const matrix = names.map(() => names.map(() => 0));
      model
        .infer(val.map((v) => ml.vector(v.image)))
        .forEach((s, j) => matrix[j][ml.top(s)]++);
      setMatrix(matrix);
    }
  }
  async function test() {
    const ml = await import("./ml"),
      x = input(),
      m = net.current!;
    const r = wand
      ? { scores: m.infer([x.signal!])[0], heat: [], filters: [] }
      : ml.inspect(m, x.image);
    const guess = trained[ml.top(r.scores)];
    result({ ...r, guess, correct: guess === label });
    record((h) => [...h, guess === label]);
    if (attack && !base) baseline({ n: lines.length, guess });
  }
  return (
    <div className="splitSM">
      <div>
        {wand && <Forest spell={report?.guess || ""} />}
        {!friend && !wand && bundle && (
          <div className="rowSM">
            <button
              aria-pressed={shared}
              onClick={() => {
                clearModel();
                setLabel(bundle.labels[0]);
                setShared(true);
              }}
            >
              Shared set
            </button>
            <button
              aria-pressed={!shared}
              onClick={() => {
                clearModel();
                setLabel(info.labels[0]);
                setShared(false);
              }}
            >
              Private set
            </button>
          </div>
        )}
        <p>
          {wand
            ? "Trace one distinct shape per spell. On a phone use a finger, on desktop use the mouse."
            : friend
              ? "Use your own sketches first. After training, hand the pad to a friend and choose their intended label before testing."
              : shared
                ? "Using a private copy of the current molt."
                : "Collect a private practice set here. Only you see it."}
        </p>
        <div className="rowSM">
          {labels.map((l) => (
            <button
              key={l}
              aria-pressed={l === label}
              onClick={() => setLabel(l)}
            >
              {l} · {source.filter((r) => r.label === l).length}
            </button>
          ))}
        </div>
        {shared && preview && (
          <details>
            <summary>Inspect anonymous training examples</summary>
            <p>
              {preview.label} · {(at % source.length) + 1} of {source.length}
            </p>
            <Grid
              cells={[...preview.image].flatMap((v) =>
                [1, 2, 4, 8].map((bit) => Number(!!(parseInt(v, 16) & bit))),
              )}
              title="Training drawing"
            />
            <div className="rowSM">
              <button onClick={() => browse(at + 1)}>Next example</button>
              {desk && (
                <button
                  onClick={() =>
                    run(async () => {
                      await api("report", { key: preview.key });
                      clearModel();
                      await props.refresh();
                    }, "Hidden for review.")
                  }
                >
                  Report & hide
                </button>
              )}
            </div>
          </details>
        )}
        <Pad
          lines={lines}
          change={(v) => {
            change(v);
            if (!v.length) baseline(undefined);
          }}
          one={wand}
        />
        <div className="rowSM">
          {!shared && (
            <button onClick={() => run(async () => add())}>
              {friend && trained.length ? "Add variety" : "Record"} · {label}
            </button>
          )}
          {trained.length > 0 && (
            <button className="hotSM" onClick={() => run(test)}>
              {wand ? "Cast spell" : friend ? "Test friend" : "Predict sketch"}
            </button>
          )}
        </div>
        {friend && desk && (
          <button
            onClick={() =>
              collect(
                desk.mine
                  .filter(
                    (r) =>
                      labels.includes(r.label) &&
                      !["Rejected", "Reported"].includes(r.state || ""),
                  )
                  .map((r) => ({ image: pixels(r.lines), label: r.label })),
              )
            }
          >
            Load my contributions
          </button>
        )}
      </div>
      <div>
        {attack && !trained.length && (
          <>
            <h3>Red team</h3>
            <p>
              Change a few labels on this device only. Collect at least three
              sketches for each of two classes.
            </p>
            <select
              value={target}
              aria-label="Target category"
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Choose a target</option>
              {classes.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <label>
              Label changes · up to {budget}
              <input
                type="range"
                min={1}
                max={5}
                value={budget}
                onChange={(e) => limit(+e.target.value)}
              />
            </label>
          </>
        )}
        {!attack && (
          <>
            <label>
              Hidden layers · {layers}
              <input
                type="range"
                min={1}
                max={3}
                value={layers}
                onChange={(e) => setLayers(+e.target.value)}
              />
            </label>
            <label>
              Epochs · {epochs}
              <input
                type="range"
                min={2}
                max={60}
                value={epochs}
                onChange={(e) => setEpochs(+e.target.value)}
              />
            </label>
            <label>
              Learning rate{" "}
              <select value={rate} onChange={(e) => setRate(+e.target.value)}>
                {[0.001, 0.01, 0.05, 0.1].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <div className="rowSM">
          <button className="hotSM" disabled={busy} onClick={() => run(train)}>
            {attack
              ? "Train private copy"
              : trained.length
                ? "Retrain"
                : "Train network"}
          </button>
          {shared && bundle && !attack && (
            <button
              onClick={() =>
                run(async () => {
                  clearModel();
                  const ml = await import("./ml");
                  net.current = await ml.loadModel(
                    bundle.labels,
                    bundle.weights,
                  );
                  ready(bundle.labels);
                })
              }
            >
              Load published model
            </button>
          )}
        </div>
        {trained.length > 0 && (
          <p role="status">
            {wand
              ? "Ready. Draw a fresh gesture to cast a spell."
              : attack
                ? "Hand over to the blue team."
                : "Ready. Draw a new example, then test it."}
          </p>
        )}
        {logs.length > 0 && <Chart logs={logs} />}
        {matrix.length > 0 && (
          <>
            <h3>Blue team</h3>
            <p>
              Rows are real labels. Columns are predictions, in the same order.
              Which class was changed?
            </p>
            <table>
              <thead>
                <tr>
                  <th>Truth</th>
                  {trained.map((l, i) => (
                    <th key={l}>{i + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, j) => (
                  <tr key={j}>
                    <th>
                      {j + 1} · {trained[j]}
                    </th>
                    {row.map((n, k) => (
                      <td
                        key={k}
                        style={{ color: j !== k && n ? "#ff9566" : undefined }}
                      >
                        {n}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="rowSM">
              {trained.map((l) => (
                <button
                  key={l}
                  onClick={() =>
                    show(
                      (target === l ? "Found it! " : "The target was ") +
                        target,
                    )
                  }
                >
                  {l}
                </button>
              ))}
            </div>
            <p>
              {reveal} Try a prediction, then add the fewest strokes you can to
              change it.
            </p>
          </>
        )}
        {report && (
          <div className="resultSM">
            <h3>
              {report.guess} · {pct(Math.max(...report.scores))}
            </h3>
            <p>
              Model confidence for this input.{" "}
              {friend &&
                "The intended label was " +
                  label +
                  ". " +
                  history.filter(Boolean).length +
                  " of " +
                  history.length +
                  " tests matched."}
            </p>
            {trained.map((l, j) => (
              <div key={l}>
                {l}
                <meter min="0" max="1" value={report.scores[j]} />
              </div>
            ))}
            {attack && base && (
              <p>
                {base.guess === report.guess
                  ? "Still " + base.guess
                  : "Changed from " + base.guess}{" "}
                · {Math.max(0, lines.length - base.n)} extra strokes
              </p>
            )}
            {!wand && (
              <>
                <p>
                  Heat map · brighter pixels lowered the winning score most when
                  erased.
                </p>
                <Grid cells={report.heat} title="Pixel occlusion map" />
                <p>
                  Four learned filters · orange weights add, blue weights
                  subtract.
                </p>
                <div className="filtersSM">
                  {report.filters.map((f, j) => (
                    <Grid key={j} cells={f} title={"Unit " + (j + 1)} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
