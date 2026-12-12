"use client";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import {
  account,
  ID,
  request,
  rows,
  watch,
  fromRow,
  dateLabel,
  type Item,
} from "../lib/club";
import { problems, solve } from "../functions/judge/solve.mjs";
type User = { $id: string; name: string };
type Props = {
  panel: string;
  selected?: Item;
  user?: User;
  setUser: (user?: User) => void;
  items: Item[];
  divisions: Item[];
  refresh: () => Promise<void>;
  close: () => void;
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
  close,
  open,
}: Props) {
  const [signup, sign] = useState(false),
    [busy, wait] = useState(false),
    [note, say] = useState(""),
    [login, ask] = useState(false);
  const [history, historySet] = useState<Item[]>([]),
    [profile, setProfile] = useState<Item>(),
    [admin, setAdmin] = useState(false),
    [chat, setChat] = useState<Item[]>([]),
    [channel, change] = useState(
      selected?.kind === "Division" ? selected.key : "general",
    );
  const [scores, setScores] = useState<Item[]>([]),
    [n, pick] = useState(0),
    [code, edit] = useState(""),
    [kind, kindSet] = useState("Division"),
    [editing, setEditing] = useState<Item>(),
    [inbox, setInbox] = useState<Item[]>([]);
  const [openedAt] = useState(Date.now);
  const problem = problems[n],
    contest = selected?.kind === "Contest" ? selected.key : "practice";
  const needsLogin =
    !user &&
    (login || ["Community", "Dashboard", "Contact", "Admin"].includes(panel));
  const registrations = history.find(
    (i) => i.kind === "Registration" && i.ref === selected?.key,
  );
  const announcements = items.filter((i) =>
    ["Announcement", "Result"].includes(i.kind),
  );
  useEffect(() => {
    if (!user) return;
    const failed = () =>
      say("Could not load student activity. Please try again.");
    account
      .listMemberships()
      .then((r) =>
        setAdmin(
          r.memberships.some((m) => m.confirm && m.teamId === "cicada-admins"),
        ),
      )
      .catch(failed);
    rows("activity", user.$id).then(historySet).catch(failed);
    rows("profiles", user.$id)
      .then((r) => setProfile(r[0]))
      .catch(failed);
    if (panel === "Community") {
      const load = () => rows("chat_messages").then(setChat).catch(failed);
      void load();
      const timer = setInterval(load, 20000);
      const stop = watch("chat_messages", load);
      return () => {
        clearInterval(timer);
        stop();
      };
    }
    if (panel === "Admin")
      request({ action: "inbox" })
        .then((r) => setInbox(r.rows.map(fromRow)))
        .catch(failed);
  }, [user, panel]);
  useEffect(() => {
    if (panel === "Coding Arena")
      rows("scores")
        .then(setScores)
        .catch(() => say("Rankings unavailable."));
  }, [panel]);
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
  function auth(e: FormEvent<HTMLFormElement>) {
    const { email, password, name } = values(e);
    void run(async () => {
      if (signup)
        await account.create({ userId: ID.unique(), email, password, name });
      await account.createEmailPasswordSession({ email, password });
      setUser(await account.get());
      ask(false);
    });
  }
  function post(action: string) {
    return (e: FormEvent<HTMLFormElement>) => {
      const form = e.currentTarget,
        data = values(e);
      if (!user) {
        ask(true);
        return;
      }
      void run(async () => {
        await request({
          ...data,
          action,
          ref: action === "chat" ? channel : selected?.key,
        });
        if (action === "chat") {
          form.reset();
          setChat(await rows("chat_messages"));
          return;
        }
        if (action === "suggest") form.reset();
        historySet(await rows("activity", user.$id));
        say(
          action === "register"
            ? "Registration confirmed."
            : action === "suggest"
              ? "Message sent to the club team."
              : action === "submit"
                ? "Project submitted."
                : "Profile saved.",
        );
      });
    };
  }
  function remove(key: string, table = "content") {
    if (!confirm("Remove this entry?")) return;
    void run(async () => {
      await request({ action: "remove", key, table });
      if (table === "content") await refresh();
      else setChat(await rows("chat_messages"));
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
  function test() {
    try {
      const [x, y, expected] = problem.sample;
      const value = solve(code, x, y);
      say(
        (value === expected ? "Sample passed. " : "Try again. ") +
          "Your output was " +
          value +
          ".",
      );
    } catch (e) {
      say((e as Error).message);
    }
  }
  function submit() {
    if (!user) {
      say("");
      ask(true);
      return;
    }
    void run(async () => {
      const { passed } = await request({ n, code, ref: contest }, "judge");
      say(
        passed +
          " / 12 tests passed. " +
          (passed === 12 ? "Solved!" : "Try another approach."),
      );
      setScores(await rows("scores"));
      historySet(await rows("activity", user.$id));
    });
  }
  const ranking = new Map<string, { name: string; count: number }>();
  for (const score of scores.filter((i) => i.ref === contest)) {
    const uid = score.owner || "";
    ranking.set(uid, {
      name: score.name || "Student",
      count: (ranking.get(uid)?.count || 0) + 1,
    });
  }
  const heading = needsLogin
    ? signup
      ? "Create account"
      : "Student login"
    : panel === "Details"
      ? selected?.title
      : panel;
  return (
    <>
      <div className="kicker">
        <span />
        CICADA
      </div>
      <h2>{heading}</h2>
      <fieldset disabled={busy} className="min-w-0">
        {needsLogin ? (
          <form onSubmit={auth}>
            <p>
              {panel === "Dashboard"
                ? "Access your profile, registrations, and coding history."
                : "Sign in to continue to " + panel + "."}
            </p>
            {signup && (
              <label>
                Display name
                <input
                  name="name"
                  required
                  maxLength={60}
                  autoComplete="nickname"
                  placeholder="Choose a club alias"
                />
              </label>
            )}
            <label>
              Email address
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={8}
                required
                autoComplete={signup ? "new-password" : "current-password"}
              />
            </label>
            {signup && (
              <p>
                Your display name appears in chats and public rankings. You can
                use an alias.
              </p>
            )}
            <button className="btn primary">
              {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="link"
              onClick={() => {
                sign(!signup);
                say("");
              }}
            >
              {signup
                ? "Already registered? Sign in"
                : "New to CICADA? Create an account"}
            </button>
          </form>
        ) : (
          <>
            {panel === "Dashboard" && user && (
              <>
                <h3>Welcome, {user.name}</h3>
                <div className="actions">
                  <button className="link" onClick={() => open("Community")}>
                    Community
                  </button>
                  {admin && (
                    <button className="link" onClick={() => open("Admin")}>
                      Admin
                    </button>
                  )}
                  <button
                    className="link"
                    onClick={() =>
                      run(async () => {
                        await account.deleteSession({ sessionId: "current" });
                        setUser();
                        close();
                      })
                    }
                  >
                    Sign out
                  </button>
                </div>
                <form key={profile?.key} onSubmit={post("profile")}>
                  <label>
                    About me
                    <textarea
                      name="text"
                      required
                      maxLength={320}
                      placeholder="What are you interested in?"
                      defaultValue={profile?.text}
                    />
                  </label>
                  <button className="btn">Save profile</button>
                </form>
                <h3>Club notifications</h3>
                <Feed items={announcements} empty="You’re up to date." />
                <h3>My activity</h3>
                <Feed
                  items={history}
                  empty="Your registrations and submissions will appear here."
                />
              </>
            )}
            {panel === "Community" && user && (
              <>
                <label>
                  Channel
                  <select
                    value={channel}
                    onChange={(e) => change(e.target.value)}
                  >
                    <option value="general">General</option>
                    {divisions.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                </label>
                <div
                  className="max-h-64 overflow-y-auto my-5"
                  aria-live="polite"
                >
                  {!chat.some((i) => i.ref === channel) && (
                    <p>No messages yet. Start the conversation.</p>
                  )}
                  {chat
                    .filter((i) => i.ref === channel)
                    .reverse()
                    .map((i) => (
                      <div key={i.key} className="entry">
                        <small>
                          {i.name} · {dateLabel(i.created)}
                        </small>
                        {i.text}
                        {admin && (
                          <button
                            className="link"
                            onClick={() => remove(i.key, "chat_messages")}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                </div>
                <form onSubmit={post("chat")}>
                  <label>
                    Message
                    <input
                      required
                      maxLength={800}
                      name="text"
                      placeholder="Visible to signed-in students"
                    />
                  </label>
                  <button className="btn primary">Send message</button>
                </form>
                <button className="link" onClick={() => open("Contact")}>
                  Send a private suggestion
                </button>
              </>
            )}
            {panel === "Contact" && (
              <form onSubmit={post("suggest")}>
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
                {selected.date &&
                  (Date.parse(selected.date) < openedAt ? (
                    <p>Registration closed.</p>
                  ) : registrations ? (
                    <>
                      <strong>Registered {registrations.team}</strong>
                      {selected.kind === "Hackathon" && (
                        <form onSubmit={post("submit")}>
                          <label>
                            Project link
                            <input
                              required
                              type="url"
                              name="url"
                              placeholder="https://…"
                            />
                          </label>
                          <button className="btn">Submit project</button>
                        </form>
                      )}
                    </>
                  ) : (
                    <form onSubmit={post("register")}>
                      {selected.kind === "Hackathon" && user && (
                        <label>
                          Team name · use the same name as your teammates
                          <input name="team" required maxLength={60} />
                        </label>
                      )}
                      <button className="btn primary">
                        {user ? "Register" : "Sign in to register"}
                      </button>
                    </form>
                  ))}
              </>
            )}
            {panel === "Coding Arena" && (
              <>
                {selected && (
                  <>
                    <strong>{selected.title}</strong>
                    <p>{selected.text}</p>
                    <small>Closes {dateLabel(selected.date)}</small>
                  </>
                )}
                <label>
                  Challenge
                  <select
                    value={n}
                    onChange={(e) => {
                      pick(Number(e.target.value));
                      say("");
                      edit("");
                    }}
                  >
                    {problems.map((p, i) => (
                      <option key={i} value={i}>
                        {i + 1}. {p.title}
                      </option>
                    ))}
                  </select>
                </label>
                <p>{problem.task}</p>
                <pre>
                  x = {problem.sample[0]} y = {problem.sample[1]} →{" "}
                  {problem.sample[2]}
                </pre>
                <label>
                  Arithmetic expression · use x, y, +, −, *, /, %, ( )
                  <textarea
                    className="code"
                    spellCheck={false}
                    value={code}
                    onChange={(e) => edit(e.target.value)}
                    maxLength={180}
                    placeholder="x + y"
                  />
                </label>
                <div className="actions mt-4">
                  <button className="btn" onClick={test}>
                    Run sample
                  </button>
                  <button
                    className="btn primary"
                    disabled={!code.trim()}
                    onClick={submit}
                  >
                    {user ? "Submit solution" : "Sign in to submit"}
                  </button>
                </div>
                <div className="notice" role="status">
                  {busy ? "Checking…" : note}
                </div>
                <h3>Leaderboard</h3>
                <p>
                  One point per solved challenge. Your display name appears
                  publicly when you solve one.
                </p>
                {!ranking.size && <p>No scores yet.</p>}
                {[...ranking.values()]
                  .sort((a, b) => b.count - a.count)
                  .map((r, i) => (
                    <div className="entry" key={i}>
                      {i + 1}. {r.name} · {r.count} / 4
                    </div>
                  ))}
              </>
            )}
            {panel === "Admin" && admin && (
              <>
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
                        "Event",
                        "Announcement",
                        "Hackathon",
                        "Contest",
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
                  {["Event", "Contest", "Hackathon"].includes(kind) && (
                    <label>
                      Start or deadline (your local time)
                      <input
                        required
                        type="datetime-local"
                        name="date"
                        defaultValue={
                          editing?.date
                            ? new Date(
                                Date.parse(editing.date) -
                                  new Date().getTimezoneOffset() * 60000,
                              )
                                .toISOString()
                                .slice(0, 16)
                            : ""
                        }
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
                  ...items.filter((i) => i.kind !== "Division"),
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
                <h3>Club inbox</h3>
                <Feed items={inbox} />
              </>
            )}
          </>
        )}
      </fieldset>
      {(panel !== "Coding Arena" || needsLogin) && (
        <div role="status" className="notice">
          {busy ? "Please wait…" : note}
        </div>
      )}
    </>
  );
}
