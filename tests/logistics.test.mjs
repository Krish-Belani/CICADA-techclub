import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
import {
  calendarFiles,
  dayKey,
  monthDays,
  availability,
} from "../lib/event-time.mjs";
import { hash } from "../functions/runtime.mjs";
const now = Date.parse("2026-12-12T02:00:00Z");
const future = "2099-02-01T10:00:00Z";
const event = {
  kind: "Event",
  title: "Workshop",
  text: "Test",
  date: future,
  capacity: 1,
  stage: "Registration open",
};
test("IST dates, leap years, registration deadlines and full flags", () => {
  assert.equal(dayKey("2026-12-31T18:30:00Z"), "2027-01-01");
  assert.equal(monthDays("2028-02").at(-1), "2028-02-29");
  assert.equal(monthDays("2026-12")[1], "2026-12-01");
  assert.equal(availability(event, now), "Open");
  assert.equal(availability({ ...event, full: true }, now), "Full");
  assert.equal(
    availability(
      { ...event, full: true, deadline: new Date(now).toISOString() },
      now,
    ),
    "Closed",
  );
});
test("Calendar files escape and fold text, preserve IST and use judge start and end", () => {
  const e = {
    key: "cup-example",
    kind: "Contest",
    start: "2027-01-01T00:30:00+05:30",
    date: "2027-01-01T01:30:00+05:30",
    title: "A; B, C",
    text: "🌅".repeat(30) + "\r\nSUMMARY:hijack",
    venue: "A, B",
  };
  const { ics, google } = calendarFiles(e, "https://example.org", now);
  assert.ok(ics.includes("DTSTART:20261231T190000Z\r\nDTEND:20261231T200000Z"));
  assert.ok(ics.includes("SUMMARY:A\\; B\\, C"));
  assert.ok(!ics.includes("\r\nSUMMARY:hijack"));
  assert.ok(ics.split("\r\n").every((s) => Buffer.byteLength(s) <= 75));
  assert.equal(
    new URL(google).searchParams.get("dates"),
    "20261231T190000Z/20261231T200000Z",
  );
});
test("Public availability never copies a student's data and reopens after a cancellation", async (t) => {
  const { run, tables, restore } = fixture();
  t.after(restore);
  const { key: ref } = await run("staff", "operations", {
    section: "events",
    op: "save",
    ...event,
  });
  assert.ok((await run("student", "register", { ref })).ok);
  const full = tables.content.get(ref);
  assert.equal(JSON.parse(full.body).full, true);
  assert.equal(full.owner, "staff");
  assert.doesNotMatch(full.body, /student|Private Name/);
  assert.ok((await run("student", "cancelRegistration", { ref })).ok);
  assert.equal(JSON.parse(tables.content.get(ref).body).full, false);
  assert.ok(
    (await run("student", "volunteer", { ref: "club", text: "Setup" })).ok,
  );
  assert.equal(
    (
      await run("logistics", "operations", {
        section: "volunteers",
        op: "list",
      })
    ).rows[0].text,
    "Setup",
  );
});
test("Feedback and reports wait for the event end, even after doors open", async (t) => {
  const { run, restore } = fixture();
  t.after(restore);
  const publish = (data) =>
    run("staff", "operations", {
      section: "events",
      op: "save",
      ...event,
      ...data,
    });
  assert.ok((await publish({ end: future })).error);
  const { key: ref } = await publish({
    date: "2020-01-01T00:00Z",
    end: future,
  });
  assert.ok(ref);
  assert.ok((await run("member", "feedback", { ref, rating: 4 })).error);
  assert.ok(
    (
      await run("staff", "operations", {
        section: "events",
        op: "report",
        key: ref,
        outcome: "Outcome",
      })
    ).error,
  );
});
test("Upcoming contest cancellation removes only the caller's judge ticket and activity registration", async (t) => {
  const { add, run, judge, tables, restore } = fixture();
  t.after(restore);
  const ref = "cup-example",
    round = {
      title: "Test",
      state: "published",
      start: Date.parse(future),
      end: Date.parse(future) + 3600000,
    };
  const put = (c) =>
    add("competitions", { kind: "Round", body: JSON.stringify(c) }, ref);
  put(round);
  add(
    "content",
    {
      kind: "Contest",
      body: JSON.stringify({
        title: round.title,
        start: future,
        date: new Date(round.end).toISOString(),
      }),
    },
    ref,
  );
  await judge("student", { action: "join", ref });
  assert.equal((await run("student", "eventStatus", { ref })).registered, true);
  assert.ok((await run("other", "cancelRegistration", { ref })).error);
  assert.ok((await run("student", "cancelRegistration", { ref })).ok);
  assert.equal(tables.competitions.has(hash("entry", ref, "student")), false);
  assert.equal(tables.activity.has(hash("cup-reg", ref, "student")), false);
  await judge("student", { action: "join", ref });
  put({ ...round, start: Date.now() - 200 });
  assert.ok((await run("student", "cancelRegistration", { ref })).error);
});
