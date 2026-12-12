import { Query, TablesDB } from "appwrite";
import { client, fromRow, type Item } from "./club";
import { impact, secureLink, youtubeId } from "./media.mjs";

type Story = Item & {
  end?: string;
  state?: string;
  report?: { attendance: number; outcome: string };
};
export type Highlight = {
  key: string;
  title: string;
  fileId?: string;
  videoUrl?: string;
  caption?: string;
  ref: string;
};
type Partner = { key: string; fileId: string; url?: string; title: string };
type Quote = { key: string; quote: string; attribution: string };
const db = new TablesDB(client);
async function published<T>(tableId: string) {
  const rows: T[] = [];
  let cursor: string | undefined;
  do {
    const result = await db.listRows({
      databaseId: "cicada",
      tableId,
      queries: [
        Query.orderDesc("$sequence"),
        Query.limit(100),
        ...(cursor ? [Query.cursorAfter(cursor)] : []),
      ],
    });
    for (const r of result.rows) {
      if (tableId === "content") {
        try {
          rows.push(
            fromRow(r as unknown as Parameters<typeof fromRow>[0]) as T,
          );
        } catch {
          /* Ignore an invalid legacy record. */
        }
      } else rows.push({ ...r, key: r.$id } as T);
    }
    cursor = result.rows.length === 100 ? result.rows.at(-1)?.$id : undefined;
  } while (cursor);
  return rows;
}
export async function publicMedia() {
  const [items, photos, partners, quotes] = await Promise.all([
    published<Story>("content"),
    published<Highlight>("gallery"),
    published<Partner>("sponsors"),
    published<Quote>("testimonials"),
  ]);
  const events = items.filter((i) =>
    ["Event", "Contest", "Hackathon"].includes(i.kind),
  );
  const { past, counts } = impact(items, Date.now()) as {
    past: Story[];
    counts: [string, number, string][];
  };
  return {
    news: items.filter((i) =>
      ["Result", "Announcement", "Achievement", "Project"].includes(i.kind),
    ),
    social: items.filter((i) => i.kind === "Social" && secureLink(i.url)),
    highlights: events
      .map((e) => ({
        event: e,
        media: photos.filter(
          (p) => p.ref === e.key && (p.fileId || youtubeId(p.videoUrl)),
        ),
      }))
      .filter((group) => group.media.length),
    past: past.sort((a, b) => Date.parse(b.date!) - Date.parse(a.date!)),
    counts,
    partners: partners.filter((r) => r.fileId),
    quotes: quotes.filter((r) => r.quote && r.attribution),
  };
}
export type PublicData = Awaited<ReturnType<typeof publicMedia>>;
