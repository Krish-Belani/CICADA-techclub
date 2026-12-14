import { useRef, useState, useEffect } from "react";
import { Channel } from "appwrite";
import { client } from "../../../lib/club";
import { pixels } from "../../../functions/api/pixels.mjs";
import {
  api,
  pct,
  type Lines,
  type Props,
  type Settings,
  type Sample,
} from "./types";
import { SketchView } from "./Pad";
type Entry = { alias: string; ms: number };
type Round = {
  now: number;
  key: string;
  start: number;
  end: number;
  entries: number;
  drawing: string;
  labels: string[];
  lines?: Lines;
  board: Entry[];
  answer: string;
  mine: string;
  artist: boolean;
};
function partial(lines: Lines, p: number) {
  let left =
    Math.floor((lines.flat().length / 2) * Math.max(0, Math.min(1, p))) * 2;
  return lines
    .map((l) => {
      const shown = l.slice(0, Math.max(0, left));
      left -= l.length;
      return shown;
    })
    .filter((l) => l.length);
}
export function Race({ desk, bundle, run }: Props) {
  const [r, set] = useState<Round>(),
    [now, clock] = useState(0),
    offset = useRef(0),
    sent = useRef(""),
    [problem, warn] = useState("");
  const lead = desk?.lead;
  const fetchRace = async () => {
    const next: Round = await api("race");
    offset.current = next.now - Date.now();
    clock(next.now);
    set((old) => (old && old.now > next.now ? old : next));
    warn("");
  };
  const closed = r?.key && now >= r.end;
  useEffect(() => {
    if (!desk) return;
    const sync = () =>
      fetchRace().catch(() => warn("Reconnecting to the scoreboard…"));
    void sync();
    const tick = setInterval(() => clock(Date.now() + offset.current), 125);
    const backup = setInterval(sync, 12000);
    const stop = client.subscribe<{ body: string }>(
      Channel.tablesdb("cicada").table("lab_progress").row(),
      (e) => {
        const v = JSON.parse(e.payload.body || "{}");
        if (!v.key) {
          void sync();
          return;
        }
        set((old) => {
          if (!old || old.key !== v.key) return old;
          const board =
            v.entry && !old.board.some((a) => a.alias === v.entry.alias)
              ? [...old.board, v.entry].sort((a, b) => a.ms - b.ms)
              : old.board;
          return { ...old, board, entries: old.entries + 1 };
        });
      },
    );
    return () => {
      clearInterval(tick);
      clearInterval(backup);
      stop();
    };
  }, [desk]);
  useEffect(() => {
    if (closed) {
      const t = setTimeout(
        () => void fetchRace().catch(() => warn("Refresh to see the result.")),
        350,
      );
      return () => clearTimeout(t);
    }
  }, [closed]);
  useEffect(() => {
    if (
      !lead ||
      !r?.lines ||
      !bundle ||
      r.answer ||
      now < r.start + 10000 ||
      now >= r.end ||
      sent.current === r.key ||
      bundle.labels.join() !== r.labels.join()
    )
      return;
    sent.current = r.key;
    const lines = partial(r.lines, 0.5);
    void (async () => {
      const ml = await import("./ml"),
        model = await ml.loadModel(bundle.labels, bundle.weights);
      try {
        const label =
          bundle.labels[ml.top(model.infer([ml.vector(pixels(lines))])[0])];
        await api("guess", { key: r.key, label, machine: true });
      } finally {
        model.dispose();
      }
    })().catch(() => warn("Model entry unavailable for this round."));
  }, [now, r, bundle, lead]);
  if (!desk)
    return (
      <p>
        Sign in to join a workshop. Players watch the projector and answer on
        their phones.
      </p>
    );
  return (
    <div className="splitSM">
      <div>
        <h3>Showdown Night</h3>
        <p>
          {lead
            ? "Project this screen. Start a 20-second round with an approved drawing. Keep this window open for the model’s halfway guess."
            : "Watch the projector. You have one guess. The fastest correct answer wins."}
        </p>
        {lead && !bundle && (
          <p>
            The Swarm is still learning. Only people race until a molt is
            published.
          </p>
        )}
        <div className="rowSM">
          {lead && (
            <button
              className="hotSM"
              disabled={!!r?.key && !closed}
              onClick={() =>
                run(async () => {
                  await api("start");
                  await fetchRace();
                })
              }
            >
              Start round
            </button>
          )}
          <button onClick={() => run(fetchRace)}>Refresh</button>
        </div>
        <p role="status">{problem}</p>
        {r?.key ? (
          <>
            <h3>
              {r.answer
                ? "Answer · " + r.answer
                : now < r.start
                  ? "Starts in " + Math.ceil((r.start - now) / 1000)
                  : Math.max(0, Math.ceil((r.end - now) / 1000)) + "s left"}
            </h3>
            {r.lines && (
              <SketchView lines={partial(r.lines, (now - r.start) / 20000)} />
            )}
            {r.artist ? (
              <p>Spectator round · you drew this one.</p>
            ) : r.mine ? (
              <p>Your guess · {r.mine}</p>
            ) : (
              !lead &&
              !closed && (
                <div className="rowSM">
                  {r.labels.map((label) => (
                    <button
                      key={label}
                      disabled={now < r.start}
                      onClick={() =>
                        run(async () => {
                          await api("guess", { key: r.key, label });
                          await fetchRace();
                        })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )
            )}
            <button
              onClick={() =>
                run(async () => {
                  await api("report", { key: r.drawing });
                  await fetchRace();
                }, "Hidden for review.")
              }
            >
              Report sketch
            </button>
          </>
        ) : (
          <p>Waiting for the host to start.</p>
        )}
      </div>
      <div>
        <small>Live scoreboard · {r?.entries || 0} guesses</small>
        <h3>Fastest correct guesses</h3>
        {r?.board?.map((v, i) => (
          <div key={v.alias} className="scoreSM">
            <span>
              {i + 1}. {v.alias}
            </span>
            <b>{(v.ms / 1000).toFixed(2)}s</b>
          </div>
        ))}
        <p>You are {desk.alias}.</p>
      </div>
    </div>
  );
}
type Candidate = {
  weights: number[][];
  predictions: string[];
  accuracy: number;
  signature: string;
};
export function Lead({ desk, run, refresh, info, busy }: Props) {
  const [draft, edit] = useState<Settings>(desk!.settings!),
    [stage, choose] = useState(0),
    [candidate, set] = useState<Candidate>(),
    [epoch, count] = useState(0);
  const current = info.history.find((v) => v.key === info.active);
  const update = (j: number, k: number, v: string | number) => {
    const copy = structuredClone(draft);
    (copy.quizzes[stage][j] as (string | number)[])[k] = v;
    edit(copy);
  };
  async function train() {
    set(undefined);
    count(0);
    const data: {
      labels: string[];
      train: Sample[];
      test: string[];
      signature: string;
    } = await api("train");
    const ml = await import("./ml");
    const model = await ml.fit(data.train, data.labels, 20, 1, 0.01, () =>
      count((i) => i + 1),
    );
    try {
      const predictions = model
        .infer(data.test.map(ml.vector))
        .map((s) => data.labels[ml.top(s)]);
      const { accuracy } = await api("evaluate", {
        predictions,
        signature: data.signature,
      });
      set({
        weights: model.weights(),
        predictions,
        accuracy,
        signature: data.signature,
      });
    } finally {
      model.dispose();
    }
  }
  return (
    <div className="splitSM">
      <div>
        <h3>Train new molt</h3>
        <p>
          At least 50 distinct approved images per class. About one in five
          stays in a locked test set. Only the training set goes into the public
          download.
        </p>
        <button className="hotSM" disabled={busy} onClick={() => run(train)}>
          Train new molt
        </button>
        {epoch > 0 && <p>Epoch {epoch} / 20</p>}
        {candidate && (
          <>
            <h3>
              {current ? pct(current.accuracy) : "First model"} →{" "}
              {pct(candidate.accuracy)}
            </h3>
            <p>
              Tested on {candidate.predictions.length} locked drawings. Test
              sets can grow between versions.
            </p>
            <button
              onClick={() =>
                run(async () => {
                  await api("publish", candidate);
                  set(undefined);
                  await refresh();
                }, "Molt published.")
              }
            >
              Publish model & dataset
            </button>
          </>
        )}
        <h3>Reported drawings</h3>
        {!desk?.flagged.length && <p>No open reports.</p>}
        {desk?.flagged.map((s) => (
          <div key={s.key}>
            <p>{s.label}</p>
            <SketchView lines={s.lines} />
            <div className="rowSM">
              {[true, false].map((keep) => (
                <button
                  key={String(keep)}
                  onClick={() =>
                    run(async () => {
                      await api("resolve", { key: s.key, keep });
                      await refresh();
                    })
                  }
                >
                  {keep ? "Return to court" : "Reject"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div>
        <h3>Lab editor</h3>
        <label>
          Object or scene prompts · 2 to 6, one per line. Never request real
          people. Retired categories stay out of future training.
          <textarea
            value={draft.labels.join("\n")}
            onChange={(e) =>
              edit({ ...draft, labels: e.target.value.split("\n") })
            }
          />
        </label>
        <label>
          Stage quiz
          <select value={stage} onChange={(e) => choose(+e.target.value)}>
            {draft.quizzes.map((_, j) => (
              <option key={j} value={j}>
                Stage {j + 1}
              </option>
            ))}
          </select>
        </label>
        {draft.quizzes[stage].map((q, j) => (
          <fieldset key={j}>
            <legend>Question {j + 1}</legend>
            {q.slice(0, 4).map((v, k) => (
              <input
                key={k}
                aria-label={k ? "Choice " + k : "Question"}
                value={v}
                onChange={(e) => update(j, k, e.target.value)}
              />
            ))}
            <label>
              Correct answer
              <select
                value={q[4]}
                onChange={(e) => update(j, 4, +e.target.value)}
              >
                {q.slice(1, 4).map((v, k) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        ))}
        <button
          className="hotSM"
          onClick={() =>
            run(async () => {
              await api("settings", { settings: draft });
              set(undefined);
              await refresh();
            }, "Changes saved.")
          }
        >
          Save categories & quizzes
        </button>
      </div>
    </div>
  );
}
