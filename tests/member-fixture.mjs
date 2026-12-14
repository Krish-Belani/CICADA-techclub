import judge from "../functions/judge/main.mjs";
import { definitions } from "../functions/api/operations-schema.mjs";
import api from "../functions/api/main.mjs";
export function fixture() {
  const tables = {
    drawings: new Map(),
    label_votes: new Map(),
    molts: new Map(),
    lab_progress: new Map(),
    ...Object.fromEntries(
      Object.keys(definitions).map((key) => [key, new Map()]),
    ),
    chat_messages: new Map(),
    content: new Map(),
    competitions: new Map(),
    scores: new Map(),
    profiles: new Map(),
    activity: new Map(),
  };
  let seq = 0;
  function add(table, data, key) {
    seq++;
    const date = new Date().toISOString();
    const row = {
      $createdAt: date,
      $sequence: String(seq),
      ...tables[table].get(key),
      ...data,
      $id: key || "item" + seq,
      $updatedAt: date,
    };
    tables[table].set(row.$id, row);
    return row;
  }
  function list(table, url) {
    let rows = [...tables[table].values()],
      limit = 25,
      cursor;
    for (const { method, attribute: a, values: v } of url.searchParams
      .getAll("queries[]")
      .map((x) => JSON.parse(x))) {
      const value = (x) => (a === "$sequence" ? BigInt(x) : x);
      if (method === "limit") limit = v[0];
      if (method === "orderDesc")
        rows.sort((x, y) => (value(x[a]) > value(y[a]) ? -1 : 1));
      if (method === "equal") rows = rows.filter((r) => v.includes(r[a]));
      if (method === "notEqual") rows = rows.filter((r) => !v.includes(r[a]));
      if (method === "greaterThan")
        rows = rows.filter((r) => value(r[a]) > value(v[0]));
      if (method === "lessThan")
        rows = rows.filter((r) => value(r[a]) < value(v[0]));
      if (method === "cursorAfter") cursor = v[0];
    }
    const start = cursor ? rows.findIndex((r) => r.$id === cursor) + 1 : 0;
    return { total: rows.length, rows: rows.slice(start, start + limit) };
  }
  const account = (uid) => ({
    $id: uid,
    email: uid + "@iimsambalpur.ac.in",
    status: true,
    emailVerification: uid !== "unverified",
    name: "Private Name",
  });
  const endpoint = "https://fixture.invalid";
  process.env.APPWRITE_FUNCTION_API_ENDPOINT = endpoint;
  const storedFiles = new Map();
  const original = global.fetch;
  global.fetch = async (path, { method, headers, body }) => {
    const url = new URL(path);
    if (url.origin !== endpoint) throw Error("Unexpected API endpoint");
    if (url.pathname.startsWith("/storage/buckets/assets/files")) {
      if (method === "POST") {
        const $id = "file" + storedFiles.size;
        storedFiles.set($id, await body.get("file").text());
        return Response.json({ $id });
      }
      return new Response(storedFiles.get(url.pathname.split("/").at(-2)));
    }
    const uid = headers["X-Appwrite-JWT"];
    if (url.pathname === "/account") return Response.json(account(uid));
    if (url.pathname === "/account/sessions/current")
      return Response.json({ provider: "email" });
    if (url.pathname === "/account/memberships")
      return Response.json({
        memberships: [
          "verified-members",
          ...(uid === "staff" ? ["cicada-admins"] : []),
        ].map((teamId) => ({
          teamId,
          confirm: true,
          roles: ["logistics", "pr"].includes(uid) ? [uid + "-lead"] : [],
        })),
      });
    const [, table, key] = url.pathname.match(/tables\/(\w+)\/rows\/?(.*)/);
    const store = tables[table];
    if (method === "GET") {
      if (!key) return Response.json(list(table, url));
      return store.has(key)
        ? Response.json(store.get(key))
        : Response.json({}, { status: 404 });
    }
    if (method === "DELETE") {
      store.delete(key);
      return Response.json({});
    }
    const payload = JSON.parse(body);
    if (method === "POST" && store.has(payload.rowId))
      return Response.json({}, { status: 409 });
    return Response.json(
      add(
        table,
        { ...payload.data, permissions: payload.permissions },
        key || (payload.rowId === "unique()" ? undefined : payload.rowId),
      ),
    );
  };
  async function run(uid, action, data = {}, fn = api) {
    return fn({
      req: {
        bodyJson: { action, ...data },
        headers: { "x-appwrite-user-jwt": uid, "x-appwrite-key": "fixture" },
      },
      res: { json: (result) => result },
      error: () => {},
    });
  }
  return {
    tables,
    account,
    add,
    run,
    judge: (uid, input) => run(uid, input.action, input, judge),
    restore: () => {
      global.fetch = original;
    },
  };
}
