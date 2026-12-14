import * as tf from "@tensorflow/tfjs";
import type { Sample } from "./types";
export function vector(hex: string) {
  return [...hex].flatMap((c) =>
    [1, 2, 4, 8].map((bit) => Number(!!(parseInt(c, 16) & bit))),
  );
}
export type Stats = {
  loss: number;
  val_loss: number;
  acc: number;
  val_acc: number;
};
export type Net = ReturnType<typeof create>;
async function cpu() {
  if (tf.getBackend() !== "cpu") await tf.setBackend("cpu");
  await tf.ready();
}
function create(n: number, width: number, layers: number, input = 256) {
  const net = tf.sequential();
  for (let j = 0; j < layers; j++)
    net.add(
      tf.layers.dense({
        ...(j ? {} : { inputShape: [input] }),
        activation: "relu",
        units: width,
      }),
    );
  net.add(tf.layers.dense({ units: n, activation: "softmax" }));
  const infer = (x: number[][]) =>
    tf.tidy(() => (net.predict(tf.tensor2d(x)) as tf.Tensor2D).arraySync());
  return {
    net,
    infer,
    dispose() {
      net.dispose();
    },
    weights: () => net.getWeights().map((a) => Array.from(a.dataSync())),
  };
}
export async function loadModel(labels: string[], weights: number[][]) {
  await cpu();
  const m = create(labels.length, 24, 1);
  tf.tidy(() => {
    m.net.setWeights(
      m.net.weights.map((w, i) => tf.tensor(weights[i], w.shape as number[])),
    );
  });
  return m;
}
export function top(scores: number[]) {
  return scores.indexOf(Math.max(...scores));
}
export async function fit(
  rows: Sample[],
  labels: string[],
  epochs = 12,
  layers = 1,
  rate = 0.01,
  log?: (s: Stats) => void,
  validation: Sample[] = [],
) {
  await cpu();
  const array = (r: Sample) => r.signal ?? vector(r.image);
  const m = create(labels.length, 24, layers, array(rows[0]).length);
  const opt = tf.train.adam(rate);
  m.net.compile({
    optimizer: opt,
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });
  const xy = (samples: Sample[]) =>
    tf.tidy(() => [
      tf.tensor2d(samples.map(array)),
      tf.oneHot(
        tf.tensor1d(
          samples.map((r) => labels.indexOf(r.label)),
          "int32",
        ),
        labels.length,
      ),
    ]) as [tf.Tensor, tf.Tensor];
  const [x, y] = xy(rows),
    val = validation.length ? xy(validation) : undefined;
  try {
    await m.net.fit(x, y, {
      batchSize: Math.min(16, rows.length),
      epochs,
      shuffle: true,
      validationData: val,
      callbacks: {
        onEpochEnd: async (_, s) => {
          log?.(s as Stats);
          await tf.nextFrame();
        },
      },
    });
    return m;
  } catch (e) {
    m.dispose();
    throw e;
  } finally {
    tf.dispose([x, y, ...(val ?? [])]);
    opt.dispose();
  }
}
export function inspect(m: Net, image: string) {
  const x = vector(image),
    scores = m.infer([x])[0],
    best = top(scores);
  const heat = m
    .infer(x.map((_, i) => x.map((p, j) => (j === i ? 0 : p))))
    .map((row) => Math.max(0, scores[best] - row[best]));
  const weights = m.net.getWeights()[0].arraySync() as number[][];
  return {
    scores,
    heat,
    filters: [0, 1, 2, 3].map((i) => weights.map((row) => row[i])),
  };
}
