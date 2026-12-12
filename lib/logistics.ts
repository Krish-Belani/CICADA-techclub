import { TablesDB, Query } from "appwrite";
import { client, fromRow, type Item } from "./club";
import { starts } from "./event-time.mjs";
export type EventRecord = Item & {
  date: string;
  start?: string;
  end?: string;
  venueId?: string;
  audience?: string;
  faq?: string;
  schedule?: string;
  full?: boolean;
  report?: { attendance: number; registrations: number; outcome: string };
};
export type Venue = {
  key: string;
  title: string;
  capacity: number;
  location: string;
  directions: string;
  mapUrl?: string;
  requestNote?: string;
};
type Equipment = {
  key: string;
  title: string;
  venue?: string;
  quantity: number;
  requestNote: string;
};
type Resource = {
  key: string;
  title: string;
  url: string;
  description?: string;
};
type Photo = {
  key: string;
  fileId?: string;
  caption?: string;
  ref: string;
  title: string;
};
const db = new TablesDB(client);
async function catalog<T>(tableId: string): Promise<T[]> {
  const result: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await db.listRows({
      databaseId: "cicada",
      tableId,
      queries: [
        Query.limit(100),
        Query.orderDesc("$sequence"),
        ...(tableId === "content"
          ? [Query.equal("kind", ["Event", "Contest", "Hackathon"])]
          : []),
        ...(cursor ? [Query.cursorAfter(cursor)] : []),
      ],
    });
    for (const row of page.rows) {
      const item =
        tableId === "content"
          ? fromRow(row as unknown as Parameters<typeof fromRow>[0])
          : { ...row, key: row.$id };
      result.push(item as T);
    }
    cursor = page.rows.length === 100 ? page.rows.at(-1)?.$id : undefined;
  } while (cursor);
  return result;
}
export async function directory() {
  const [events, venues, equipment, resources, photos] = await Promise.all([
    catalog<EventRecord>("content"),
    catalog<Venue>("venues"),
    catalog<Equipment>("equipment"),
    catalog<Resource>("resources"),
    catalog<Photo>("gallery"),
  ]);
  return {
    events: events
      .filter(
        (e) =>
          ["Event", "Contest", "Hackathon"].includes(e.kind) &&
          Number.isFinite(Date.parse(e.date)) &&
          Number.isFinite(Date.parse(starts(e))),
      )
      .sort((a, b) => Date.parse(starts(a)) - Date.parse(starts(b))),
    venues,
    equipment,
    resources,
    photos,
  };
}
export type Directory = Awaited<ReturnType<typeof directory>>;
