import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { fixture } from "./member-fixture.mjs";
import { schema } from "../functions/api/operations-schema.mjs";
import { encodeMedia, status } from "../functions/api/operations.mjs";
const future = "2099-02-01T10:00:00Z",
  past = "2020-02-01T10:00:00Z";
const event = {
  title: "Fixture workshop",
  kind: "Event",
  date: future,
  text: "Test workshop",
  stage: "Registration open",
  capacity: "1",
};
function setup(t) {
  const f = fixture();
  t.after(f.restore);
  const ops = (user, section, op = "list", data = {}) =>
    f.run(user, "operations", { section, op, ...data });
  return { ...f, ops };
}
test("Only confirmed leads and staff have access, scoped to their division", async (t) => {
  const { ops, run } = setup(t);
  assert.equal(schema.length, 11);
  for (const table of schema) {
    assert.equal(table.row_security, false);
    assert.deepEqual(
      table.permissions,
      [
        "venues",
        "equipment",
        "resources",
        "gallery",
        "sponsors",
        "testimonials",
      ].includes(table.table_id)
        ? ['read("any")']
        : [],
    );
    assert.ok(
      (
        await ops("member", table.table_id, "list", {
          admin: true,
          leads: ["logistics", "pr"],
        })
      ).error,
    );
    assert.deepEqual((await ops("staff", table.table_id)).rows, []);
  }
  assert.equal((await run("logistics", "access")).admin, false);
  assert.deepEqual((await run("pr", "access")).leads, ["pr"]);
  assert.ok((await ops("pr", "attendance")).error);
  assert.ok((await ops("pr", "events", "save", event)).error);
  assert.ok((await ops("logistics", "subscribers")).error);
  assert.ok((await ops("logistics", "news", "save", {})).error);
  assert.ok(
    (
      await run("unverified", "proposeEvent", {
        title: "Title",
        description: "Text",
      })
    ).error,
  );
});
test("Review publishes only approved event fields with venue checks", async (t) => {
  const { ops, run, tables } = setup(t);
  const { key: proposal } = await run("student", "proposeEvent", {
    title: "Proposal",
    description: "Private notes",
    owner: "other",
  });
  assert.equal(tables.event_requests.get(proposal).owner, "student");
  assert.equal(tables.content.size, 0);
  const { key: venueId } = await ops("staff", "venues", "save", {
    title: "Room",
    location: "Test",
    directions: "Test",
    capacity: 4,
  });
  assert.ok(
    (
      await ops("logistics", "events", "save", {
        ...event,
        proposal,
        venueId,
        capacity: 10,
      })
    ).error,
  );
  const { key } = await ops("logistics", "events", "save", {
    ...event,
    proposal,
    venueId,
  });
  assert.equal(tables.event_requests.get(proposal).eventId, key);
  const row = tables.content.get(key);
  assert.equal(JSON.parse(row.body).stage, "Approved");
  assert.doesNotMatch(row.body, /student|Private notes/);
  assert.ok(
    (
      await run("staff", "publish", {
        kind: "Project",
        key,
        title: "X",
        text: "X",
      })
    ).error,
  );
  assert.ok((await run("student", "register", { ref: key })).error);
  assert.ok((await ops("staff", "venues", "delete", { key: venueId })).error);
  assert.ok(
    (await ops("staff", "event_requests", "decline", { key: proposal })).error,
  );
  assert.ok(
    (await ops("staff", "events", "save", { ...event, proposal })).error,
  );
  assert.equal(
    (await ops("logistics", "events", "save", { ...event, key })).key,
    key,
  );
  assert.ok((await run("student", "register", { ref: key })).ok);
});
test("One concurrent seat, private cancellation, deadlines and check-in", async (t) => {
  const { ops, run, tables } = setup(t);
  const { key: ref } = await ops("staff", "events", "save", event);
  const both = await Promise.all(
    ["a", "b"].map((u) => run(u, "register", { ref })),
  );
  assert.equal(both.filter((v) => v.ok).length, 1);
  const user = both[0].ok ? "a" : "b";
  assert.equal((await run("member", "eventStatus", { ref })).status, "Full");
  assert.ok(
    (await run("other", "cancelRegistration", { ref, owner: user })).error,
  );
  assert.ok((await run(user, "cancelRegistration", { ref })).ok);
  assert.equal((await run("member", "eventStatus", { ref })).status, "Open");
  assert.ok((await run("member", "register", { ref })).ok);
  const roster = await ops("logistics", "attendance", "roster", { ref });
  const { key } = roster.rows[0];
  assert.equal(roster.rows.length, 1);
  assert.ok(
    (await ops("logistics", "attendance", "mark", { ref, key, present: true }))
      .ok,
  );
  assert.ok((await run("member", "cancelRegistration", { ref })).error);
  assert.ok((await run("member", "volunteer", { ref, text: "Test" })).ok);
  assert.ok((await run("member", "feedback", { ref, rating: 5 })).error);
  assert.ok(
    (await ops("staff", "events", "report", { key: ref, outcome: "Test" }))
      .error,
  );
  await ops("staff", "events", "save", { ...event, key: ref, date: past });
  assert.ok(
    (
      await run("member", "feedback", {
        ref,
        rating: 5,
        comment: "Private review",
      })
    ).ok,
  );
  assert.ok(
    (await ops("staff", "events", "report", { key: ref, outcome: "Test" })).key,
  );
  const row = tables.content.get(ref);
  const report = JSON.parse(row.body).report;
  assert.equal(report.registrations, 1);
  assert.equal(report.attendance, 1);
  assert.doesNotMatch(row.body, /Private|member/);
  assert.equal(status({ ...event, deadline: past }, 0), "Closed");
  assert.equal(status({ ...event, stage: "Scheduled" }, 0), "Closed");
  assert.equal(
    [...tables.activity.values()].some((r) => r.kind === "EventLock"),
    false,
  );
});
test("PR checks HTTPS, YouTube, consent, token privacy and inbox read state", async (t) => {
  const { ops, add, tables } = setup(t);
  const { key: ref } = await ops("staff", "events", "save", event);
  const data = { title: "Test", ref };
  assert.ok(
    (
      await ops("pr", "gallery", "save", {
        ...data,
        videoUrl: "https://youtube.com.invalid/",
      })
    ).error,
  );
  assert.ok(
    (
      await ops("pr", "gallery", "save", {
        ...data,
        videoUrl: "https://youtu.be/01234567890",
      })
    ).key,
  );
  assert.ok(
    (
      await ops("pr", "news", "save", {
        ...data,
        kind: "Social",
        text: "Test",
        url: "javascript:void(0)",
      })
    ).error,
  );
  assert.ok(
    (
      await ops("pr", "news", "save", {
        ...data,
        kind: "Announcement",
        text: "Test",
      })
    ).key,
  );
  const { $id: key } = add("contact_messages", { status: "New" });
  await ops("pr", "contact_messages", "read", { key });
  assert.equal(tables.contact_messages.get(key).status, "Read");
  const subscriber = {
    email: "test@example.org",
    consentedAt: past,
    tokenHash: "SECRET",
  };
  add("subscribers", subscriber);
  add("subscribers", { ...subscriber, unsubscribedAt: future });
  const list = await ops("pr", "subscribers");
  assert.equal(list.rows.length, 1);
  assert.doesNotMatch(JSON.stringify(list), /SECRET/);
});
test("Public gallery strips metadata and bounds the image size", async () => {
  const bytes = await sharp({
    create: { width: 2000, height: 100, channels: 3, background: "orange" },
  })
    .withMetadata()
    .jpeg()
    .toBuffer();
  const out = await sharp(
    await encodeMedia(bytes.toString("base64")),
  ).metadata();
  assert.equal(out.format, "webp");
  assert.equal(out.width, 1800);
  assert.equal(out.exif, undefined);
  await assert.rejects(() => encodeMedia("abcd"));
});
