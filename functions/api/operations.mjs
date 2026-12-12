import { unsubscribeURL } from "./media.mjs";
import { field, hash, id, Invalid } from "../runtime.mjs";
import { definitions, published } from "./operations-schema.mjs";
const logistics = [
  "events",
  "venues",
  "equipment",
  "event_requests",
  "attendance",
  "feedback",
  "resources",
  "volunteers",
];
const pr = [
  "news",
  "gallery",
  "sponsors",
  "testimonials",
  "contact_messages",
  "subscribers",
];
const news = ["Announcement", "Result", "Social"];
const events = ["Event", "Hackathon"];
const stages = [
  "Proposed",
  "Approved",
  "Scheduled",
  "Registration open",
  "Closed",
];
const files = "/storage/buckets/assets/files";
const path = (t) => "/tablesdb/cicada/tables/" + t + "/rows";
const value = (r) => JSON.parse(r.body);
const ensure = (ok, message = "Invalid request.") => {
  if (!ok) throw new Invalid(message);
};
const optional = (s, max) => (s?.trim() ? field(s, max) : "");
const iso = (s) => {
  const n = Date.parse(s);
  ensure(Number.isFinite(n), "Choose a valid date.");
  return new Date(n).toISOString();
};
const integer = (v, min = 1, max = 100000) => {
  const n = Number(v);
  ensure(
    Number.isSafeInteger(n) && n >= min && n <= max,
    "Check the number entered.",
  );
  return n;
};
function link(s, youtube = false) {
  if (!s) return "";
  let u;
  try {
    u = new URL(s);
  } catch {
    throw new Invalid("Enter an HTTPS link.");
  }
  ensure(
    u.protocol === "https:" && !u.username && !u.password,
    "Enter an HTTPS link.",
  );
  if (youtube) {
    ensure(
      ["youtu.be", "www.youtube.com", "youtube.com", "m.youtube.com"].includes(
        u.hostname,
      ),
      "Use a YouTube link.",
    );
    const video =
      u.hostname === "youtu.be"
        ? u.pathname.slice(1)
        : u.pathname === "/watch"
          ? u.searchParams.get("v")
          : u.pathname.match(
              /^\/(?:shorts|live|embed)\/([a-zA-Z0-9_-]{11})$/,
            )?.[1];
    ensure(
      video && /^[a-zA-Z0-9_-]{11}$/.test(video),
      "Use a link to a YouTube video.",
    );
    return "https://www.youtube.com/watch?v=" + video;
  }
  return s;
}
export async function query(ctx, table, filters = {}, cursor, limit = 100) {
  const q = new URLSearchParams();
  const rules = Object.entries(filters).map(([attribute, v]) => ({
    method: "equal",
    attribute,
    values: Array.isArray(v) ? v : [v],
  }));
  rules.push(
    { method: "orderDesc", attribute: "$sequence" },
    { method: "limit", values: [limit] },
  );
  if (cursor) rules.push({ method: "cursorAfter", values: [id(cursor)] });
  for (const r of rules) q.append("queries[]", JSON.stringify(r));
  return ctx.call(path(table) + "?" + q);
}
function put(ctx, t, data, key, replace = false) {
  return ctx.call(
    path(t) + (key && replace ? "/" + id(key) : ""),
    replace ? "PUT" : "POST",
    { data, permissions: [], ...(replace ? {} : { rowId: key || "unique()" }) },
  );
}
export async function event(ctx, ref, includeContest = false) {
  const row = await ctx.get("content", id(ref));
  ensure(
    events.includes(row.kind) || (includeContest && row.kind === "Contest"),
    "Choose an event.",
  );
  return { ...value(row), kind: row.kind };
}
const count = async (ctx, ref) =>
  (await query(ctx, "activity", { kind: "Registration", ref }, null, 1)).total;
