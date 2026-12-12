import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
import { codingStats } from "../lib/stats.mjs";
const a = "student-123",
  b = "student-456",
  ref = "coding";
test("Chat identity, presence expiry, private records and gated access", async (t) => {
  const { run, tables, restore, add } = fixture();
  t.after(restore);
  assert.match((await run("unverified", "messages")).error, /Verify/);
  add(
    "profiles",
    {
      body: JSON.stringify({
        values: { bio: "Hello", roll: "private" },
        photo: "private-photo",
      }),
    },
    a,
  );
  assert.deepEqual(await run(a, "profileProgress"), {
    completed: 3,
    total: 12,
  });
  const person = await run(a, "chatHeartbeat");
  assert.match(
    (await run(a, "chatAlias", { alias: "has space" })).error,
    /letters/,
  );
  const updated = await run(a, "chatAlias", { alias: "TechFox" });
  assert.equal(person.me.seed, updated.me.seed);
  const online = await run(b, "chatHeartbeat");
  assert.equal(online.online.length, 2);
  const { key } = await run(a, "chat", {
    ref,
    text: "Welcome!",
    name: "Private Name",
    author: { alias: "Wrong" },
  });
  const feed = await run(b, "messages", { ref });
  assert.equal(feed.messages[0].author.alias, "TechFox");
  assert.doesNotMatch(
    JSON.stringify([feed, online]),
    /student-|Private Name|private-photo|Wrong/,
  );
  assert.deepEqual(tables.chat_messages.get(key).permissions, []);
  const pulse = tables.chat_messages.get("pulse");
  assert.equal(pulse.owner, "system");
  assert.equal(pulse.body, "{}");
  assert.deepEqual(pulse.permissions, ['read("team:verified-members")']);
  for (const r of tables.chat_messages.values())
    if (r.kind === "Presence" && r.owner === a)
      r.$updatedAt = new Date(0).toISOString();
  assert.equal((await run(b, "chatHeartbeat")).online.length, 1);
});
test("Room counts, cursors, replies and emoji toggles", async (t) => {
  const { run, restore } = fixture();
  t.after(restore);
  const { key } = await run(a, "chat", { ref, text: "Opening" });
  assert.equal((await run(a, "chatState")).counts.coding, 0);
  assert.equal((await run(b, "chatState")).counts.coding, 1);
  assert.ok(
    (await run(b, "chat", { ref: "general", text: "oops", reply: key })).error,
  );
  assert.ok((await run(b, "chat", { ref: "unknown", text: "oops" })).error);
  await run(b, "chatRead", { key });
  assert.equal((await run(b, "chatState")).counts.coding, 0);
  await run(a, "chat", { ref: "general", text: "General" });
  for (let i = 0; i < 40; i++)
    await run(a, "chat", { ref, text: "Test " + i, reply: key });
  const counts = (await run(b, "chatState")).counts;
  assert.equal(counts.coding, 40);
  assert.equal(counts.general, 1);
  const batch = await run(b, "messages", { ref });
  assert.equal(batch.messages[0].reply.text, "Opening");
  const older = () => run(b, "messages", { ref, before: batch.before });
  assert.deepEqual(
    (await older()).messages.map((m) => m.key),
    [key],
  );
  await run(b, "chatRead", { key: batch.messages.at(-1).key });
  await run(b, "chatRead", { key });
  assert.equal((await run(b, "chatState")).counts.coding, 0);
  for (const n of [1, 0]) {
    await run(b, "chatReact", { key, emoji: "🔥" });
    assert.equal((await older()).messages[0].reactions["🔥"]?.count || 0, n);
  }
});
test("Report moderation requires staff and keeps removed replies private", async (t) => {
  const { run, restore } = fixture();
  t.after(restore);
  const { key } = await run(a, "chat", { ref, text: "Original" });
  await run(b, "chat", { ref, text: "Reply", reply: key });
  assert.ok((await run(a, "chatReport", { key, reason: "self" })).error);
  await run(b, "chatReport", { key, reason: "Spam" });
  assert.ok((await run(b, "chatReports")).error);
  assert.ok((await run(b, "chatRemove", { key })).error);
  const flag = (await run("staff", "chatReports")).reports[0];
  assert.equal(flag.reason, "Spam");
  const data = { key: flag.key, deleteMessage: true };
  assert.ok((await run(a, "chatResolve", data)).error);
  await run("staff", "chatResolve", data);
  assert.equal((await run("staff", "chatReports")).reports.length, 0);
  assert.equal(
    (await run(b, "messages", { ref })).messages[0].reply.text,
    "Message removed",
  );
});
test("Submission streak follows India midnight and counts distinct accepted problems", () => {
  const history = [
    "2026-09-10T18:29Z",
    "2026-09-10T18:30Z",
    "2026-09-10T18:31Z",
  ].map((created) => ({
    kind: "Submission",
    created,
    passed: 12,
    title: "Problem",
  }));
  const stats = codingStats(history, Date.parse("2026-09-10T19:00Z"));
  assert.equal(stats.streak, 2);
  assert.equal(stats.solved, 1);
  assert.equal(stats.attempts, 3);
  assert.deepEqual(
    stats.week.slice(-2).map((d) => d.count),
    [1, 2],
  );
  assert.equal(codingStats(history, Date.parse("2026-09-12T18:30Z")).streak, 0);
});
