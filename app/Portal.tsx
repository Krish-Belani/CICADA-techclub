"use client";
import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { ReportQueue } from "./chat/ReportQueue";
import { Trash2 } from "lucide-react";
import {
  type Student,
  request,
  fromRow,
  dateLabel,
  type Item,
} from "../lib/club";
import SignIn from "./SignIn";
import { Profile, Directory } from "./Profile";
type User = Student;
type Props = {
  panel: string;
  selected?: Item;
  user?: User;
  setUser: (user?: User) => void;
  items: Item[];
  divisions: Item[];
  refresh: () => Promise<void>;
  close: () => void;
  toDashboard: () => void;
  open: (page: string, item?: Item) => void;
};
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >;
}
function Feed({
  items,
  empty = "Nothing here yet.",
}: {
  items: Item[];
  empty?: string;
}) {
  return !items.length ? (
    <p>{empty}</p>
  ) : (
    items.map((i) => (
      <div key={i.key} className="entry">
        <small>
          {i.kind} · {dateLabel(i.created)}
        </small>
        <strong>
          {i.title} {i.name} {i.team}
        </strong>
        <p>
          {i.text}
          {i.passed !== undefined && i.passed + " / 12 tests passed"}
        </p>
        {i.code && <pre>{i.code}</pre>}
        {i.url?.startsWith("https://") && (
          <a className="link" href={i.url} rel="noreferrer" target="_blank">
            View submission ↗
          </a>
        )}
      </div>
    ))
  );
}
export default function Portal({
  panel,
  selected,
  user,
  setUser,
  items,
  divisions,
  refresh,
  toDashboard,
  open,
}: Props) {
  const [busy, wait] = useState(false),
    [note, say] = useState("");
  const [kind, kindSet] = useState("Division"),
    [editing, setEditing] = useState<Item>(),
    [inbox, setInbox] = useState<Item[]>([]);
  const admin = user?.admin;
  const needsLogin =
    !user && ["Dashboard", "Contact", "Admin", "Profile"].includes(panel);
  useEffect(() => {
    if (!user) return;
    const failed = () =>
      say("Could not load student activity. Please try again.");

    if (panel === "Admin")
      request({ action: "inbox" })
        .then((r) => setInbox(r.rows.map(fromRow)))
        .catch(failed);
  }, [user, panel]);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }
  function suggest(e: FormEvent<HTMLFormElement>) {
    const form = e.currentTarget,
      data = values(e);
    void run(async () => {
      await request({ ...data, action: "suggest" });
      form.reset();
      say("Message sent to the club team.");
    });
  }
  function remove(key: string) {
    if (!confirm("Remove this entry?")) return;
    void run(async () => {
      await request({ action: "remove", key });
      await refresh();
    });
  }
  function publish(e: FormEvent<HTMLFormElement>) {
    const data = values(e);
    void run(async () => {
      await request({
        ...data,
        kind,
        date: data.date ? new Date(data.date).toISOString() : "",
        action: "publish",
        key: editing?.key,
      });
      await refresh();
      setEditing(undefined);
      say("Published.");
      e.target && (e.target as HTMLFormElement).reset();
    });
  }
  if (needsLogin)
    return (
      <>
        <div className="kicker">
          <span />
          CICADA
        </div>
        <SignIn
          done={(student) => {
            setUser(student);
            if (panel === "Dashboard") toDashboard();
          }}
        />
      </>
    );
  if (panel === "Profile" && user)
    return (
      <Profile
        user={user}
        items={items}
        divisions={divisions}
        back={() => open("Dashboard")}
      />
    );
  const heading = panel === "Details" ? selected?.title : panel;
  return (
    <>
      <div className="kicker">
        <span />
        CICADA
      </div>
      <h2>{heading}</h2>
      <fieldset disabled={busy} className="min-w-0">
        {panel === "Contact" && (
          <form onSubmit={suggest}>
            <label>
              Question or suggestion
              <textarea required maxLength={1200} name="text" />
            </label>
            <button className="btn primary">Send to club team</button>
          </form>
        )}
        {panel === "Members" && (
          <>
            <h3>Division heads</h3>
            {divisions.map((i) => (
              <div className="entry" key={i.key}>
                {i.title}
                <p>{i.head || "To be announced"}</p>
              </div>
            ))}
            <Directory member={!!user} />
            <h3>Club members</h3>
            <Feed
              items={items.filter((i) => i.kind === "Member")}
              empty="Member profiles haven’t been published yet."
            />
          </>
        )}
        {panel === "Projects" && (
          <Feed
            items={items.filter((i) =>
              ["Project", "Achievement"].includes(i.kind),
            )}
            empty="Project showcases and achievements will appear here when published."
          />
        )}
        {panel === "Details" && selected && (
          <>
            <small>
              {selected.kind} {dateLabel(selected.date)}
            </small>
            <p>{selected.text}</p>
          </>
        )}
        {panel === "Admin" && admin && (
          <>
            <Link className="btn primary" href="/admin/operations">
              Logistics &amp; PR admin ↗
            </Link>
            <Link className="btn" href="/code?view=manage">
              Host competitions ↗
            </Link>
            <form key={editing?.key || "new"} onSubmit={publish}>
              <label>
                Publish
                <select
                  value={kind}
                  disabled={!!editing}
                  onChange={(e) => kindSet(e.target.value)}
                >
                  {[
                    "Division",
                    "Member",
                    "Announcement",

                    "Project",
                    "Achievement",
                    "Result",
                  ].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Title or name
                <input
                  required
                  name="title"
                  maxLength={90}
                  defaultValue={editing?.title}
                />
              </label>
              {kind === "Division" && (
                <label>
                  Division head
                  <input
                    name="head"
                    maxLength={80}
                    defaultValue={editing?.head}
                  />
                </label>
              )}
              <label>
                Description
                <textarea
                  required
                  name="text"
                  maxLength={1200}
                  defaultValue={editing?.text}
                />
              </label>
              <button className="btn primary">Publish</button>
              {editing && (
                <button type="button" onClick={() => setEditing(undefined)}>
                  Cancel edit
                </button>
              )}
            </form>
            <h3>Manage club</h3>
            {[
              ...divisions,
              ...items.filter(
                (i) =>
                  ![
                    "Division",
                    "Contest",
                    "Event",
                    "Hackathon",
                    "Social",
                  ].includes(i.kind),
              ),
            ].map((i) => (
              <div className="entry flex justify-between gap-4" key={i.key}>
                <button
                  onClick={(e) => {
                    setEditing(i);
                    kindSet(i.kind);
                    e.currentTarget.closest("dialog")?.scrollTo(0, 0);
                  }}
                >
                  Edit · {i.title}
                </button>
                {items.some((t) => t.key === i.key) && (
                  <button aria-label="Remove" onClick={() => remove(i.key)}>
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
            <ReportQueue />
            <h3>Club inbox</h3>
            <Feed items={inbox} />
          </>
        )}
      </fieldset>

      <div role="status" className="notice">
        {busy ? "Please wait…" : note}
      </div>
    </>
  );
}
