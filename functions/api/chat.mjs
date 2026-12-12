import { randomBytes } from "node:crypto";
import { field, hash, id, Invalid } from "../runtime.mjs";

const table = "chat_messages";
const eq = (attribute, ...values) => ({ method: "equal", attribute, values });
const limit = (n) => ({ method: "limit", values: [n] });
const body = (row) => JSON.parse(row.body);
const allowed = ["👍", "❤️", "🔥", "🎉", "💡", "😂"];
const baseRooms = [
  "general",
  "intelligence",
  "build",
  "analytics",
  "coding",
  "hackathons",
];
export const chatActions = new Set([
  "messages",
  "chat",
  "chatState",
  "chatRead",
  "chatAlias",
  "chatReact",
  "chatReport",
  "chatReports",
  "chatResolve",
  "chatHeartbeat",
  "chatRemove",
]);

function generated() {
  const seed = randomBytes(12).toString("hex");
  const animal = [
    "Otter",
    "Finch",
    "Ray",
    "Moth",
    "Orca",
    "Fox",
    "Owl",
    "Lynx",
  ][parseInt(seed[0], 16) % 8];
  return { seed, alias: animal + seed.slice(-4) };
}
// Explicit allowlist. Account IDs and profile fields never leave this boundary.
function identity(value) {
  const { alias, seed } = value;
  return { alias, seed };
}
export async function chat({ input, uid, admin, save, get, remove, call }) {
  const action = input.action;
  const find = async (filters, target = table) => {
    const params = new URLSearchParams();
    for (const filter of filters)
      params.append("queries[]", JSON.stringify(filter));
    return call("/tablesdb/cicada/tables/" + target + "/rows?" + params);
  };
  // Writes have committed before notification. Polling recovers a missed pulse.
  const signal = () =>
    save(table, "Pulse", "general", {}, "pulse", true).catch(() => {});
  const aliasKey = hash("avatar", uid);
  const mine = async () => {
    const row = await get(table, aliasKey, true);
    if (row) return identity(body(row));
    const profile = generated();
    try {
      await save(table, "ChatAlias", "alias", profile, aliasKey);
    } catch (e) {
      const existing = await get(table, aliasKey, true);
      if (!existing) throw e;
      return identity(body(existing));
    }
    return profile;
  };
  const room = async () => {
    const ref = id(input.ref ?? "general");
    if (
      !baseRooms.includes(ref) &&
      !/^code-[0-7]$/.test(ref) &&
      (await get("content", ref, true))?.kind !== "Division"
    )
      throw new Invalid("Unknown room.");
    return ref;
  };
  const message = async (key) => {
    const row = await get(table, id(key), true);
    if (row?.kind !== "Chat") throw new Invalid("Message no longer available.");
    return row;
  };
  const moderate = async () => {
    if (!(await admin())) throw new Invalid("Administrator access required.");
  };
  const erase = async (key) => {
    const row = await message(key);
    await remove(table, row.$id);
    await signal();
  };
  if (
    action === "chatReports" ||
    action === "chatResolve" ||
    action === "chatRemove"
  ) {
    await moderate();
    if (action === "chatRemove") {
      await erase(input.key);
      return { ok: true };
    }
    if (action === "chatResolve") {
      const flag = await get(table, id(input.key));
      if (flag.kind !== "Flag") throw new Invalid("Report unavailable.");
      if (
        input.deleteMessage &&
        (await get(table, flag.ref, true))?.kind === "Chat"
      )
        await erase(flag.ref);
      await remove(table, flag.$id);
      return { ok: true };
    }
    const { rows } = await find([
      eq("kind", "Flag"),
      { method: "orderDesc", attribute: "$createdAt" },
      limit(100),
    ]);
    return {
      reports: rows.map((r) => ({
        key: r.$id,
        date: r.$createdAt,
        ...body(r),
      })),
    };
  }
  if (action === "chatState") {
    const [visits, custom] = await Promise.all([
      find([eq("kind", "Seen"), eq("owner", uid), limit(250)]),
      find([eq("kind", "Division"), limit(100)], "content"),
    ]);
    const rooms = [
      ...new Set([...baseRooms, ...custom.rows.map((r) => r.$id)]),
    ];
    const counts = {};
    // Query totals only. No message body or room history in the navigation.
    for (let i = 0; i < rooms.length; i += 6)
      await Promise.all(
        rooms.slice(i, i + 6).map(async (ref) => {
          const mark = visits.rows.find((r) => r.ref === ref);
          const filters = [
            eq("kind", "Chat"),
            eq("ref", ref),
            { method: "notEqual", attribute: "owner", values: [uid] },
            limit(1),
          ];
          if (mark)
            filters.push({
              method: "greaterThan",
              attribute: "$sequence",
              values: [String(body(mark).sequence)],
            });
          counts[ref] = (await find(filters)).total;
        }),
      );
    return { counts };
  }
  if (action === "chatRead") {
    const row = await message(input.key);
    const key = hash("seen", uid, row.ref);
    const prior = await get(table, key, true);
    if (!prior || BigInt(body(prior).sequence) < BigInt(row.$sequence)) {
      await save(
        table,
        "Seen",
        row.ref,
        { sequence: String(row.$sequence) },
        key,
        true,
      );
    }
    return { room: row.ref };
  }
  if (action === "chatAlias" || action === "chatHeartbeat") {
    const person = await mine();
    if (action === "chatAlias") {
      const alias = field(input.alias, 22);
      if (!/^[a-zA-Z][a-zA-Z0-9_-]{2,21}$/.test(alias))
        throw new Invalid(
          "Use 3–22 letters, numbers, dashes or underscores. Start with a letter.",
        );
      person.alias = alias;
      await save(table, "ChatAlias", "alias", person, aliasKey, true);
    }
    await save(
      table,
      "Presence",
      "online",
      person,
      hash("presence", uid),
      true,
    );
    const { rows } = await find([
      eq("kind", "Presence"),
      {
        method: "greaterThan",
        attribute: "$updatedAt",
        values: [new Date(Date.now() - 105000).toISOString()],
      },
      limit(250),
    ]);
    return { me: person, online: rows.map((r) => identity(body(r))) };
  }
  if (action === "chatReact" || action === "chatReport") {
    const row = await message(input.key);
    if (action === "chatReport") {
      if (row.owner === uid)
        throw new Invalid("You cannot report your own message.");
      const reason = field(input.reason, 320);
      const msg = body(row);
      await save(
        table,
        "Flag",
        row.$id,
        {
          reason,
          room: row.ref,
          text: msg.text,
          alias: msg.author?.alias || "Member",
        },
        hash("flag", row.$id, uid),
        true,
      );
      return { ok: true };
    }
    const key = hash("reaction", row.$id, uid);
    if (!allowed.includes(input.emoji)) throw new Invalid("Unknown reaction.");
    const previous = await get(table, key, true);
    if (previous && body(previous).emoji === input.emoji)
      await remove(table, key);
    else
      await save(table, "Reaction", row.$id, { emoji: input.emoji }, key, true);
    await signal();
    return { ok: true };
  }
  const ref = await room();
  if (action === "chat") {
    const text = field(input.text, 800);
    const parent = input.reply ? await message(input.reply) : null;
    if (parent && parent.ref !== ref)
      throw new Invalid("Choose a message in this room.");
    const author = await mine();
    const sent = await save(table, "Chat", ref, {
      author,
      text,
      reply: parent?.$id || null,
    });
    await signal();
    return { key: sent.$id };
  }
  const filters = [
    eq("kind", "Chat"),
    eq("ref", ref),
    { method: "orderDesc", attribute: "$sequence" },
    limit(41),
  ];
  if (input.before)
    filters.push({
      method: "lessThan",
      attribute: "$sequence",
      values: [field(input.before, 22)],
    });
  const batch = (await find(filters)).rows;
  const page = batch.slice(0, 40);
  if (!page.length) return { messages: [], before: null };
  const byId = new Map(page.map((r) => [r.$id, r]));
  const missing = [
    ...new Set(page.map((r) => body(r).reply).filter((k) => k && !byId.has(k))),
  ];
  if (missing.length) {
    const parents = await find([
      eq("$id", ...missing),
      eq("kind", "Chat"),
      eq("ref", ref),
      limit(40),
    ]);
    for (const parent of parents.rows) byId.set(parent.$id, parent);
  }
  const reactions = new Map();
  let cursor;
  do {
    const query = [
      eq("kind", "Reaction"),
      eq("ref", ...page.map((r) => r.$id)),
      limit(250),
    ];
    if (cursor) query.push({ method: "cursorAfter", values: [cursor] });
    const { rows } = await find(query);
    for (const r of rows) {
      const emoji = body(r).emoji;
      const counts = reactions.get(r.ref) || {};
      const tally = counts[emoji] || { count: 0, mine: false };
      tally.count++;
      if (r.owner === uid) tally.mine = true;
      counts[emoji] = tally;
      reactions.set(r.ref, counts);
    }
    cursor = rows.length === 250 ? rows.at(-1).$id : null;
  } while (cursor);
  const author = (m) =>
    m.author ? identity(m.author) : { alias: "Member", seed: "000000" };
  return {
    before: batch.length > 40 ? String(page.at(-1).$sequence) : null,
    messages: page.reverse().map((row) => {
      const m = body(row),
        parent = byId.get(m.reply);
      return {
        key: row.$id,
        mine: row.owner === uid,
        author: author(m),
        created: row.$createdAt,
        text: m.text,
        reply: parent
          ? {
              alias: author(body(parent)).alias,
              text: body(parent).text.slice(0, 128),
            }
          : m.reply
            ? { alias: "", text: "Message removed" }
            : null,
        reactions: reactions.get(row.$id) || {},
      };
    }),
  };
}
