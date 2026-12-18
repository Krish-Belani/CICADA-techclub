"use client";
import { useState, useEffect, useRef } from "react";
import { Explorer } from "./Explorer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare, LayoutDashboard, LogOut } from "lucide-react";
import { Dashboard, Loading } from "./dashboard/Dashboard";
import { Chat } from "./chat/Chat";
import { useUnread } from "../lib/useUnread";
import SignIn from "./SignIn";
import { account } from "../lib/club";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  Menu,
  X,
  CodeXml,
  Plus,
  Minus,
  BrainCircuit,
  ChartNoAxesCombined,
  Blocks,
  Terminal,
} from "lucide-react";
import { Motion } from "./Motion";
import { Flight, Wake } from "./Flight";
import {
  type Student,
  rows,
  defaults,
  watch,
  dateLabel,
  type Item,
} from "../lib/club";
import Portal from "./Portal";
import { admit } from "../lib/auth";

const links = ["Home", "About", "Divisions", "Events", "CICADA Code"];
const icons = [BrainCircuit, Blocks, ChartNoAxesCombined, Terminal];
function Logo() {
  return (
    <Link href="/#home" className="logo">
      <Image src="/mark.svg" alt="" width={49} height={40} />
      CICADA
    </Link>
  );
}
export default function ClubShell({
  section,
}: {
  section: "home" | "dashboard" | "chat";
}) {
  const router = useRouter();
  const home = section === "home";
  const [checking, check] = useState(true);
  const [revision, refreshDashboard] = useState(0);
  const [failedLogout, failLogout] = useState(false);
  async function logout() {
    try {
      await unread.pause();
      await account.deleteSession({ sessionId: "current" });
      setUser(undefined);
      router.replace("/");
    } catch {
      unread.resume();
      failLogout(true);
    }
  }
  const [menu, setMenu] = useState(false),
    [active, setActive] = useState("Home"),
    [panel, setPanel] = useState(""),
    [selected, pick] = useState<Item>(),
    [user, setUser] = useState<Student>(),
    [items, setItems] = useState<Item[]>([]),
    [offline, setOffline] = useState(false),
    [tab, setTab] = useState("All");
  const unread = useUnread(user?.$id);
  const dialog = useRef<HTMLDialogElement>(null);
  const divisions = [
    ...defaults.map(
      (d) => items.find((i) => i.key === d.key && i.kind === "Division") || d,
    ),
    ...items.filter(
      (i) => i.kind === "Division" && !defaults.some((d) => i.key === d.key),
    ),
  ];
  const events = items.filter(
    (i) =>
      ["Event", "Hackathon", "Contest", "Announcement", "Result"].includes(
        i.kind,
      ) &&
      (tab === "All" || i.kind === tab),
  );
  const refresh = () =>
    rows("content")
      .then((r) => {
        setItems(r);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  useEffect(() => {
    let active = true;
    if (new URLSearchParams(location.search).get("filter") === "hackathons")
      queueMicrotask(() => setTab("Hackathon"));
    const auth = new URLSearchParams(location.search).get("auth");
    function callback(message?: string) {
      window.history.replaceState(null, "", location.pathname);
      if (message) sessionStorage.setItem("auth-message", message);
      setPanel("Dashboard");
      dialog.current?.showModal();
    }
    admit()
      .then((student) => {
        if (active) {
          setUser(student);
          if (auth) router.replace("/dashboard");
        }
      })
      .catch((e) => {
        if (active && auth)
          callback(
            auth === "failed"
              ? "Google sign-in did not finish. Use your institute email."
              : e.message,
          );
      })
      .finally(() => {
        if (active) check(false);
      });

    void refresh();
    const stop = watch("content", refresh);
    function scroll() {
      setActive(
        ["Events", "Divisions", "About"].find(
          (l) =>
            (document.getElementById(l.toLowerCase())?.getBoundingClientRect()
              .top || 0) <
            innerHeight * 0.4,
        ) || "Home",
      );
    }
    scroll();
    window.addEventListener("scroll", scroll);
    return () => {
      active = false;
      stop();
      window.removeEventListener("scroll", scroll);
    };
  }, [router]);
  function open(page: string, item?: Item) {
    setMenu(false);
    if (
      page === "Details" &&
      item &&
      ["Event", "Hackathon"].includes(item.kind)
    ) {
      router.push("/events/" + encodeURIComponent(item.key));
      return;
    }
    if (page === "CICADA Code") {
      router.push(
        "/code" +
          (item?.kind === "Contest"
            ? "?contest=" + encodeURIComponent(item.key)
            : ""),
      );
      return;
    }
    if (page === "Community") {
      router.push(
        "/chat" + (item ? "?room=" + encodeURIComponent(item.key) : ""),
      );
      return;
    }
    if (page === "Dashboard" && user) {
      close();
      if (section !== "dashboard") router.push("/dashboard");
      return;
    }
    pick(item);
    setPanel(page);
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function close() {
    dialog.current?.close();
    setPanel("");
  }
  return (
    <>
      <header>
        <div className="frame bar">
          <Logo />
          <nav className={menu ? "shown" : ""}>
            {links.map((l, i) =>
              i < 4 ? (
                <a
                  key={l}
                  className={home && active === l ? "active" : ""}
                  href={"/#" + l.toLowerCase()}
                  onClick={() => setMenu(false)}
                >
                  {l}
                </a>
              ) : (
                <Link key={l} href="/code">
                  Code
                </Link>
              ),
            )}
            <Link href="/campus">Campus</Link>
            {!user && <Link href="/chat">Chat</Link>}
          </nav>
          {user ? (
            <div className="memberNav">
              <Link
                href="/dashboard"
                className={section === "dashboard" ? "current" : ""}
                aria-label="Dashboard"
              >
                <LayoutDashboard size={17} />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/chat"
                className={section === "chat" ? "current" : ""}
              >
                <MessageSquare size={17} />
                Chat
                {unread.total > 0 && (
                  <b
                    className="badge"
                    aria-label={unread.total + " unread messages"}
                  >
                    {unread.total > 99 ? "99+" : unread.total}
                  </b>
                )}
              </Link>
              <button onClick={logout} aria-label="Sign out" title="Sign out">
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <button className="login" onClick={() => open("Dashboard")}>
              Student Login
              <ArrowUpRight size={17} />
            </button>
          )}
          <button
            className="hamburger"
            aria-label="Toggle menu"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {failedLogout && (
        <button className="logoutError" onClick={logout}>
          Sign out failed. Try again
        </button>
      )}
      {home ? (
        <>
          <Motion count={divisions.length} />
          <main>
            <section id="home" className="hero">
              <Wake />
              <div className="frame stage">
                <div className="art">
                  <div className="orbit" />
                  <Flight />
                </div>
                <motion.div
                  className="copy"
                  initial={{ y: 12 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.7 }}
                >
                  <div className="kicker">
                    <span /> IIM SAMBALPUR
                  </div>
                  <h1>CICADA</h1>
                  <h2>
                    Technology <em>&amp;</em> AI Club
                  </h2>
                  <p>
                    A student-led community at IIM Sambalpur building projects,
                    solving challenges, and exploring AI.
                  </p>
                  <div className="actions">
                    <a className="btn primary" href="#about">
                      Explore the Club <ArrowRight size={19} />
                    </a>
                    <button className="btn" onClick={() => open("CICADA Code")}>
                      <CodeXml size={20} />
                      CICADA Code
                    </button>
                  </div>
                </motion.div>
                <div className="rail">
                  <a href="#about">
                    <span className="round">
                      <ArrowDown size={16} />
                    </span>{" "}
                    Scroll to explore
                  </a>
                </div>
              </div>
            </section>
            <section id="about" className="blockwrap frame">
              <div className="kicker">
                <span />
                About CICADA
              </div>
              <div className="split">
                <h2>
                  Ideas take flight<em>.</em>
                </h2>
                <div>
                  <p>
                    We’re the Technology &amp; AI Club of the Indian Institute
                    of Management Sambalpur. We bring management students
                    together to learn how technology works by building it.
                  </p>
                  <p>
                    Start with a coding challenge, join a division, or find
                    teammates for a hackathon.
                  </p>
                  <div className="flex flex-wrap gap-6">
                    {["Members", "Projects", "Community"].map((l) => (
                      <button className="link" key={l} onClick={() => open(l)}>
                        {l}
                        <ArrowUpRight size={17} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
            <section id="divisions" className="blockwrap frame">
              <div className="kicker">
                <span />
                Find your team
              </div>
              <h2>
                Club divisions<em>.</em>
              </h2>
              <div className="tally">
                <span>
                  <b className="countUp">{divisions.length}</b> divisions
                </span>
                <span>
                  <b className="countUp">
                    {items.filter((i) => i.kind === "Project").length}
                  </b>{" "}
                  projects
                </span>
              </div>
              <div className="flex flex-wrap gap-6 mb-6">
                <Link className="link" href="/divisions/game-dev">
                  Game Development <ArrowUpRight size={18} />
                </Link>
                <Link href="/divisions/logistics" className="link">
                  Logistics &amp; Operations <ArrowUpRight size={18} />
                </Link>
                <Link className="link" href="/divisions/pr">
                  PR &amp; Media <ArrowUpRight size={18} />
                </Link>
              </div>
              <div className="divisionClip">
                <div className="divisionTrack">
                  {divisions.map((d, i) => {
                    const Icon = icons[i % icons.length];
                    return (
                      <details key={d.key}>
                        <summary>
                          <Icon strokeWidth={1.5} />
                          {d.title}
                          <Plus />
                          <Minus />
                        </summary>
                        <div className="detail">
                          <p>{d.text}</p>
                          {d.key === "build" && (
                            <Link
                              className="link mb-4"
                              href="/divisions/game-dev"
                            >
                              Play in the arcade <ArrowRight size={16} />
                            </Link>
                          )}
                          {/PR\s*(&|and)\s*Media/i.test(d.title) && (
                            <Link href="/divisions/pr" className="link mb-4">
                              Press kit &amp; partnerships{" "}
                              <ArrowRight size={16} />
                            </Link>
                          )}
                          {["coding", "hackathons"].includes(d.key) && (
                            <div className="actions">
                              <Link className="btn primary" href="/code">
                                Open CICADA Code <CodeXml size={18} />
                              </Link>
                              <Link className="link" href="/divisions/coding">
                                Division &amp; hackathons{" "}
                                <ArrowRight size={16} />
                              </Link>
                            </div>
                          )}
                          <strong>
                            {d.head
                              ? "Division head · " + d.head
                              : "Division head to be announced"}
                          </strong>
                          <button
                            className="link"
                            onClick={() => open("Community", d)}
                          >
                            Open channel <ArrowRight size={16} />
                          </button>
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            </section>
            <Explorer divisions={divisions} items={items} open={open} />
            <section id="events" className="blockwrap frame">
              <div className="kicker">
                <span />
                Club calendar
              </div>
              <h2>
                Events &amp; updates<em>.</em>
              </h2>
              <Link href="/divisions/logistics#calendar" className="link mb-6">
                Event calendar &amp; registration <ArrowUpRight size={18} />
              </Link>
              <div className="tabs">
                {[
                  "All",
                  "Event",
                  "Hackathon",
                  "Contest",
                  "Announcement",
                  "Result",
                ].map((t) => (
                  <button
                    key={t}
                    className={tab === t ? "on" : ""}
                    onClick={() => setTab(t)}
                  >
                    {t === "All" ? t : t + "s"}
                  </button>
                ))}
              </div>
              {events.map((e) => (
                <button
                  className="row"
                  key={e.key}
                  onClick={() =>
                    open(e.kind === "Contest" ? "CICADA Code" : "Details", e)
                  }
                >
                  <span>
                    <small>
                      {e.kind} {dateLabel(e.date)}
                    </small>
                    {e.title}
                  </span>
                  <ArrowUpRight />
                </button>
              ))}
              {!events.length && (
                <p>
                  {offline
                    ? "Club updates are unavailable. Try again shortly."
                    : tab === "All"
                      ? "No events announced yet. Try a coding challenge while you wait."
                      : "No " + tab.toLowerCase() + "s published yet."}
                </p>
              )}
              <button className="link" onClick={() => open("CICADA Code")}>
                Enter CICADA Code <ArrowRight size={18} />
              </button>
            </section>
          </main>
          <footer>
            <div className="frame bar">
              <Logo />
              <button className="link" onClick={() => open("Contact")}>
                Contact the club <ArrowUpRight size={16} />
              </button>
              <a href="#home" aria-label="Back to top" className="round">
                <ArrowUp size={17} />
              </a>
            </div>
          </footer>
        </>
      ) : checking ? (
        <Loading />
      ) : !user ? (
        <main className="accessPage">
          <div className="panel">
            <div className="kicker">
              <span />
              CICADA · {section}
            </div>
            <SignIn done={setUser} />
          </div>
        </main>
      ) : section === "dashboard" ? (
        <Dashboard {...{ items, user, open, offline, revision }} />
      ) : (
        <Chat {...{ user, divisions, open, unread }} />
      )}
      <dialog
        className={panel === "Profile" ? "profileDialog" : undefined}
        ref={dialog}
        onClose={() => {
          setPanel("");
          refreshDashboard((v) => v + 1);
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="panel">
          <button aria-label="Close" className="close round" onClick={close}>
            <X size={18} />
          </button>
          {panel && (
            <Portal
              key={panel}
              toDashboard={() => {
                close();
                router.push("/dashboard");
              }}
              {...{
                panel,
                selected,
                user,
                setUser,
                items,
                divisions,
                open,
                refresh,
                close,
              }}
            />
          )}
        </div>
      </dialog>
    </>
  );
}
