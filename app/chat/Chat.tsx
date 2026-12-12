"use client";
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type FormEvent,
} from "react";
import {
  Hash,
  Reply,
  SmilePlus,
  Flag,
  Trash2,
  SendHorizontal,
  Users,
  Menu,
  PenLine,
  X,
  LifeBuoy,
  MessagesSquare,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { request, watch, type Item, type Student } from "../../lib/club";
import { type useUnread } from "../../lib/useUnread";

type Author = { seed: string; alias: string };
type Message = {
  key: string;
  mine: boolean;
  created: string;
  text: string;
  author: Author;
  reply: { alias: string; text: string } | null;
  reactions: Record<string, { count: number; mine: boolean }>;
};
type Props = {
  user: Student;
  divisions: Item[];
  open: (s: string) => void;
  unread: ReturnType<typeof useUnread>;
};
const emojis = ["👍", "❤️", "🔥", "🎉", "💡", "😂"];
const colors = [
  "#9bcaf7",
  "#ffa175",
  "#8bd8be",
  "#c2b0ff",
  "#ffce83",
  "#ed9aad",
];
function Avatar({ person }: { person: Author }) {
  const n = parseInt(person.seed.slice(0, 6), 16);
  return (
    <svg className="chatAvatar" viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="14" fill={colors[n % colors.length]} />
      <g fill="#08243a">
        {n % 2 ? (
          <path d="M9 20V9l8 5h6l8-5v11z" />
        ) : (
          <>
            <rect x="18.5" y="8" width="3" height="8" />
            <circle cx="20" cy="8" r="3" />
          </>
        )}
        <rect x="6" y="14" width="28" height="18" rx={n % 3 ? 8 : 4} />
      </g>
      <g fill="white">
        <rect x="12" y="20" rx="2" width="4" height={(n % 5) + 3} />
        <rect x="24" y="20" rx="2" width="4" height={(n % 5) + 3} />
      </g>
    </svg>
  );
}
function Handle({ person }: { person: Author }) {
  return (
    <strong>
      {person.alias}
      <span className="tag">#{person.seed.slice(0, 4)}</span>
    </strong>
  );
}
function time(s: string) {
  const date = new Date(s);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}
export function Chat({ user, divisions, open, unread }: Props) {
  const [room, switchRoom] = useState(() => {
    const initial =
      typeof window === "undefined"
        ? null
        : new URLSearchParams(location.search).get("room");
    return initial && /^[a-z0-9][a-z0-9_.-]{0,35}$/i.test(initial)
      ? initial
      : "general";
  });
  const [drawer, toggle] = useState<"rooms" | "people" | null>(null);
  const [people, setPeople] = useState<Author[]>([]),
    [me, setMe] = useState<Author>();
  const [settings, edit] = useState(false),
    [alias, changeAlias] = useState("");
  const [status, show] = useState(""),
    [pending, wait] = useState(false);
  const [report, flag] = useState<Message>(),
    [reply, setReply] = useState<Message>(),
    [picker, choose] = useState("");
  const [messages, setMessages] = useState<Message[]>(),
    [before, setBefore] = useState<string | null>(null);
  const [text, write] = useState(""),
    [offline, fail] = useState(false),
    [away, scrolled] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null),
    stream = useRef<HTMLDivElement>(null);
  const pinned = useRef(true),
    lastRead = useRef(""),
    generation = useRef(0),
    pages = useRef(1);
  const rooms = [{ key: "general", title: "General" }, ...divisions];
  const title = rooms.find((d) => d.key === room)?.title || room;
  const { read } = unread;
  const mark = useCallback(
    (last?: Message) => {
      if (
        !last ||
        document.hidden ||
        !pinned.current ||
        lastRead.current === last.key
      )
        return;
      lastRead.current = last.key;
      void read(last.key).catch(() => {
        lastRead.current = "";
      });
    },
    [read],
  );
  const bottom = useCallback(() => {
    const el = stream.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
      pinned.current = true;
      scrolled(false);
    }
  }, []);
  const update = useCallback(
    async (older = false) => {
      if (document.hidden) return;
      const token = ++generation.current;
      try {
        let cursor: string | null = null;
        let all: Message[] = [];
        const depth = pages.current + (older ? 1 : 0);
        for (let i = 0; i < depth; i++) {
          const data = await request({
            action: "messages",
            ref: room,
            before: cursor,
          });
          if (generation.current !== token) return;
          all = [...data.messages, ...all];
          cursor = data.before;
          if (!cursor) break;
        }
        const el = stream.current,
          oldHeight = el?.scrollHeight || 0,
          top = el?.scrollTop || 0;
        pages.current = depth;
        setMessages(all);
        setBefore(cursor);
        fail(false);
        requestAnimationFrame(() => {
          if (generation.current !== token) return;
          if (older && el) {
            el.scrollTop = top + el.scrollHeight - oldHeight;
            pinned.current = false;
          } else if (pinned.current) {
            bottom();
            mark(all.at(-1));
          }
        });
      } catch {
        if (generation.current === token) fail(true);
      }
    },
    [room, bottom, mark],
  );
  function enter(key: string) {
    toggle(null);
    if (room === key) return;
    generation.current++;
    pages.current = 1;
    pinned.current = true;
    scrolled(false);
    lastRead.current = "";
    switchRoom(key);
    setMessages(undefined);
    setBefore(null);
    write("");
    setReply(undefined);
    flag(undefined);
    choose("");
    edit(false);
    show("");
    const url = new URL(location.href);
    url.searchParams.set("room", key);
    window.history.replaceState(null, "", url);
  }
  useEffect(() => {
    let active = true;
    async function beat() {
      if (document.hidden) return;
      try {
        const result = await request({ action: "chatHeartbeat" });
        if (active) {
          setMe(result.me);
          setPeople(result.online);
        }
      } catch {
        if (active) setPeople([]);
      }
    }
    void beat();
    const timer = setInterval(beat, 55000);
    document.addEventListener("visibilitychange", beat);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const sync = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => void update(), 280);
    };
    const stop = watch("chat_messages", sync);
    const fallback = setInterval(() => void update(), 30000);
    const first = setTimeout(() => void update(), 0);
    const invalidate = () => {
      generation.current++;
    };
    document.addEventListener("visibilitychange", sync);
    return () => {
      invalidate();
      clearTimeout(first);
      clearTimeout(timeout);
      stop();
      clearInterval(fallback);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [update]);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        toggle(null);
        choose("");
        flag(undefined);
        edit(false);
        setReply(undefined);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  async function run(task: () => Promise<void>) {
    if (pending) return;
    wait(true);
    show("");
    try {
      await task();
    } catch (e) {
      show(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }
  function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    void run(async () => {
      await request({
        action: "chat",
        ref: room,
        text: text.trim(),
        reply: reply?.key,
      });
      write((current) => (current === text ? "" : current));
      setReply(undefined);
      choose("");
      pinned.current = true;
      pages.current = 1;
      await update();
      input.current?.focus();
    });
  }
  function react(key: string, emoji: string) {
    choose("");
    void run(async () => {
      await request({ action: "chatReact", key, emoji });
      await update();
    });
  }
  function remove(key: string) {
    if (confirm("Remove this message from chat?"))
      void run(async () => {
        await request({ action: "chatRemove", key });
        await update();
      });
  }
  function saveAlias(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const result = await request({ action: "chatAlias", alias });
      setMe(result.me);
      setPeople(result.online);
      edit(false);
      show("Username updated for new messages.");
    });
  }
  function reportMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reason = new FormData(e.currentTarget).get("reason");
    void run(async () => {
      await request({ action: "chatReport", key: report?.key, reason });
      flag(undefined);
      show("Your report was sent to the club moderators.");
    });
  }
  const personButton = (
    <button
      className="identityBtn"
      onClick={() => {
        toggle(null);
        edit(true);
        changeAlias(me?.alias || "");
        show("");
      }}
      title="Change chat username"
      aria-label="Change chat username"
    >
      {me ? (
        <>
          <Avatar person={me} />
          <span>
            <Handle person={me} />
            <span>Your chat identity</span>
          </span>
        </>
      ) : (
        <span>Chat username</span>
      )}
      <PenLine size={15} />
    </button>
  );
  return (
    <main className="chatPage">
      <div className="chatFrame">
        {drawer && (
          <button
            aria-label="Close panel"
            className="shade"
            onClick={() => toggle(null)}
          />
        )}
        <aside className={"roomList " + (drawer === "rooms" ? "drawer" : "")}>
          <div className="chatTitle">
            <h1>Club chat</h1>
            <button
              className="mobileChat"
              onClick={() => toggle(null)}
              aria-label="Close rooms"
            >
              <X />
            </button>
          </div>
          <small>Rooms</small>
          <div className="rooms">
            {rooms.map((r) => (
              <button
                key={r.key}
                className={r.key === room ? "chosen" : ""}
                disabled={pending}
                onClick={() => enter(r.key)}
              >
                <Hash size={17} />
                {r.title}
                {unread.counts[r.key] > 0 && (
                  <b className="badge">{unread.counts[r.key]}</b>
                )}
              </button>
            ))}
          </div>
          <div className="chatHelp">
            {user.admin && (
              <button onClick={() => open("Admin")}>
                <ShieldCheck size={17} />
                Moderation
              </button>
            )}
            <button onClick={() => open("Contact")}>
              <LifeBuoy size={17} />
              Contact club
            </button>
          </div>
          {personButton}
        </aside>
        <section className="room">
          <div className="roomTop">
            <button
              className="mobileChat"
              aria-label="Show rooms"
              onClick={() => toggle("rooms")}
            >
              <Menu />
            </button>
            <Hash size={22} />
            <div>
              <h2>{title}</h2>
              <span>Verified members · IST</span>
            </div>
            <button
              className="peopleBtn"
              onClick={() => toggle("people")}
              aria-label="Show online members"
            >
              <Users size={18} />
              {people.length}
            </button>
          </div>
          <div
            ref={stream}
            className="stream"
            onScroll={(e) => {
              const el = e.currentTarget;
              const close =
                el.scrollHeight - el.scrollTop - el.clientHeight < 55;
              pinned.current = close;
              scrolled(!close);
              if (close) mark(messages?.at(-1));
            }}
          >
            {before && (
              <button
                className="link earlier"
                onClick={() => void update(true)}
              >
                Load earlier messages
              </button>
            )}
            {!messages && !offline ? (
              <div className="bubbleLoad" aria-label="Loading messages">
                <div />
                <div />
                <div />
              </div>
            ) : messages?.length === 0 ? (
              <div className="noMessages">
                <MessagesSquare />
                <h3>Start the conversation</h3>
                <p>Share an idea or ask a question in {title}.</p>
              </div>
            ) : null}
            {messages?.map((m) => (
              <article key={m.key} className={"msg " + (m.mine ? "self" : "")}>
                <Avatar person={m.author} />
                <div className="bubble">
                  <div className="byline">
                    <Handle person={m.author} />
                    {m.mine && <span>You</span>}
                    <time dateTime={m.created}>{time(m.created)}</time>
                  </div>
                  {m.reply && (
                    <blockquote>
                      <b>{m.reply.alias}</b> {m.reply.text}
                    </blockquote>
                  )}
                  <div className="msgText">{m.text}</div>
                  <div className="msgTools">
                    {Object.entries(m.reactions).map(([emoji, v]) => (
                      <button
                        className="reactCount"
                        aria-pressed={v.mine}
                        key={emoji}
                        onClick={() => react(m.key, emoji)}
                      >
                        {emoji} {v.count}
                      </button>
                    ))}
                    <button
                      aria-label="Reply"
                      title="Reply"
                      onClick={() => {
                        setReply(m);
                        choose("");
                        input.current?.focus();
                      }}
                    >
                      <Reply />
                    </button>
                    <button
                      aria-label="React"
                      title="React"
                      aria-expanded={picker === m.key}
                      onClick={() => choose(picker === m.key ? "" : m.key)}
                    >
                      <SmilePlus />
                    </button>
                    {!m.mine && (
                      <button
                        aria-label="Report message"
                        title="Report message"
                        onClick={() => {
                          flag(m);
                          show("");
                        }}
                      >
                        <Flag />
                      </button>
                    )}
                    {user.admin && (
                      <button
                        aria-label="Remove message"
                        title="Remove message"
                        onClick={() => remove(m.key)}
                      >
                        <Trash2 />
                      </button>
                    )}
                  </div>
                  {picker === m.key && (
                    <div className="emojis">
                      {emojis.map((emoji) => (
                        <button key={emoji} onClick={() => react(m.key, emoji)}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="compose">
            {away && (
              <button
                className="latest"
                onClick={() => {
                  bottom();
                  mark(messages?.at(-1));
                }}
              >
                Latest messages <ChevronDown size={16} />
              </button>
            )}
            {offline && (
              <button className="link" onClick={() => void update()}>
                Messages unavailable · Retry
              </button>
            )}
            {status && (
              <div className="chatAlert" role="status">
                {status}
                <button aria-label="Dismiss" onClick={() => show("")}>
                  <X size={15} />
                </button>
              </div>
            )}
            {settings ? (
              <form className="chatPrompt" onSubmit={saveAlias}>
                <label>
                  Chat username
                  <input
                    autoFocus
                    required
                    minLength={3}
                    maxLength={22}
                    pattern="[a-zA-Z][a-zA-Z0-9_\-]{2,21}"
                    placeholder="e.g. PixelMoth"
                    value={alias}
                    onChange={(e) => changeAlias(e.target.value)}
                  />
                </label>
                <span>
                  Choose a pseudonym for chat. Past messages keep their original
                  username.
                </span>
                <div className="actions">
                  <button className="btn primary" disabled={pending}>
                    Save username
                  </button>
                  <button type="button" onClick={() => edit(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : report ? (
              <form className="chatPrompt" onSubmit={reportMessage}>
                <label>
                  Report a message from {report.author.alias}
                  <input
                    autoFocus
                    name="reason"
                    required
                    maxLength={320}
                    placeholder="Tell moderators what happened"
                  />
                </label>
                <div className="actions">
                  <button className="btn primary" disabled={pending}>
                    Send report
                  </button>
                  <button type="button" onClick={() => flag(undefined)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                {reply && (
                  <div className="replying">
                    <span>
                      Replying to <b>{reply.author.alias}</b> ·{" "}
                      {reply.text.slice(0, 70)}
                    </span>
                    <button
                      aria-label="Cancel reply"
                      onClick={() => setReply(undefined)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
                <form className="composer" onSubmit={send}>
                  <textarea
                    ref={input}
                    aria-label="Message"
                    placeholder={"Message #" + title}
                    rows={1}
                    maxLength={800}
                    required
                    value={text}
                    onChange={(e) => write(e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                  />
                  <button
                    className="sendBtn"
                    disabled={!text.trim() || pending}
                    aria-label="Send message"
                  >
                    <SendHorizontal size={20} />
                  </button>
                </form>
                <div className="composeHint">
                  <button
                    onClick={() => {
                      edit(true);
                      changeAlias(me?.alias || "");
                    }}
                  >
                    {me ? "Posting as " + me.alias : "Set your chat username"}{" "}
                    <PenLine size={12} />
                  </button>
                  <span>{text.length} / 800</span>
                </div>
              </>
            )}
          </div>
        </section>
        <aside className={"people " + (drawer === "people" ? "drawer" : "")}>
          <div className="chatTitle">
            <h3>
              <i />
              Online · {people.length}
            </h3>
            <button
              className="mobileChat"
              aria-label="Close members"
              onClick={() => toggle(null)}
            >
              <X />
            </button>
          </div>
          <div className="peopleList">
            {people.map((p) => (
              <div className="onlinePerson" key={p.seed}>
                <Avatar person={p} />
                <Handle person={p} />
                {me?.seed === p.seed && <span>You</span>}
              </div>
            ))}
            {!people.length && <p>Checking who’s online…</p>}
          </div>
          <p className="privacyNote">
            <ShieldCheck size={18} />
            Chat uses a separate username and generated avatar. Keep personal
            details out of your messages.
          </p>
        </aside>
      </div>
    </main>
  );
}
