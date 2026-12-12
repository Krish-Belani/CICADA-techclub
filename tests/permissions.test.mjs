import { test } from "node:test";
import assert from "node:assert/strict";
import api from "../functions/api/main.mjs";
import judge from "../functions/judge/main.mjs";

function fixture(t, memberships = []) {
  const store = new Map();
  process.env.APPWRITE_FUNCTION_API_ENDPOINT = "https://mock.invalid/v1";
  t.mock.method(global, "fetch", async (url, options) => {
    const path = new URL(url).pathname;
    if (path === "/v1/account")
      return Response.json({
        $id: "student",
        name: "Learner",
        email: "student@iimsambalpur.ac.in",
        emailVerification: true,
        status: true,
      });
    if (path === "/v1/account/memberships")
      return Response.json({
        memberships: [
          ...memberships,
          { teamId: "verified-members", confirm: true },
        ],
      });
    if (path === "/v1/account/sessions/current")
      return Response.json({ provider: "email" });
    const [, table, key] = path.match(/tables\/(\w+)\/rows\/?(.*)/) || [];
    assert.ok(table);
    if (options.method === "GET")
      return store.has(key)
        ? Response.json(store.get(key))
        : Response.json({}, { status: 404 });
    const payload = JSON.parse(options.body),
      row =
        key ||
        (payload.rowId === "unique()" ? String(store.size) : payload.rowId);
    if (store.has(row) && options.method === "POST")
      return Response.json({}, { status: 409 });
    store.set(row, {
      table,
      ...payload.data,
      permissions: payload.permissions,
    });
    return Response.json({});
  });
  const invoke = (bodyJson, fn = api) =>
    fn({
      req: {
        bodyJson,
        headers: { "x-appwrite-user-jwt": "mock", "x-appwrite-key": "mock" },
      },
      res: { json: (body, status = 200) => ({ body, status }) },
      error: () => {},
    });
  return { store, invoke };
}
const division = {
  action: "publish",
  title: "Test division",
  head: "Authorized alias",
  text: "Test",
  kind: "Division",
  key: "build",
};
test("pending membership and client role claims confer no administrative rights", async (t) => {
  const { invoke, store } = fixture(t, [
    { teamId: "cicada-admins", confirm: false, userId: "student" },
  ]);
  for (const action of ["publish", "remove", "inbox"]) {
    assert.equal(
      (await invoke({ ...division, action, admin: true })).status,
      400,
    );
  }
  assert.equal(store.size, 0);
});
test("confirmed administrator can assign a division head", async (t) => {
  const { invoke, store } = fixture(t, [
    { teamId: "cicada-admins", confirm: true, userId: "student" },
  ]);
  assert.equal((await invoke(division)).status, 200);
  assert.equal(JSON.parse(store.get("build").body).head, division.head);
});
test("hackathon registration, deduplication and project checks", async (t) => {
  const { store, invoke } = fixture(t);
  store.set("test", {
    kind: "Hackathon",
    body: JSON.stringify({ title: "Test", date: "2099-01-01" }),
  });
  const entry = {
    action: "register",
    team: "Team",
    ref: "test",
    owner: "someone",
  };
  const project = {
    ...entry,
    action: "submit",
    url: "https://example.org/project",
  };
  assert.equal((await invoke(project)).status, 400);
  assert.equal((await invoke(entry)).status, 200);
  assert.equal((await invoke(entry)).status, 400);
  assert.equal(
    (await invoke({ ...project, url: "http://example.org" })).status,
    400,
  );
  assert.equal((await invoke(project)).status, 200);
  assert.equal(
    [...store.values()].find((r) => r.kind === "Project").owner,
    "student",
  );
});
test("one leaderboard point per solved problem and no late entries", async (t) => {
  const { store, invoke } = fixture(t);
  const answer = { n: 0, code: "x*(x-1)/2" };
  for (let i = 0; i < 2; i++)
    assert.equal((await invoke(answer, judge)).body.passed, 12);
  assert.equal(
    [...store.values()].filter((r) => r.table === "scores").length,
    1,
  );
  store.set("closed", {
    kind: "Contest",
    body: JSON.stringify({ date: "2020-01-01" }),
  });
  assert.equal((await invoke({ ...answer, ref: "closed" }, judge)).status, 400);
});
