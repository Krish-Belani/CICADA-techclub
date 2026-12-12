import { Account, Client, Functions, TablesDB, Query, Channel } from "appwrite";
export const client = new Client()
  .setEndpoint(
    process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ||
      "https://sgp.cloud.appwrite.io/v1",
  )
  .setProject(
    process.env.NEXT_PUBLIC_APPWRITE_PROJECT || "6b1ce952d798de7d9dde",
  );
export const account = new Account(client);

const db = new TablesDB(client),
  functions = new Functions(client);
export type Item = {
  key: string;
  kind: string;
  title: string;
  text: string;
  date?: string;
  head?: string;
  stage?: string;
  capacity?: number;
  deadline?: string;
  venue?: string;
  fee?: string;
  ref?: string;
  name?: string;
  passed?: number;
  language?: string;
  verdict?: string;
  ms?: number | null;
  kb?: number | null;
  url?: string;
  team?: string;
  owner?: string;
  created?: string;
  code?: string;
};
export const fromRow = (r: {
  body: string;
  $id: string;
  kind: string;
  ref: string;
  owner: string;
  $createdAt: string;
}): Item => ({
  ...JSON.parse(r.body),
  key: r.$id,
  kind: r.kind,
  owner: r.owner,
  created: r.$createdAt,
  ref: r.ref,
});
export async function rows(tableId: string, owner?: string): Promise<Item[]> {
  if (tableId === "activity") {
    const result = await request({
      action: "activity",
    });
    return result.rows.map(fromRow);
  }
  const data = await db.listRows({
    databaseId: "cicada",
    tableId,
    queries: [
      Query.limit(100),
      Query.orderDesc("$createdAt"),
      ...(owner ? [Query.equal("owner", owner)] : []),
    ],
  });
  return data.rows.map((r) =>
    fromRow({
      body: r.body,
      $id: r.$id,
      kind: r.kind,
      ref: r.ref,
      owner: r.owner,
      $createdAt: r.$createdAt,
    }),
  );
}
export function watch(table: string, fn: () => void) {
  return client.subscribe(Channel.tablesdb("cicada").table(table).row(), fn);
}
export async function request(data: object, functionId = "api") {
  const result = await functions.createExecution({
    functionId,
    body: JSON.stringify(data),
    async: false,
  });
  if (!result.responseBody)
    throw Error("The service could not respond. Please try again.");
  const json = JSON.parse(result.responseBody);
  if (json.error) throw Error(json.error);
  return json;
}
export const defaults: Item[] = [
  {
    key: "intelligence",
    kind: "Division",
    title: "AI & Machine Learning",
    text: "Train a model, test its limits and explore how AI can support decisions in business.",
  },
  {
    key: "build",
    kind: "Division",
    title: "Software Development",
    text: "Build useful tools for campus life, from a first prototype to a working web application.",
  },
  {
    key: "analytics",
    kind: "Division",
    title: "Data & Analytics",
    text: "Turn raw data into visual stories and test business ideas with evidence.",
  },
  {
    key: "coding",
    kind: "Division",
    title: "Competitive Coding",
    text: "Practice algorithms together, compare approaches and sharpen your problem-solving skills.",
  },
  {
    key: "hackathons",
    kind: "Division",
    title: "Hackathons",
    text: "Form a team, find a challenge and submit a project for the club showcase.",
  },
];
export const dateLabel = (date?: string) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }) + " IST"
    : "";

export type Student = {
  $id: string;
  name: string;
  admin: boolean;
  leads?: string[];
};
export type FieldValues = Record<string, string>;
export type DirectoryEntry = { key: string; values: FieldValues };
export const photoURL = (file: string) =>
  client.config.endpoint +
  "/storage/buckets/assets/files/" +
  encodeURIComponent(file) +
  "/view?project=" +
  encodeURIComponent(client.config.project);
export async function directory(
  member: boolean,
  cursor?: string,
): Promise<{ profiles: DirectoryEntry[]; cursor: string | null }> {
  if (member) return request({ action: "directory", cursor });
  const data = await db.listRows({
    databaseId: "cicada",
    tableId: "directory",
    queries: [Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
  });
  return {
    profiles: data.rows.map((r) => ({
      key: r.$id,
      values: JSON.parse(r.body),
    })),
    cursor: data.rows.length === 100 ? data.rows.at(-1)!.$id : null,
  };
}
