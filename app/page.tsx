"use client";
import { useState, useEffect, useRef } from "react";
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
  Pause,
  Play,
  BrainCircuit,
  ChartNoAxesCombined,
  Blocks,
  Terminal,
} from "lucide-react";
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

const links = [
  "Home",
  "About",
  "Divisions",
  "Events",
  "Coding Arena",
  "Community",
];
const icons = [BrainCircuit, Blocks, ChartNoAxesCombined, Terminal];
function Logo() {
  return (
    <a href="#home" className="logo">
      <Image src="/mark.svg" alt="" width={49} height={40} />
      CICADA
    </a>
  );
}
export default function Home() {
  const [menu, setMenu] = useState(false),
    [active, setActive] = useState("Home"),
    [paused, setPaused] = useState(false),
    [panel, setPanel] = useState(""),
    [selected, pick] = useState<Item>(),
    [user, setUser] = useState<Student>(),
    [items, setItems] = useState<Item[]>([]),
    [offline, setOffline] = useState(false),
    [tab, setTab] = useState("All");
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
          if (auth) callback();
        }
      })
      .catch((e) => {
        if (active && auth)
          callback(
            auth === "failed"
              ? "Google sign-in did not finish. Use your institute email."
              : e.message,
          );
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
  }, []);
  function open(page: string, item?: Item) {
    setMenu(false);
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
                  className={active === l ? "active" : ""}
                  href={"#" + l.toLowerCase()}
                  onClick={() => setMenu(false)}
                >
                  {l}
                </a>
              ) : (
                <button key={l} onClick={() => open(l)}>
                  {l}
                </button>
              ),
            )}
          </nav>
          <button className="login" onClick={() => open("Dashboard")}>
            {user ? "Dashboard" : "Student Login"}
            <ArrowUpRight size={17} />
          </button>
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
      <main>
        <section id="home" className={"hero" + (paused ? " paused" : "")}>
          <Wake />
          <div className="frame stage">
            <div className="art" aria-hidden>
              <div className="orbit" />
              <Image
                src="/emergence.webp"
                alt=""
                priority
                unoptimized
                width={1536}
                height={1024}
              />
              <Flight paused={paused} />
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
                <button className="btn" onClick={() => open("Coding Arena")}>
                  <CodeXml size={20} />
                  Coding Arena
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
              <button
                onClick={() => setPaused(!paused)}
                aria-label={paused ? "Play animation" : "Pause animation"}
              >
                <span className="eq">
                  {[7, 13, 21, 11, 17, 8, 14].map((v, i) => (
                    <b
                      key={i}
                      style={{ height: v, animationDelay: -i * 0.32 + "s" }}
                    />
                  ))}
                </span>
                {paused ? "Play" : "Motion on"}
                <span className="round">
                  {paused ? (
                    <Play size={13} fill="currentColor" />
                  ) : (
                    <Pause size={13} fill="currentColor" />
                  )}
                </span>
              </button>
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
                We’re the Technology &amp; AI Club of the Indian Institute of
                Management Sambalpur. We bring management students together to
                learn how technology works by building it.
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
                  <strong>
                    {d.head
                      ? "Division head · " + d.head
                      : "Division head to be announced"}
                  </strong>
                  <button className="link" onClick={() => open("Community", d)}>
                    Open channel <ArrowRight size={16} />
                  </button>
                </div>
              </details>
            );
          })}
        </section>
        <section id="events" className="blockwrap frame">
          <div className="kicker">
            <span />
            Club calendar
          </div>
          <h2>
            Events &amp; updates<em>.</em>
          </h2>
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
                open(e.kind === "Contest" ? "Coding Arena" : "Details", e)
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
          <button className="link" onClick={() => open("Coding Arena")}>
            Enter Coding Arena <ArrowRight size={18} />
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
      <dialog
        className={panel === "Profile" ? "profileDialog" : undefined}
        ref={dialog}
        onClose={() => setPanel("")}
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