export function status(e, n, now = Date.now()) {
  if (
    (e.stage && e.stage !== "Registration open") ||
    !(Date.parse(e.date) > now) ||
    !(Date.parse(e.deadline || e.date) > now)
  )
    return "Closed";
  return e.capacity && n >= e.capacity ? "Full" : "Open";
}
// Unique creation serializes capacity checks, cancellation and event edits.
// A timed-out execution cannot run past the existing 15-second function limit.
async function exclusive(ctx, ref, fn) {
  const key = hash("event-write", ref);
  try {
    await ctx.save("activity", "EventLock", ref, {}, key);
  } catch (e) {
    const row = await ctx.get("activity", key, true);
    if (
      row?.kind !== "EventLock" ||
      !(Date.now() - Date.parse(row.$createdAt) > 60000)
    )
      throw new Invalid("Another change is in progress. Please try again.");
    // Only one waiter may retire the same abandoned lock.
    const recovery = hash("retire", key, row.$createdAt);
    await ctx.save("activity", "EventLock", ref, {}, recovery);
    try {
      const latest = await ctx.get("activity", key, true);
      ensure(
        latest?.$createdAt === row.$createdAt,
        "Another change is in progress. Please try again.",
      );
      await ctx.remove("activity", key);
      await ctx.save("activity", "EventLock", ref, {}, key);
    } finally {
      await ctx.remove("activity", recovery, true);
    }
  }
  try {
    return await fn();
  } finally {
    await ctx.remove("activity", key, true);
  }
}
// Only the availability flag changes on a booking. Never copy the member
// or the private roster onto a public content record.
async function availability(ctx, ref, event, full) {
  if (!event.capacity || !!event.full === full) return;
  const { kind, ...body } = event;
  await ctx.call(path("content") + "/" + ref, "PATCH", {
    data: { body: JSON.stringify({ ...body, full }) },
  });
}
async function contestBooking(ctx, ref) {
  const { get, uid, input, remove } = ctx;
  const key = hash("entry", ref, uid),
    registration = hash("cup-reg", ref, uid);
  const round = await get("competitions", ref);
  ensure(round.kind === "Round");
  const config = value(round);
  const entrant = await get("competitions", key, true);
  const joined =
    entrant?.kind === "Entrant" && entrant.owner === uid && entrant.ref === ref;
  const open =
    config.state === "published" && !config.paused && Date.now() < config.end;
  if (input.action === "eventStatus")
    return { registered: joined, status: open ? "Open" : "Closed" };
  ensure(
    input.action === "cancelRegistration" &&
      joined &&
      !value(entrant).reason &&
      open &&
      Date.now() < config.start,
    "Only upcoming competition registrations can be cancelled.",
  );
  ensure(
    !(await get("attendance", hash("attendance", ref, registration), true)),
    "Attendance has already been marked.",
  );
  await remove("activity", registration, true);
  await remove("competitions", key);
  return { ok: true };
}
export async function registration(ctx) {
  const { input: i, uid, name, save, get, remove } = ctx,
    ref = id(i.ref),
    key = hash(uid, ref);
  const e = await event(ctx, ref, true);
  if (e.kind === "Contest")
    return i.action === "eventStatus"
      ? contestBooking(ctx, ref)
      : exclusive(ctx, ref, () => contestBooking(ctx, ref));
  if (i.action === "eventStatus") {
    const row = await get("activity", key, true);
    const registered =
      row?.kind === "Registration" && row.owner === uid && row.ref === ref;
    const n = e.capacity ? await count(ctx, ref) : 0;
    return {
      status: status(e, n),
      ...(e.capacity ? { remaining: Math.max(0, e.capacity - n) } : {}),
      registered,
      team: registered ? value(row).team : "",
    };
  }
  const change = async () => {
    const latest = await event(ctx, ref);
    if (i.action === "cancelRegistration") {
      const current = await get("activity", key);
      ensure(
        current.kind === "Registration" &&
          current.owner === uid &&
          current.ref === ref,
        "Registration unavailable.",
      );
      ensure(Date.parse(latest.date) > Date.now(), "This event has started.");
      ensure(
        !(await get("attendance", hash("attendance", ref, key), true)),
        "Attendance has already been marked.",
      );
      ensure(
        !(await get("activity", hash("project", uid, ref), true)),
        "Contact the club about a submitted project.",
      );
      await remove("activity", key);
      if (latest.full) await availability(ctx, ref, latest, false);
      return { ok: true };
    }
    const booked = latest.capacity ? await count(ctx, ref) : 0;
    const current = status(latest, booked);
    if (current === "Full") await availability(ctx, ref, latest, true);
    ensure(
      current === "Open",
      current === "Full" ? "This event is full." : "Registration is closed.",
    );
    const team = latest.kind === "Hackathon" ? field(i.team, 60) : "";
    await save(
      "activity",
      "Registration",
      ref,
      { title: latest.title, name, team },
      key,
    );
    await availability(ctx, ref, latest, booked + 1 >= latest.capacity);
    return { ok: true };
  };
  return e.capacity || e.stage || i.action === "cancelRegistration"
    ? exclusive(ctx, ref, change)
    : change();
}
export async function encodeMedia(raw) {
  ensure(
    typeof raw === "string" &&
      raw.length < 2800000 &&
      /^[A-Za-z0-9+/]+=*$/.test(raw),
    "Choose a photo under 2 MB.",
  );
  try {
    const sharp = (await import("sharp")).default;
    const img = sharp(Buffer.from(raw, "base64"), {
      limitInputPixels: 16000000,
      failOn: "error",
    });
    const meta = await img.metadata();
    ensure(["jpeg", "webp", "png"].includes(meta.format) && !(meta.pages > 1));
    const out = await img
      .rotate()
      .resize({
        width: 1800,
        height: 1800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
    ensure(out.length <= 2000000);
    return out;
  } catch {
    throw new Invalid("Choose a smaller still JPEG, PNG or WebP image.");
  }
}
async function upload(ctx, raw) {
  const form = new FormData();
  form.append("fileId", "unique()");
  form.append(
    "file",
    new Blob([await encodeMedia(raw)], { type: "image/webp" }),
    "club-media.webp",
  );
  form.append("permissions[]", 'read("any")');
  return (await ctx.call(files, "POST", form)).$id;
}
async function catalog(ctx, t) {
  const i = ctx.input,
    k = i.key ? id(i.key) : undefined;
  const old = k ? await ctx.get(t, k) : null;
  if (i.op === "delete") {
    ensure(old);
    if (t === "venues") {
      const equipment = await query(ctx, "equipment", { venue: k }, null, 1);
      ensure(!equipment.total, "Move the equipment to another venue first.");
      let cursor;
      do {
        const page = await query(ctx, "content", { kind: events }, cursor);
        ensure(
          !page.rows.some((r) => value(r).venueId === k),
          "This venue is linked to an event.",
        );
        cursor = page.rows.length === 100 ? page.rows.at(-1).$id : null;
      } while (cursor);
    }
    await ctx.remove(t, k);
    if (old.fileId)
      await ctx.call(files + "/" + id(old.fileId), "DELETE", null, false, true);
    return { ok: true };
  }
  ensure(i.op === "save");
  const data = {};
  for (const [f, len] of Object.entries(definitions[t])) {
    if (f === "fileId") continue;
    data[f] =
      len === "integer"
        ? integer(i[f])
        : len < 0
          ? optional(i[f], -len)
          : field(i[f], len);
    if (["url", "mapUrl", "videoUrl"].includes(f))
      data[f] = link(data[f], f === "videoUrl");
  }
  if (data.venue) await ctx.get("venues", id(data.venue));
  if (data.ref) await event(ctx, data.ref, true);
  let added;
  if (["gallery", "sponsors"].includes(t)) {
    ensure(!i.image || !data.videoUrl, "Choose a photo or a video link.");
    ensure(
      i.image || data.videoUrl || old?.fileId,
      "Choose an image or YouTube link.",
    );
    if (i.image) added = await upload(ctx, i.image);
    data.fileId = data.videoUrl ? "" : added || old?.fileId;
  }
  let row;
  try {
    row = await put(ctx, t, data, k, !!k);
  } catch (e) {
    if (added)
      await ctx.call(files + "/" + id(added), "DELETE", null, false, true);
    throw e;
  }
  if (old?.fileId && data.fileId !== old.fileId)
    await ctx.call(files + "/" + id(old.fileId), "DELETE", null, false, true);
  return { key: row.$id };
}
async function writeEvent(ctx) {
  const { input: i, save, get } = ctx;
  const requestKey = i.proposal ? id(i.proposal) : null;
  ensure(!(requestKey && i.key));
  const k = i.key
    ? id(i.key)
    : requestKey
      ? hash("approved", requestKey)
      : null;
  const write = async () => {
    const proposal = requestKey
      ? await get("event_requests", requestKey)
      : null;
    if (proposal)
      ensure(proposal.stage === "Proposed", "Request already reviewed.");
    const old = i.key ? await event(ctx, k) : null;
    if (proposal && (await get("content", k, true))) {
      // A previous execution may have published before the private update failed.
      await event(ctx, k);
      await ctx.call(path("event_requests") + "/" + requestKey, "PATCH", {
        data: { stage: "Approved", eventId: k },
      });
      return { key: k };
    }
    if (i.op === "report") {
      ensure(
        old && Date.parse(old.end || old.date) <= Date.now(),
        "Reports open after the event ends.",
      );
      const [registered, present] = await Promise.all([
        count(ctx, k),
        query(ctx, "attendance", { ref: k }, null, 1),
      ]);
      const { kind, ...body } = old;
      body.report = {
        registrations: registered,
        attendance: present.total,
        outcome: field(i.outcome, 900),
        publishedAt: new Date().toISOString(),
      };
      ensure(
        JSON.stringify(body).length <= 6000,
        "Shorten the report or event description.",
      );
      await save("content", kind, "club", body, k, true);
      return { key: k };
    }
    ensure(
      i.op === "save" &&
        events.includes(i.kind) &&
        (!old || old.kind === i.kind),
    );
    const stage = proposal ? "Approved" : field(i.stage, 32);
    ensure(stages.includes(stage));
    const venueId = i.venueId ? id(i.venueId) : "",
      v = venueId ? await get("venues", venueId) : null;
    const capacity = i.capacity ? integer(i.capacity) : v?.capacity || 0;
    ensure(!v || capacity <= v.capacity, "Capacity exceeds the venue limit.");
    const date = iso(i.date),
      deadline = i.deadline ? iso(i.deadline) : date;
    ensure(deadline <= date, "Registration cannot close after the event.");
    const end = i.end ? iso(i.end) : "";
    ensure(!end || end > date, "The end must be after the start.");
    const booked = old && capacity ? await count(ctx, k) : 0;
    if (old && capacity)
      ensure(
        capacity >= booked,
        "Capacity is below the current registration count.",
      );
    const body = {
      title: field(i.title, 90),
      text: field(i.text, 1200),
      date,
      end,
      full: !!capacity && booked >= capacity,
      stage,
      capacity,
      deadline,
      venueId,
      venue: v?.title || optional(i.venue, 160),
      fee: optional(i.fee, 100),
      audience: optional(i.audience, 260),
      schedule: optional(i.schedule, 1000),
      faq: optional(i.faq, 900),
      ...(old?.report ? { report: old.report } : {}),
    };
    ensure(JSON.stringify(body).length <= 6000, "Shorten the event details.");
    const row = await save(
      "content",
      i.kind,
      "club",
      body,
      k || undefined,
      !!i.key,
    );
    if (proposal)
      await ctx.call(path("event_requests") + "/" + requestKey, "PATCH", {
        data: { stage: "Approved", eventId: k },
      });
    return { key: k || row.$id };
  };
  return k ? exclusive(ctx, k, write) : write();
}
export async function operations(ctx) {
  const { input: i, uid, get, remove, save, admin, leads } = ctx;
  if (i.action === "proposeEvent") {
    const r = await put(ctx, "event_requests", {
      owner: uid,
      title: field(i.title, 90),
      description: field(i.description, 1200),
      preferredDate: i.preferredDate ? iso(i.preferredDate) : "",
      stage: "Proposed",
    });
    return { key: r.$id };
  }
  if (i.action === "volunteer" || i.action === "feedback") {
    const ref = id(i.ref);
    if (i.action === "volunteer" && ref === "club") {
      await save(
        "activity",
        "Volunteer",
        ref,
        {
          name: ctx.name,
          title: "General volunteering",
          text: field(i.text, 500),
        },
        hash("volunteer", uid, ref),
        true,
      );
      return { ok: true };
    }
    const e = await event(ctx, ref, true);
    if (i.action === "feedback") {
      ensure(
        Date.parse(e.end || e.date) <= Date.now(),
        "Feedback opens after the event.",
      );
      await put(
        ctx,
        "feedback",
        {
          owner: uid,
          ref,
          rating: integer(i.rating, 1, 5),
          comment: optional(i.comment, 1000),
        },
        hash("feedback", uid, ref),
        true,
      );
    } else {
      ensure(
        Date.parse(e.start || e.date) > Date.now(),
        "Volunteer sign-up has closed.",
      );
      await save(
        "activity",
        "Volunteer",
        ref,
        { name: ctx.name, title: e.title, text: field(i.text, 500) },
        hash("volunteer", uid, ref),
        true,
      );
    }
    return { ok: true };
  }
  const t = i.section,
    area = logistics.includes(t) ? "logistics" : pr.includes(t) ? "pr" : null;
  ensure(
    area &&
      (admin() ||
        leads.includes(area) ||
        (t === "events" && i.op === "list" && leads.includes("pr"))),
    "Division access required.",
  );
  if (i.op === "list") {
    const content = t === "events" || t === "news";
    const table = content ? "content" : t === "volunteers" ? "activity" : t;
    const filters = content
      ? { kind: t === "news" ? news : [...events, "Contest"] }
      : t === "volunteers"
        ? { kind: "Volunteer" }
        : {};
    const result = await query(ctx, table, filters, i.cursor);
    return {
      rows: result.rows
        .filter(
          (r) => t !== "subscribers" || (!r.unsubscribedAt && r.consentedAt),
        )
        .map((r) => {
          const key = r.$id,
            created = r.$createdAt;
          if (content || t === "volunteers")
            return { ...value(r), kind: r.kind, key, created, ref: r.ref };
          if (t === "subscribers")
            return {
              key,
              email: r.email,
              consentedAt: r.consentedAt,
              ...(i.exportCSV === true
                ? { unsubscribeUrl: unsubscribeURL(r) }
                : {}),
            };
          const row = { key, created };
          for (const f of Object.keys(definitions[t]))
            if (!["owner", "markedBy"].includes(f)) row[f] = r[f];
          return row;
        }),
      cursor: result.rows.length === 100 ? result.rows.at(-1).$id : null,
    };
  }
  if (published.includes(t)) return catalog(ctx, t);
  if (t === "events") return writeEvent(ctx);
  if (t === "news") {
    const key = i.key ? id(i.key) : undefined;
    if (key) ensure(news.includes((await get("content", key)).kind));
    if (i.op === "delete" && key) {
      await remove("content", key);
      return { ok: true };
    }
    ensure(news.includes(i.kind) && i.op === "save");
    const url = i.kind === "Social" ? link(field(i.url, 600)) : "";
    const row = await save(
      "content",
      i.kind,
      "club",
      { title: field(i.title, 90), text: field(i.text, 1200), url },
      key,
      !!key,
    );
    return { key: row.$id };
  }
  if (t === "attendance") {
    const ref = id(i.ref);
    await event(ctx, ref, true);
    if (i.op === "roster") {
      const [people, marks] = await Promise.all([
        query(ctx, "activity", { kind: "Registration", ref }, i.cursor),
        query(ctx, t, { ref }, null, 100),
      ]);
      const present = new Set(marks.rows.map((r) => r.registration));
      let page = marks.rows;
      while (page.length === 100) {
        page = (await query(ctx, t, { ref }, page.at(-1).$id)).rows;
        for (const mark of page) present.add(mark.registration);
      }
      return {
        rows: people.rows.map((r) => ({
          key: r.$id,
          name: value(r).name,
          team: value(r).team,
          present: present.has(r.$id),
        })),
        cursor: people.rows.length === 100 ? people.rows.at(-1).$id : null,
      };
    }
    ensure(i.op === "mark" && typeof i.present === "boolean");
    return exclusive(ctx, ref, async () => {
      const k = id(i.key),
        reg = await get("activity", k);
      ensure(
        reg.kind === "Registration" && reg.ref === ref,
        "Choose a registered member.",
      );
      if (i.ticket)
        ensure(
          i.ticket === hash("ticket", reg.$id, reg.$createdAt),
          "Invalid or expired ticket.",
        );
      const key = hash("attendance", ref, k);
      if (i.present)
        await put(ctx, t, { ref, registration: k, markedBy: uid }, key, true);
      else await remove(t, key, true);
      return { ok: true };
    });
  }
  if (t === "event_requests" && i.op === "decline") {
    const k = id(i.key);
    return exclusive(ctx, hash("approved", k), async () => {
      ensure(
        (await get(t, k)).stage === "Proposed" &&
          !(await get("content", hash("approved", k), true)),
        "Already reviewed.",
      );
      await ctx.call(path(t) + "/" + k, "PATCH", {
        data: { stage: "Declined" },
      });
      return { ok: true };
    });
  }
  if (t === "contact_messages" && i.op === "read") {
    await ctx.call(path(t) + "/" + id(i.key), "PATCH", {
      data: { status: "Read" },
    });
    return { ok: true };
  }
  throw new Invalid("Unknown operation.");
}
