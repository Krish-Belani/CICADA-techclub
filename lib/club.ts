import {
  Account,
  Client,
  Functions,
  TablesDB,
  Query,
  Channel,
  ID,
} from "appwrite";
export const client = new Client()
  .setEndpoint(
    process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ||
      "https://sgp.cloud.appwrite.io/v1",
  )
  .setProject(
    process.env.NEXT_PUBLIC_APPWRITE_PROJECT || "6b1ce952d798de7d9dde",
  );
export const account = new Account(client);
export { ID };
const db = new TablesDB(client),
  functions = new Functions(client);
export type Item = {
  key: string;
  kind: string;
  title: string;
  text: string;
  date?: string;
  head?: string;
  ref?: string;
  name?: string;
  passed?: number;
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
export async function rows(tableId: string, owner?: string) {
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
