import { useState, useEffect, useRef } from "react";
import { Pad, SketchView } from "./Pad";
import { api, type Props, type Lines } from "./types";
import { request } from "../../../lib/club";
export const stages = [
  [
    "Feed It",
    "Give the Swarm a new example of campus life.",
    "Pick the shortest bar. Sketch the object in 20 seconds, then decide whether to share it.",
    "Which category will benefit most from your next drawing?",
    "Every sketch adds an example. If one category dominates, a model can score well by ignoring the others.",
    "from collections import Counter\nprint(Counter(labels))",
  ],
  [
    "Label Court",
    "Decide whether the sketch belongs under its label.",
    "Look at the shape before reading other opinions. Vote on the label, then explain your reasoning in a split case.",
    "Will other reviewers agree with you?",
    "Two matching votes settle a label. A tie goes to court for another independent vote. Wrong labels teach the model the wrong association.",
    "from collections import Counter\nprint(Counter(votes).most_common())",
  ],
  [
    "Open the Brain",
    "Watch a neural network learn the marks that distinguish your classes.",
    "Record two shapes under separate labels. Train, then draw a fresh example and predict it.",
    "Will more epochs help on new examples?",
    "Each pass adjusts connections to reduce error. More passes can also memorise the training set. Erasing one pixel at a time shows which marks matter to this prediction.",
    "from tensorflow import keras\nmodel = keras.Sequential([keras.Input((256,)), keras.layers.Dense(24, activation='relu'), keras.layers.Dense(len(labels), activation='softmax')])\nmodel.compile('adam','sparse_categorical_crossentropy')\nmodel.fit(x, y, epochs=16)",
  ],
  [
    "Stranger Test",
    "Find out whether your model understands a friend’s drawing style.",
    "Draw two objects, train, then hand the pad to a friend for a new version. Add variety and retrain.",
    "Which object will a friend draw differently?",
    "Unfamiliar angles, sizes or strokes can confuse a model trained on one style. Keep a fresh test after adding examples.",
    "prediction = model.predict(friend_images).argmax(axis=1)\nprint((prediction == friend_labels).mean())",
  ],
  [
    "Sabotage",
    "Take turns as red and blue teams on one private copy.",
    "Pick a target, change a few labels and train. Pass the device to a partner to inspect the matrix.",
    "Which class will gain false matches?",
    "Off-diagonal cells count mistakes. One error alone cannot prove why the model failed. Reset to discard this copy.",
    "from sklearn.metrics import confusion_matrix\nprint(confusion_matrix(actual, predicted))",
  ],
  [
    "Magic Wand",
    "Teach a forest three spells using the movement of your hand.",
    "Trace a line for Dawn, a loop for Rain and a zigzag for Fireflies. Train and cast a new spell.",
    "Which two spells might look alike to the model?",
    "The network sees 24 positions along your trace. Starting position and scale are removed. The direction and shape remain.",
    "import numpy as np\npath = np.asarray(trace)\nprint(path - path[0])",
  ],
];
export function Guide({ stage }: { stage: number }) {
  const [left, set] = useState(0),
    [guess, write] = useState("");
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => set(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <details className="guideSM">
      <summary>30-second guide · Predict before you run</summary>
      <p>{stages[stage][2]}</p>
      <label>
        {stages[stage][3]}
        <input
          placeholder="Your prediction, kept on this device"
          value={guess}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <button onClick={() => set(30)}>
        {left ? left + "s · restart" : "Start 30s practice"}
      </button>
    </details>
  );
}
export function Quiz({ stage, props }: { stage: number; props: Props }) {
  const { info, desk, run, refresh } = props,
    [answers, set] = useState([-1, -1, -1]),
    [score, mark] = useState<boolean[]>([]);
  const questions = info.quizzes[stage];
  return (
    <div className="learnSM">
      <h3>What just happened?</h3>
      <p>{stages[stage][4]}</p>
      <details>
        <summary>Python example</summary>
        <pre>{stages[stage][5]}</pre>
      </details>
      {questions && (
        <details>
          <summary>
            Three-question quiz ·{" "}
            {desk?.passed.includes(stage)
              ? "Badge earned"
              : desk
                ? "15 XP"
                : "Practice"}
          </summary>
          {questions.map((q, i) => (
            <fieldset key={i}>
              <legend>
                {q[0]}{" "}
                {score.length ? (score[i] ? "✓ Correct" : "· Try again") : ""}
              </legend>
              <div className="rowSM">
                {q.slice(1).map((v, j) => (
                  <button
                    key={j}
                    aria-pressed={answers[i] === j}
                    onClick={() => {
                      mark([]);
                      set(answers.map((a, k) => (k === i ? j : a)));
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
          <button
            disabled={answers.includes(-1)}
            onClick={() =>
              run(async () => {
                const res = desk
                  ? await api("quiz", { stage, answers })
                  : await request({
                      action: "swarmInfo",
                      op: "tryQuiz",
                      stage,
                      answers,
                    });
                mark(res.correct);
                if (desk && res.correct.every(Boolean)) await refresh();
              })
            }
          >
            Check answers
          </button>
          <p role="status">
            {score.length > 0 &&
              score.filter(Boolean).length + " / 3 correct. "}
            {desk?.passed.includes(stage) &&
              "Your cicada molted. Badge earned."}
          </p>
        </details>
      )}
    </div>
  );
}
export function Feed({ info, desk, run, refresh }: Props) {
  const [label, choose] = useState(info.labels[0]),
    [lines, change] = useState<Lines>([]),
    [left, set] = useState(20),
    [ok, consent] = useState(false),
    end = useRef(0);
  useEffect(() => {
    const t = setInterval(() => {
      if (end.current)
        set(Math.max(0, Math.ceil((end.current - Date.now()) / 1000)));
    }, 150);
    return () => clearInterval(t);
  }, []);
  const reset = () => {
    change([]);
    set(20);
    end.current = 0;
    consent(false);
  };
  const max = Math.max(1, ...info.counts.map((r) => r.total));
  return (
    <div className="splitSM">
      <div>
        <div className="rowSM">
          <h3>Draw {label}</h3>
          <small>{left ? left + "s" : "Time’s up"}</small>
        </div>
        <Pad
          lines={lines}
          change={change}
          disabled={!left}
          start={() => {
            if (!end.current) end.current = Date.now() + 20000;
          }}
        />
        <p>
          The first stroke starts the clock. Draw objects or scenes only. Leave
          out names, faces and signatures.
        </p>
        {desk ? (
          <label className="consentSM">
            <input
              type="checkbox"
              checked={ok}
              onChange={(e) => consent(e.target.checked)}
            />{" "}
            I agree to anonymous member review and use of my sketch in shared
            models and public training data. I can remove it from future
            versions.
          </label>
        ) : (
          <p>Practice freely. Sign in to contribute.</p>
        )}
        <div className="rowSM">
          {desk && (
            <button
              className="hotSM"
              disabled={!ok || !lines.length}
              onClick={() =>
                run(async () => {
                  await api("submit", { label, lines, consent: ok });
                  reset();
                  await refresh();
                }, "Sketch sent to Label Court.")
              }
            >
              Share drawing
            </button>
          )}
          <button onClick={reset}>New sketch</button>
        </div>
      </div>
      <div>
        <small>Class balance · submissions</small>
        <h3>Who needs more data?</h3>
        <p>
          Select a prompt. The bar shows submissions relative to the largest
          category.
        </p>
        {info.counts.map((c) => (
          <button
            disabled={!!lines.length || left < 20}
            key={c.label}
            className="barSM"
            aria-pressed={label === c.label}
            onClick={() => {
              reset();
              choose(c.label);
            }}
          >
            <span>
              {c.label} <b>{c.total}</b>
            </span>
            <i>
              <i style={{ width: (c.total / max) * 100 + "%" }} />
            </i>
            <span>{c.accepted} approved · goal 50</span>
          </button>
        ))}
        {desk && (
          <details>
            <summary>My drawings · {desk.mine.length}</summary>
            {desk.mine.map((s) => (
              <div className="miniSM" key={s.key}>
                <SketchView lines={s.lines} />
                <span>
                  {s.label} · {s.state}
                </span>
                <button
                  onClick={() =>
                    run(async () => {
                      await api("delete", { key: s.key });
                      await refresh();
                    }, "Removed from future training.")
                  }
                >
                  Delete
                </button>
              </div>
            ))}
          </details>
        )}
      </div>
    </div>
  );
}
export function Court({ desk, refresh, run }: Props) {
  const [note, write] = useState(""),
    [skip, jump] = useState(0),
    [practice, answer] = useState("");
  const items = desk?.queue ?? [],
    x = items[skip % items.length];
  if (!x)
    return (
      <div className="splitSM">
        <div>
          <SketchView
            lines={[
              [
                36, 132, 57, 94, 94, 71, 133, 66, 171, 73, 201, 99, 217, 132,
                36, 132,
              ],
              [127, 68, 127, 182, 138, 194, 153, 187],
            ]}
          />
        </div>
        <div>
          <small>Practice only · Umbrella</small>
          <h3>Does this label fit?</h3>
          <div className="rowSM">
            <button
              onClick={() => answer("The canopy and handle support the label.")}
            >
              Yes
            </button>
            <button
              onClick={() =>
                answer("Look for the curved handle. Reviewers can disagree.")
              }
            >
              No
            </button>
          </div>
          <p>{practice}</p>
          <p>
            {desk
              ? "No more cases. Check back after others contribute."
              : "Sign in to review real submissions."}
          </p>
        </div>
      </div>
    );
  return (
    <div className="splitSM">
      <div>
        <SketchView lines={x.lines} />
      </div>
      <div>
        <small>
          {x.state === "Split"
            ? "Split verdict · Label Court"
            : "Independent review"}
        </small>
        <h3>Does this show {x.label}?</h3>
        <p>Judge the label, not the artwork.</p>
        {x.state === "Split" &&
          x.comments?.map((n, j) => <blockquote key={j}>{n}</blockquote>)}
        {x.voted ? (
          <p>Your vote is in. Waiting for another reviewer.</p>
        ) : (
          <>
            <input
              placeholder="Reason (optional, no personal details)"
              aria-label="Reason"
              value={note}
              maxLength={180}
              onChange={(e) => write(e.target.value)}
            />
            <div className="rowSM">
              {[true, false].map((yes) => (
                <button
                  key={String(yes)}
                  onClick={() =>
                    run(async () => {
                      await api("vote", { key: x.key, yes, note });
                      write("");
                      jump(0);
                      await refresh();
                    }, "Vote recorded.")
                  }
                >
                  {yes ? "Matches" : "Wrong label"}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="rowSM">
          {items.length > 1 && (
            <button
              onClick={() => {
                jump(skip + 1);
                write("");
              }}
            >
              Skip
            </button>
          )}
          <button
            onClick={() =>
              run(async () => {
                await api("report", { key: x.key });
                await refresh();
              }, "Hidden for review.")
            }
          >
            Report & hide
          </button>
        </div>
      </div>
    </div>
  );
}
