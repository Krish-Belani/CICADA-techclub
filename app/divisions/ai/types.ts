import { request } from "../../../lib/club";
export type Lines = number[][];
export type Sketch = {
  key: string;
  label: string;
  lines: Lines;
  state?: string;
  comments?: string[];
  voted?: boolean;
};
export type Sample = {
  image: string;
  label: string;
  signal?: number[];
  key?: string;
};
export type Bundle = {
  key: string;
  labels: string[];
  weights: number[][];
  examples: Sample[];
};
export type Settings = {
  labels: string[];
  quizzes: [string, string, string, string, number][][];
};
export type Desk = {
  mine: Sketch[];
  queue: Sketch[];
  flagged: Sketch[];
  passed: number[];
  alias: string;
  lead: boolean;
  settings?: Settings;
  ranking: { alias: string; n: number }[];
};
export type Version = {
  key: string;
  labels: string[];
  size: number;
  tested: number;
  accuracy: number;
  date: string;
  errors: Record<string, number>;
};
export type Info = {
  counts: { label: string; total: number; accepted: number }[];
  labels: string[];
  quizzes: string[][][];
  active: string;
  history: Version[];
};
export const api = (op: string, data: object = {}) =>
  request({ action: "swarm", op, ...data });
export const pct = (v: number) => Math.round(v * 100) + "%";
export type Run = (
  work: () => Promise<void>,
  message?: string,
) => Promise<void>;
export type Props = {
  info: Info;
  desk?: Desk;
  bundle?: Bundle;
  run: Run;
  refresh: () => Promise<void>;
  busy: boolean;
};
