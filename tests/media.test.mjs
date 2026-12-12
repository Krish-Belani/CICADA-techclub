import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
import { impact, secureLink, youtubeId } from "../lib/media.mjs";
function setup(t, enabled = true) {
  const f = fixture();
  const db = global.fetch;
  const env = { ...process.env };
  if (enabled) {
    process.env.TURNSTILE_SITE_KEY = "fixture-only-public-site";
    process.env.TURNSTILE_SECRET_KEY = "fixture-only-private-secret";
  } else {
    delete process.env.TURNSTILE_SITE_KEY;
    delete process.env.TURNSTILE_SECRET_KEY;
  }
  global.fetch = async (url, opts) => {
    if (url !== "https://challenges.cloudflare.com/turnstile/v0/siteverify")
      return db(url, opts);
    const action = opts.body.get("response");
    if (action === "offline") throw Error();
    assert.equal(opts.body.get("secret"), process.env.TURNSTILE_SECRET_KEY);
    return Response.json({
      success: action !== "reject",
      hostname:
        action === "wrong-host"
          ? "wrong.invalid"
          : "cicada-iim-sambalpur.vercel.app",
      action: action === "wrong-host" ? "contact" : action,
    });
  };
  t.after(() => {
    f.restore();
    for (const name of ["TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]) {
      if (env[name]) process.env[name] = env[name];
      else delete process.env[name];
    }
  });
  return { ...f, guest: (action, data) => f.run("", action, data) };
}
const contact = {
  name: "Fixture visitor",
  category: "Media",
  email: "person@example.org",
  message: "Test message",
  challenge: "contact",
};
const newsletter = {
  email: "Person@example.org",
  consent: true,
  challenge: "subscribe",
};
test("Closed public forms never accept data, private endpoints still require a session", async (t) => {
  const { guest, tables } = setup(t, false);
  assert.deepEqual(await guest("mediaConfig"), { siteKey: null });
  for (const action of [
    "publicContact",
    "publicSubscribe",
    "publicUnsubscribe",
  ])
    assert.match((await guest(action, contact)).error, /closed/);
  for (const action of [
    "access",
    "inbox",
    "operations",
    "register",
    "publish",
    "suggest",
    "activity",
    "chat",
  ])
    assert.match(
      (await guest(action, { admin: true, section: "subscribers", op: "list" }))
        .error,
      /Sign in/,
    );
  assert.equal(
    tables.contact_messages.size +
      tables.subscribers.size +
      tables.activity.size,
    0,
  );
});
test("Guest messages enforce verification, correct domain and action, private access and throttling", async (t) => {
  const { guest, run, tables } = setup(t);
  assert.deepEqual(await guest("mediaConfig"), {
    siteKey: "fixture-only-public-site",
  });
  for (const challenge of ["", "reject", "offline", "wrong-host", "subscribe"])
    assert.ok((await guest("publicContact", { ...contact, challenge })).error);
  assert.ok(
    (await guest("publicContact", { ...contact, category: "Admin" })).error,
  );
  assert.equal(tables.contact_messages.size, 0);
  assert.ok((await guest("publicContact", contact)).ok);
  const message = [...tables.contact_messages.values()][0];
  assert.deepEqual(message.permissions, []);
  assert.equal(message.status, "New");
  assert.equal(message.challenge, undefined);
  assert.match((await guest("publicContact", contact)).error, /ten minutes/);
  assert.equal(tables.contact_messages.size, 1);
  const query = { section: "contact_messages", op: "list" };
  assert.equal((await run("pr", "operations", query)).rows.length, 1);
  assert.ok((await run("logistics", "operations", query)).error);
  assert.equal((await run("staff", "inbox")).rows.length, 0);
});
test("Newsletter needs consent, a private export and an authentic, revocable unsubscribe link", async (t) => {
  const { guest, run, tables } = setup(t);
  for (const consent of [undefined, false, "true"])
    assert.ok(
      (await guest("publicSubscribe", { ...newsletter, consent })).error,
    );
  assert.ok((await guest("publicSubscribe", newsletter)).ok);
  const get = (exportCSV) =>
    run("pr", "operations", { section: "subscribers", op: "list", exportCSV });
  const row = (await get(false)).rows[0];
  assert.equal(row.email, "person@example.org");
  assert.equal(row.unsubscribeUrl, undefined);
  assert.equal(row.tokenHash, undefined);
  const exported = (await get(true)).rows[0];
  assert.doesNotMatch(
    JSON.stringify(exported),
    /fixture-only-private-secret|tokenHash/,
  );
  const link = new URL(exported.unsubscribeUrl).hash.split("=")[1];
  const cancel = (link) =>
    guest("publicUnsubscribe", { link, challenge: "unsubscribe" });
  assert.ok(
    (await cancel(link.slice(0, -1) + (link.endsWith("a") ? "b" : "a"))).error,
  );
  assert.equal((await get(true)).rows.length, 1);
  assert.ok((await cancel(link)).ok);
  assert.equal((await get(true)).rows.length, 0);
  assert.equal(tables.subscribers.size, 1);
});
test("Only verified submissions count toward a shared ten-minute ceiling", async (t) => {
  const { add, guest, tables } = setup(t);
  for (let i = 0; i < 60; i++)
    add("activity", {
      kind: "MediaLimit",
      ref: String(Math.floor(Date.now() / 600000)),
    });
  assert.match((await guest("publicContact", contact)).error, /ten minutes/);
  assert.equal(tables.contact_messages.size, 0);
});
test("Public counters and media URLs use real records and omit unavailable totals", () => {
  const now = Date.parse("2026-12-12");
  const past = { kind: "Event", date: "2025-12-12", stage: "Approved" };
  assert.deepEqual(impact([past], now).counts, []);
  const { counts } = impact(
    [
      { ...past, report: { attendance: 15 } },
      { kind: "Member" },
      { kind: "Project" },
      { ...past, date: "2099-01-01", stage: "Scheduled" },
    ],
    now,
  );
  assert.deepEqual(
    counts.map((c) => c[1]),
    [1, 1, 15, 1],
  );
  assert.equal(
    youtubeId("https://www.youtube.com/watch?v=01234567890"),
    "01234567890",
  );
  assert.equal(
    youtubeId("https://youtube.com.invalid/watch?v=01234567890"),
    "",
  );
  assert.equal(secureLink("javascript:void(0)"), "");
});
