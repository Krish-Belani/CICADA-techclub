"use client";
import { useState, useEffect, useRef, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Camera,
  Trash2,
  LockKeyhole,
  Globe2,
  Users,
  Check,
  Award,
} from "lucide-react";
import { levels, limits } from "../functions/api/schema.mjs";
import {
  request,
  directory,
  photoURL,
  dateLabel,
  type Student,
  type Item,
  type FieldValues,
  type DirectoryEntry,
} from "../lib/club";

type ProfileData = {
  values: FieldValues;
  visibility: FieldValues;
  photo: string;
};
const names = Object.keys(levels) as (keyof typeof levels)[];
const options = [
  ["private", "Private"],
  ["members", "Members only"],
  ["public", "Public"],
];
function Audience({
  field,
  visibility,
  onChange,
}: {
  field: keyof typeof levels;
  visibility: FieldValues;
  onChange: (v: string) => void;
}) {
  const value = visibility[field] || "private",
    Icon =
      value === "private" ? LockKeyhole : value === "public" ? Globe2 : Users;
  return (
    <span className="audience">
      <Icon size={15} />
      <select
        aria-label={levels[field] + " visibility"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </span>
  );
}

function Crop({
  photo,
  change,
}: {
  photo: string;
  change: (data: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [image, load] = useState<HTMLImageElement>(),
    [zoom, scale] = useState(1),
    [x, left] = useState(50),
    [y, top] = useState(50),
    [issue, show] = useState("");
  useEffect(() => {
    if (!image || !canvas.current) return;
    const size = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
    const ctx = canvas.current.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 512, 512);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        image,
        ((image.naturalWidth - size) * x) / 100,
        ((image.naturalHeight - size) * y) / 100,
        size,
        size,
        0,
        0,
        512,
        512,
      );
    }
  }, [image, x, y, zoom]);
  async function choose(file: File) {
    show("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 15 * 1024 * 1024
    ) {
      show("Choose a JPEG, PNG or WebP source up to 15 MB.");
      return;
    }
    const url = URL.createObjectURL(file),
      img = new window.Image();
    try {
      img.src = url;
      await img.decode();
      scale(1);
      left(50);
      top(50);
      load(img);
    } catch {
      show("This image could not be opened.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function apply() {
    const data = canvas.current?.toDataURL("image/webp", 0.9);
    if (!data?.startsWith("data:image/webp;base64,") || data.length > 1398100) {
      show("Could not export a WebP under 1 MB. Try another image.");
      return;
    }
    change(data.split(",")[1]);
    load(undefined);
  }
  return (
    <div className="photoBlock">
      {image ? (
        <div className="crop">
          <canvas
            width={512}
            height={512}
            ref={canvas}
            aria-label="Photo crop preview"
          />
          <div className="stack">
            <label>
              Zoom
              <input
                type="range"
                min={1}
                max={4}
                step={0.05}
                value={zoom}
                onChange={(e) => scale(+e.target.value)}
              />
            </label>
            <label>
              Horizontal position
              <input
                type="range"
                min={0}
                max={100}
                value={x}
                onChange={(e) => left(+e.target.value)}
              />
            </label>
            <label>
              Vertical position
              <input
                type="range"
                min={0}
                max={100}
                value={y}
                onChange={(e) => top(+e.target.value)}
              />
            </label>
            <div className="actions">
              <button className="btn" type="button" onClick={apply}>
                Apply crop
              </button>
              <button type="button" onClick={() => load(undefined)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="actions">
          {photo ? (
            <Image
              width={90}
              height={90}
              unoptimized
              className="portrait"
              src={"data:image/webp;base64," + photo}
              alt="Profile preview"
            />
          ) : (
            <span className="portrait empty">
              <Camera />
            </span>
          )}
          <div>
            <div className="actions">
              <label className="btn upload">
                {photo ? "Replace photo" : "Choose photo"}
                <input
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void choose(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {photo && (
                <button
                  type="button"
                  className="link"
                  onClick={() => change("")}
                >
                  <Trash2 size={15} />
                  Remove
                </button>
              )}
            </div>
            <p>512 × 512 WebP · Up to 1 MB after cropping</p>
          </div>
        </div>
      )}
      {issue && (
        <span role="alert" className="notice">
          {issue}
        </span>
      )}
    </div>
  );
}

function Card({ entry, member }: { entry: DirectoryEntry; member: boolean }) {
  const { key, values } = entry;
  const [photo, set] = useState("");
  useEffect(() => {
    if (member && values.photo)
      request({ action: "photo", key, photo: values.photo })
        .then((d) => set("data:image/webp;base64," + d.data))
        .catch(() => set(""));
  }, [values.photo, member, key]);
  const url = member ? photo : values.photo ? photoURL(values.photo) : "";
  return (
    <article className="entry">
      <div className="actions">
        {url && (
          <Image
            unoptimized
            width={60}
            height={60}
            className="portrait"
            src={url}
            alt="Shared profile photo"
          />
        )}
        <h3>{values.fullName || "CICADA member"}</h3>
      </div>
      {names
        .filter((k) => k !== "fullName" && k !== "photo" && values[k])
        .map((k) => (
          <p key={k}>
            <b>{levels[k]}</b> ·{" "}
            {["github", "linkedin", "portfolio"].includes(k) &&
            values[k].startsWith("https://") ? (
              <a
                className="accent"
                target="_blank"
                rel="noreferrer"
                href={values[k]}
              >
                {values[k]}
              </a>
            ) : (
              values[k]
            )}
          </p>
        ))}
    </article>
  );
}
export function Directory({ member }: { member: boolean }) {
  const [data, set] = useState<DirectoryEntry[]>([]),
    [cursor, page] = useState<string | null>(),
    [error, show] = useState(false);
  useEffect(() => {
    let active = true;
    directory(member)
      .then((r) => {
        if (active) {
          set(r.profiles);
          page(r.cursor);
        }
      })
      .catch(() => show(true));
    return () => {
      active = false;
    };
  }, [member]);
  return (
    <>
      <h3>Shared profiles</h3>
      {error ? (
        <p>Profiles are unavailable right now.</p>
      ) : cursor === undefined ? (
        <p>Loading profiles…</p>
      ) : !data.length ? (
        <p>No profiles shared with this audience yet.</p>
      ) : (
        data.map((e) => <Card key={e.key} entry={e} member={member} />)
      )}
      {cursor && (
        <button
          className="link"
          onClick={() =>
            directory(member, cursor)
              .then((r) => {
                set([...data, ...r.profiles]);
                page(r.cursor);
              })
              .catch(() => show(true))
          }
        >
          Load more
        </button>
      )}
    </>
  );
}

const indiaDay = (n: number) =>
  new Date(n + 19800000).toISOString().slice(0, 10);
function Activity({ history, items }: { history: Item[]; items: Item[] }) {
  const [today] = useState(Date.now);
  const submissions = history.filter((r) => r.kind === "Submission");
  const solved = [
    ...new Set(
      submissions
        .filter((r) => r.passed === 12 || r.verdict === "Accepted")
        .map((r) => r.title),
    ),
  ];
  const contests = [
    ...new Set(
      submissions.map((r) => r.ref).filter((k) => k && k !== "practice"),
    ),
  ];
  const days = Array.from({ length: 112 }, (_, i) =>
    indiaDay(today - (111 - i) * 86400000),
  );
  const counts: Record<string, number> = {};
  for (const r of history) {
    if (!r.created) continue;
    const date = indiaDay(Date.parse(r.created));
    counts[date] = (counts[date] || 0) + 1;
  }
  const activeDays = days.filter((d) => counts[d]).length;
  const describe = (date: string) =>
    date +
    " · " +
    (counts[date] || 0) +
    (counts[date] === 1 ? " activity" : " activities");
  const [day, inspect] = useState("");
  return (
    <div className="activity">
      <small>Only you · Recent history</small>
      <h3>Activity</h3>
      <p>
        {activeDays} active {activeDays === 1 ? "day" : "days"} in the last 16
        weeks · India time
      </p>
      <div className="heat">
        {days.map((d) => (
          <button
            className={"level" + Math.min(4, counts[d] || 0)}
            type="button"
            key={d}
            title={describe(d)}
            aria-label={describe(d)}
            onClick={() => inspect(d)}
            onFocus={() => inspect(d)}
          />
        ))}
      </div>
      <p aria-live="polite">
        {day ? describe(day) : "Select a day to see your activity."}
      </p>
      <h3>Achievements</h3>
      {!solved.length ? (
        <p>Pass every test on a coding problem to earn your first badge.</p>
      ) : (
        solved.map((title) => (
          <div className="actions" key={title}>
            <Award className="accent" size={19} />
            {title} solved
          </div>
        ))
      )}
      <h3>Contest history</h3>
      {!contests.length ? (
        <p>Your first contest submission will appear here.</p>
      ) : (
        contests.map((k) => (
          <div className="entry" key={k}>
            {items.find((e) => e.key === k)?.title || "Past contest"} ·{" "}
            {submissions.filter((r) => r.ref === k).length} submissions
          </div>
        ))
      )}
      <h3>Submissions</h3>
      {!submissions.length ? (
        <p>No coding submissions yet.</p>
      ) : (
        submissions.map((r) => (
          <details key={r.key}>
            <summary>
              {r.title} · {r.verdict || r.passed + " / 12"}
            </summary>
            <small>{dateLabel(r.created)}</small>
            <pre>{r.code}</pre>
          </details>
        ))
      )}
    </div>
  );
}
export function Profile({
  user,
  items,
  divisions,
  back,
}: {
  user: Student;
  items: Item[];
  divisions: Item[];
  back: () => void;
}) {
  const [tab, view] = useState("Details"),
    [profile, set] = useState<ProfileData>(),
    [original, remember] = useState(""),
    [note, say] = useState(""),
    [busy, wait] = useState(false),
    [history, log] = useState<Item[]>(),
    [failure, fail] = useState(false);
  useEffect(() => {
    let alive = true;
    request({ action: "myProfile" })
      .then((r) => {
        if (alive) {
          set(r);
          remember(r.photo);
        }
      })
      .catch(() =>
        say("Profile unavailable. Reopen your profile to try again."),
      );
    async function fetchAll() {
      const { fromRow } = await import("../lib/club");
      const records: Item[] = [];
      let cursor;
      do {
        const result = await request({ action: "activity", cursor });
        records.push(...result.rows.map(fromRow));
        cursor = result.rows.length === 100 ? result.rows.at(-1).$id : null;
      } while (cursor && alive);
      if (alive) log(records);
    }
    void fetchAll().catch(() => fail(true));
    return () => {
      alive = false;
    };
  }, [user.$id]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile) return;
    if (e.currentTarget.querySelector("canvas")) {
      say("Apply your photo crop or cancel it before saving.");
      return;
    }
    wait(true);
    say("");
    try {
      await request({
        action: "profile",
        values: profile.values,
        visibility: profile.visibility,
        photo: profile.photo !== original ? profile.photo : undefined,
        clearPhoto: !profile.photo && !!original,
      });
      remember(profile.photo);
      say("Profile and privacy settings saved.");
    } catch (e) {
      say(e instanceof Error ? e.message : "Save failed. Please try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button className="link" onClick={back}>
        <ArrowLeft size={16} /> Dashboard
      </button>
      <h2>My profile</h2>
      <div className="tabs">
        {["Details", "Activity"].map((k) => (
          <button
            key={k}
            className={k === tab ? "on" : ""}
            aria-pressed={k === tab}
            onClick={() => view(k)}
          >
            {k}
          </button>
        ))}
      </div>
      {tab === "Activity" ? (
        failure ? (
          <p>Could not load activity.</p>
        ) : history ? (
          <Activity history={history} items={items} />
        ) : (
          <p>Loading your history…</p>
        )
      ) : !profile ? (
        <p>{note || "Loading your profile…"}</p>
      ) : (
        <form onSubmit={save}>
          <p>
            Choose who can see each field. Public details appear in the club
            directory. Members only means verified institute accounts. Your
            photo is never used in chat.
          </p>
          <fieldset disabled={busy} className="min-w-0">
            {names.map((field) => {
              const audience = (
                <Audience
                  field={field}
                  visibility={profile.visibility}
                  onChange={(v) => {
                    set({
                      ...profile,
                      visibility: { ...profile.visibility, [field]: v },
                    });
                    say("");
                  }}
                />
              );
              if (field === "photo")
                return (
                  <div key={field} className="photoSection">
                    <div className="fieldTop">
                      <b>Profile photo</b>
                      {audience}
                    </div>
                    <Crop
                      photo={profile.photo}
                      change={(photo) => {
                        set({ ...profile, photo });
                        say("");
                      }}
                    />
                  </div>
                );
              const props = {
                id: "field-" + field,
                value: profile.values[field] || "",
                maxLength: limits[field],
                onChange: (
                  e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
                ) => {
                  set({
                    ...profile,
                    values: { ...profile.values, [field]: e.target.value },
                  });
                  say("");
                },
              };
              const link = ["github", "linkedin", "portfolio"].includes(field);
              return (
                <div key={field} className="profileField">
                  <div className="fieldTop">
                    <label htmlFor={props.id}>{levels[field]}</label>
                    {audience}
                  </div>
                  {field === "bio" ? (
                    <textarea
                      {...props}
                      placeholder="What are you exploring?"
                    />
                  ) : (
                    <input
                      {...props}
                      list={field === "division" ? "divisions-list" : undefined}
                      type={link ? "url" : "text"}
                      placeholder={
                        link
                          ? "https://…"
                          : field === "skills"
                            ? "Python, Figma, analytics"
                            : undefined
                      }
                    />
                  )}
                </div>
              );
            })}
            <datalist id="divisions-list">
              {divisions.map((d) => (
                <option key={d.key}>{d.title}</option>
              ))}
            </datalist>
          </fieldset>
          <div className="saveBar">
            <span role="status">{note}</span>
            <button disabled={busy} className="btn primary">
              {busy ? "Saving…" : "Save profile"}
              <Check size={16} />
            </button>
          </div>
        </form>
      )}
    </>
  );
}
