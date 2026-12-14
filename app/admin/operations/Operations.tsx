"use client";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { Scanner } from "../../EventTools";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarDays,
  Inbox,
  UsersRound,
  ClipboardCheck,
  MessagesSquare,
  MapPin,
  Package,
  Files,
  Newspaper,
  Images,
  Handshake,
  Quote,
  Mail,
  Mails,
  Plus,
  Download,
  X,
  ShieldCheck,
  LockKeyhole,
  Globe,
  Search,
} from "lucide-react";
import { request, photoURL, dateLabel, type Student } from "../../../lib/club";
import { admit } from "../../../lib/auth";
import SignIn from "../../SignIn";

const groups = [
  {
    key: "logistics",
    title: "Logistics & Operations",
    items: [
      [
        "events",
        "Events",
        CalendarDays,
        "Create an event, update its stage or publish a report.",
      ],
      [
        "event_requests",
        "Event requests",
        Inbox,
        "Review member proposals. Approval creates a public event.",
      ],
      [
        "attendance",
        "Attendance",
        ClipboardCheck,
        "Choose an event to check in registered members.",
      ],
      [
        "volunteers",
        "Volunteers",
        UsersRound,
        "Filter member offers to help by event.",
      ],
      [
        "feedback",
        "Feedback",
        MessagesSquare,
        "Read post-event ratings and comments.",
      ],
      [
        "venues",
        "Venues",
        MapPin,
        "Publish locations, capacity and directions.",
      ],
      [
        "equipment",
        "Equipment",
        Package,
        "List available equipment and how to request it.",
      ],
      [
        "resources",
        "Resources",
        Files,
        "Share public links to guides and downloads.",
      ],
    ],
  },
  {
    key: "pr",
    title: "PR & Media",
    items: [
      [
        "news",
        "News & social",
        Newspaper,
        "Publish announcements, results and social links.",
      ],
      [
        "gallery",
        "Gallery",
        Images,
        "Add approved photos or YouTube highlights to an event.",
      ],
      [
        "sponsors",
        "Partners",
        Handshake,
        "Publish approved sponsor and partner logos.",
      ],
      [
        "testimonials",
        "Testimonials",
        Quote,
        "Share quotes with permission from the contributor.",
      ],
      [
        "contact_messages",
        "Messages",
        Mail,
        "Review sponsor, media and general enquiries.",
      ],
      [
        "subscribers",
        "Subscribers",
        Mails,
        "Export active subscribers with recorded consent. Include each recipient’s individual unsubscribe link in every email.",
      ],
    ],
  },
] as const;
type Row = {
  key: string;
  kind?: string;
  name?: string;
  title?: string;
  created?: string;
  date?: string;
  preferredDate?: string;
  ref?: string;
  fileId?: string;
  email?: string;
  consentedAt?: string;
  unsubscribeUrl?: string;
  present?: boolean;
  report?: { attendance: number; registrations: number; outcome: string };
  [property: string]: unknown;
};
type Draft = { section: string; row?: Row; proposal?: Row; report?: boolean };
type Field = [string, string, number | string, boolean?];
const title: Field = ["title", "Title", 90],
  text: Field = ["text", "Description", -1200],
  ref: Field = ["ref", "Event", "events"];
const forms: Record<string, Field[]> = {
  events: [
    ["kind", "Format", "Event|Hackathon"],
    title,
    text,
    ["stage", "Stage", "Proposed|Approved|Scheduled|Registration open|Closed"],
    ["date", "Start time · local time", "datetime-local"],
    ["end", "End time · local time", "datetime-local", true],
    [
      "deadline",
      "Registration deadline · defaults to start",
      "datetime-local",
      true,
    ],
    ["venueId", "Venue", "venues", true],
    ["venue", "Other location or online venue", 160, true],
    [
      "capacity",
      "Places · defaults to venue limit or unlimited",
      "number",
      true,
    ],
    ["fee", "Fee information", 100, true],
    ["audience", "Who can attend", 260, true],
    ["schedule", "Schedule", -1000, true],
    ["faq", "Frequently asked questions", -900, true],
  ],
  venues: [
    title,
    ["capacity", "Capacity", "number"],
    ["location", "Location", 200],
    ["directions", "Directions", -600],
    ["mapUrl", "Map link", "url", true],
    ["requestNote", "How to request", -500, true],
  ],
  equipment: [
    title,
    ["quantity", "Quantity", "number"],
    ["venue", "Storage location", "venues", true],
    ["requestNote", "How to request", -500],
  ],
  resources: [
    title,
    ["url", "Download link", "url"],
    ["description", "Description", -400, true],
  ],
  news: [
    ["kind", "Type", "Announcement|Result|Social"],
    title,
    text,
    ["url", "Social post link", "url"],
  ],
  gallery: [
    ref,
    title,
    ["caption", "Caption", -500, true],
    ["videoUrl", "YouTube link instead of a photo", "url", true],
    ["image", "Photo", "file", true],
  ],
  sponsors: [
    ["title", "Partner name", 100],
    ["url", "Website", "url", true],
    ["image", "Logo", "file"],
  ],
  testimonials: [
    ["quote", "Quote", -700],
    ["attribution", "Attribution", 120],
    ["ref", "Event", "events", true],
  ],
  report: [["outcome", "Event outcome", -900]],
};
const singular: Record<string, string> = {
  events: "event",
  venues: "venue",
  equipment: "equipment",
  resources: "resource",
  news: "post",
  gallery: "highlight",
  sponsors: "partner",
  testimonials: "testimonial",
};
function localDate(value: string) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
async function compress(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 15000000
  )
    throw Error("Choose a JPEG, PNG or WebP up to 15 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const raw = canvas.toDataURL("image/webp", 0.83).split(",")[1];
  if (!raw || raw.length > 2600000) throw Error("Choose a smaller image.");
  return raw;
}
async function load(section: string, ref?: string, exportCSV = false) {
  const rows: Row[] = [];
  let cursor: string | undefined;
  do {
    const page = await request({
      action: "operations",
      section,
      op: ref ? "roster" : "list",
      exportCSV,
      ref,
      cursor,
    });
    rows.push(...page.rows);
    cursor = page.cursor;
  } while (cursor);
  return rows;
}
async function download() {
  const safe = (s = "") =>
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  const rows = await load("subscribers", undefined, true);
  const csv = [
    "email,consented_at,unsubscribe_url",
    ...rows.map((r) =>
      [safe(r.email), safe(r.consentedAt), safe(r.unsubscribeUrl)].join(","),
    ),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "cicada-subscribers.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Editor({
  draft,
  events,
  venues,
  close,
  refresh,
}: {
  draft: Draft;
  events: Row[];
  venues: Row[];
  close: () => void;
  refresh: (s: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { section, row, proposal, report } = draft;
  const [kind, setKind] = useState(row?.kind || "Announcement");
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    wait(true);
    warn("");
    try {
      const values: Record<string, string> = {};
      for (const [key, value] of data) {
        if (typeof value === "string")
          values[key] =
            value && ["date", "deadline", "end"].includes(key)
              ? new Date(value).toISOString()
              : value;
        else if (value.size) values.image = await compress(value);
      }
      await request({
        ...values,
        action: "operations",
        section,
        op: report ? "report" : "save",
        key: row?.key,
        proposal: proposal?.key,
      });
      close();
      refresh(
        proposal ? "Request approved. The event is now public." : "Published.",
      );
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please try again.");
      wait(false);
    }
  }
  const initial: Row = row || {
    key: "",
    title: proposal?.title,
    text: proposal?.description,
    date: proposal?.preferredDate,
  };
  return (
    <dialog
      ref={dialog}
      className="panel"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-labelledby="editorTitle"
    >
      <button
        className="close"
        disabled={busy}
        aria-label="Close editor"
        onClick={close}
      >
        <X />
      </button>
      <div className="kicker">
        <span />
        Public content
      </div>
      <h2 id="editorTitle">
        {proposal
          ? "Review proposal"
          : report
            ? "Publish report"
            : (row ? "Edit " : "Add ") + singular[section]}
      </h2>
      {proposal && (
        <p>
          Check the description for personal details before publishing. The
          event will start at the Approved stage.
        </p>
      )}
      {report && (
        <p>
          Publishing adds the current registration and attendance counts to the
          outcome for {row?.title}. Individual names stay private.
        </p>
      )}
      <form onSubmit={publish}>
        {forms[report ? "report" : section].map(
          ([name, label, type, optional]) => {
            if (
              (name === "stage" && proposal) ||
              (section === "news" && name === "url" && kind !== "Social")
            )
              return null;
            const raw = String(
              (report
                ? row?.report?.outcome
                : name === "deadline" && initial.deadline === initial.date
                  ? ""
                  : name === "venue" && initial.venueId
                    ? ""
                    : name === "stage" && row && !initial.stage
                      ? "Registration open"
                      : initial[name]) || "",
            );
            const required = !(optional || (type === "file" && row?.fileId));
            const attrs = {
              name,
              required,
              defaultValue:
                type === "datetime-local"
                  ? localDate(raw)
                  : type === "number" && raw === "0"
                    ? ""
                    : raw,
            };
            const choices =
              type === "events" ? events : type === "venues" ? venues : null;
            return (
              <label key={name}>
                {label}
                {!required && " (optional)"}
                {typeof type === "number" ? (
                  type < 0 ? (
                    <textarea {...attrs} maxLength={-type} />
                  ) : (
                    <input {...attrs} maxLength={type} />
                  )
                ) : choices ? (
                  <select {...attrs}>
                    <option value="">
                      Select {type === "events" ? "event" : "venue"}
                    </option>
                    {choices.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                ) : type.includes("|") ? (
                  <select
                    {...attrs}
                    onChange={(e) => {
                      if (name === "kind") setKind(e.target.value);
                    }}
                  >
                    {type
                      .split("|")
                      .filter(
                        (v) =>
                          section !== "events" ||
                          !row ||
                          name !== "kind" ||
                          v === row.kind,
                      )
                      .map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                  </select>
                ) : type === "file" ? (
                  <>
                    <input
                      name={name}
                      required={required}
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                    />
                    <small>
                      JPEG, PNG or WebP up to 15 MB. Only upload images cleared
                      for public use.
                    </small>
                  </>
                ) : (
                  <input
                    {...attrs}
                    type={type}
                    min={type === "number" ? 1 : undefined}
                    max={type === "number" ? 100000 : undefined}
                    placeholder={type === "url" ? "https://" : undefined}
                  />
                )}
              </label>
            );
          },
        )}
        {error && <div role="alert">{error}</div>}
        <button disabled={busy} className="btn primary">
          {busy
            ? "Publishing…"
            : proposal
              ? "Approve and publish"
              : report
                ? "Publish report"
                : "Publish"}
        </button>
      </form>
    </dialog>
  );
}
export default function Operations() {
  const [user, setUser] = useState<Student | null>();
  useEffect(() => {
    admit()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  if (user === undefined) return <p role="status">Checking access…</p>;
  if (!user)
    return (
      <div className="opsGate">
        <SignIn done={setUser} />
      </div>
    );
  const visible = groups.filter(
    (g) => user.admin || user.leads?.includes(g.key),
  );
  if (!visible.length && user.leads?.includes("ai"))
    return (
      <div className="opsGate">
        <Link className="btn primary" href="/divisions/ai#lead">
          Open Swarm Mind lead desk
        </Link>
      </div>
    );
  if (!visible.length)
    return (
      <p role="alert">
        This area requires an administrator or division lead role.
      </p>
    );
  return (
    <>
      {(user.admin || user.leads?.includes("ai")) && (
        <div className="frame">
          <Link className="link" href="/divisions/ai#lead">
            AI &amp; Data Science · Swarm Mind lead desk ↗
          </Link>
        </div>
      )}
      <Desk groupsVisible={visible} admin={user.admin} />
    </>
  );
}
function Desk({
  groupsVisible,
  admin,
}: {
  groupsVisible: (typeof groups)[number][];
  admin: boolean;
}) {
  const [section, setSection] = useState<string>(groupsVisible[0].items[0][0]);
  const current = groupsVisible.find((g) =>
    g.items.some((i) => i[0] === section),
  )!;
  const [, label, Icon, hint] = current.items.find((i) => i[0] === section)!;
  function select(key: string) {
    setSection(key);
  }
  return (
    <div className="opsLayout">
      <aside aria-label="Operations menu">
        {groupsVisible.map((group) => (
          <div key={group.key}>
            <h2>{group.title}</h2>
            {group.items.map(([key, name, Symbol]) => (
              <button
                key={key}
                aria-current={section === key ? "page" : undefined}
                onClick={() => select(key)}
              >
                <Symbol size={17} />
                {name}
              </button>
            ))}
          </div>
        ))}
      </aside>
      <select
        className="opsSelect"
        aria-label="Manage section"
        value={section}
        onChange={(e) => select(e.target.value)}
      >
        {groupsVisible.map((group) => (
          <optgroup key={group.key} label={group.title}>
            {group.items.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="opsMain">
        <div className="opsHeading">
          <Icon size={28} />
          <h2>{label}</h2>
        </div>
        <p>{hint}</p>
        <Records key={section} section={section} admin={admin} label={label} />
      </div>
    </div>
  );
}
function Records({
  section,
  admin,
  label,
}: {
  section: string;
  admin: boolean;
  label: string;
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [events, setEvents] = useState<Row[]>([]),
    [venues, setVenues] = useState<Row[]>([]);
  const [ref, choose] = useState(""),
    [filter, search] = useState("");
  const [draft, edit] = useState<Draft>();
  const [revision, update] = useState(0);
  const [loading, setLoading] = useState(true),
    [busy, wait] = useState(false),
    [note, say] = useState("");
  const [failed, setFailed] = useState(false);
  const [openedAt] = useState(Date.now);
  const roster = section === "attendance";
  const related =
    roster ||
    ["gallery", "feedback", "testimonials", "volunteers"].includes(section);
  const publicData = !!forms[section];
  useEffect(() => {
    let live = true;
    Promise.all([
      roster && !ref ? [] : load(section, roster ? ref : undefined),
      related ? load("events") : [],
      ["events", "event_requests", "equipment"].includes(section)
        ? load("venues")
        : [],
    ])
      .then(([result, events, venues]) => {
        if (!live) return;
        setRows(result);
        setEvents(events);
        setVenues(venues);
      })
      .catch((e) => {
        if (live) {
          setFailed(true);
          say(e.message);
        }
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [section, roster, ref, related, revision]);
  function refresh(s: string) {
    say(s);
    setFailed(false);
    setLoading(true);
    update((x) => x + 1);
  }
  async function mutate(op: string, row?: Row) {
    if (
      ["delete", "decline"].includes(op) &&
      !confirm(
        op === "delete"
          ? "Remove this public entry?"
          : "Decline this proposal?",
      )
    )
      return;
    wait(true);
    say("");
    try {
      if (op === "export") {
        await download();
        say("Exported active subscribers. Keep this file private.");
      } else {
        await request({
          action: "operations",
          section,
          op,
          key: row?.key,
          ref,
          present: !row?.present,
        });
        refresh("Updated.");
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not save.");
    } finally {
      wait(false);
    }
  }
  const list = rows.filter(
    (r) =>
      (!ref || roster || r.ref === ref) &&
      Object.values(r).some((v) =>
        String(v).toLowerCase().includes(filter.trim().toLowerCase()),
      ),
  );
  const Visibility = publicData ? Globe : LockKeyhole;
  return (
    <>
      <div className="opsBar">
        <small>
          <Visibility size={15} />
          {publicData ? "Public entries" : "Private records"}
        </small>
        {publicData && (
          <button
            className="btn primary"
            disabled={loading || failed}
            onClick={() => edit({ section })}
          >
            <Plus size={18} />
            Add {singular[section]}
          </button>
        )}
        {section === "subscribers" && (
          <button
            className="btn"
            disabled={busy || !rows.length || loading || failed}
            onClick={() => mutate("export")}
          >
            <Download size={18} />
            Export CSV
          </button>
        )}
      </div>
      {related && (
        <select
          aria-label="Filter by event"
          value={ref}
          disabled={loading || busy}
          onChange={(e) => {
            choose(e.target.value);
            setLoading(true);
            say("");
            setFailed(false);
            search("");
          }}
        >
          <option value="">{roster ? "Choose event" : "All events"}</option>
          {events.map((e) => (
            <option key={e.key} value={e.key}>
              {e.title}
            </option>
          ))}
        </select>
      )}
      {roster && ref && (
        <Scanner
          key={ref}
          eventId={ref}
          onDone={() => refresh("Attendance updated.")}
        />
      )}
      {rows.length > 0 && (
        <label className="opsSearch">
          <Search size={16} />
          <input
            aria-label="Search records"
            placeholder="Search records"
            type="search"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      <div role="status">{loading ? "Loading…" : busy ? "Saving…" : note}</div>
      {failed ? (
        <button className="btn" onClick={() => refresh("")}>
          Try again
        </button>
      ) : (
        !loading &&
        (!list.length ? (
          <div className="opsEmpty">
            <ShieldCheck size={32} />
            <h3>
              {filter
                ? "No matches"
                : roster
                  ? ref
                    ? "No registrations"
                    : "Select an event"
                  : "No " + label.toLowerCase() + " yet"}
            </h3>
            {publicData && !filter && (
              <p>Published entries will appear here.</p>
            )}
          </div>
        ) : (
          list.map((r) => {
            const contest = r.kind === "Contest";
            const event = events.find((e) => e.key === r.ref);
            const subtitle = [
              r.kind,
              r.stage,
              r.status,
              r.category,
              r.rating ? String(r.rating) + "/5" : "",
              event?.title,
              dateLabel(r.date || r.consentedAt || r.created),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <article key={r.key}>
                {r.fileId && (
                  <Image
                    unoptimized
                    width={120}
                    height={90}
                    alt=""
                    src={photoURL(r.fileId)}
                  />
                )}
                <div className="opsInfo">
                  <small>{subtitle}</small>
                  <h3>
                    {String(
                      r.title ||
                        r.name ||
                        r.attribution ||
                        r.email ||
                        event?.title ||
                        "Feedback",
                    )}
                  </h3>
                  {[
                    "description",
                    "text",
                    "message",
                    "comment",
                    "caption",
                    "quote",
                    "team",
                    "location",
                    "requestNote",
                    "venue",
                    "fee",
                  ].map((k) =>
                    r[k] ? (
                      <p key={k}>
                        {k === "venue" && section === "equipment"
                          ? venues.find((v) => v.key === r[k])?.title
                          : String(r[k])}
                      </p>
                    ) : null,
                  )}
                  {r.preferredDate ? (
                    <p>Preferred date · {dateLabel(String(r.preferredDate))}</p>
                  ) : null}
                  {r.capacity ? <p>Capacity · {String(r.capacity)}</p> : null}
                  {r.quantity ? <p>Quantity · {String(r.quantity)}</p> : null}
                  {r.name && r.email && <p>{r.email}</p>}
                  {r.report && (
                    <p>
                      Attended · {r.report.attendance} of{" "}
                      {r.report.registrations} registered
                      <br />
                      {r.report.outcome}
                    </p>
                  )}
                  {["videoUrl", "mapUrl", "url"].map((k) =>
                    String(r[k]).startsWith("https://") ? (
                      <a
                        key={k}
                        className="link"
                        href={String(r[k])}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View link ↗
                      </a>
                    ) : null,
                  )}
                </div>
                <fieldset disabled={busy} className="opsActions">
                  {contest && admin && (
                    <Link className="btn" href="/code?view=manage">
                      Host desk ↗
                    </Link>
                  )}
                  {publicData && !contest && (
                    <button
                      className="btn"
                      onClick={() => edit({ section, row: r })}
                    >
                      Edit
                    </button>
                  )}
                  {section === "events" &&
                    !contest &&
                    r.date &&
                    Date.parse(String(r.end || r.date)) <= openedAt && (
                      <button
                        className="btn"
                        onClick={() => edit({ section, row: r, report: true })}
                      >
                        Report
                      </button>
                    )}
                  {publicData && section !== "events" && (
                    <button onClick={() => mutate("delete", r)}>Remove</button>
                  )}
                  {section === "event_requests" && r.stage === "Proposed" && (
                    <>
                      <button
                        className="btn"
                        onClick={() => edit({ section: "events", proposal: r })}
                      >
                        Review
                      </button>
                      <button onClick={() => mutate("decline", r)}>
                        Decline
                      </button>
                    </>
                  )}
                  {roster && (
                    <button
                      className={"btn " + (r.present ? "primary" : "")}
                      aria-pressed={r.present}
                      onClick={() => mutate("mark", r)}
                    >
                      {r.present ? "Present · Undo" : "Check in"}
                    </button>
                  )}
                  {section === "contact_messages" && r.status !== "Read" && (
                    <button className="btn" onClick={() => mutate("read", r)}>
                      Mark read
                    </button>
                  )}
                </fieldset>
              </article>
            );
          })
        ))
      )}
      {draft && (
        <Editor
          draft={draft}
          events={events}
          venues={venues}
          close={() => edit(undefined)}
          refresh={refresh}
        />
      )}
    </>
  );
}
