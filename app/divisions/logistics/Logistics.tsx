"use client";
import { Ticket, PhotoWall, Countdown } from "../../EventTools";
import Link from "next/link";
import Image from "next/image";
import { type ReactNode, useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  FileText,
  FileSpreadsheet,
  Download,
  Users,
  MapPin,
  Plus,
  Minus,
  ShieldCheck,
  Lightbulb,
  Radio,
  MessageCircle,
  LayoutDashboard,
} from "lucide-react";
import { admit } from "../../../lib/auth";
import {
  request,
  type Student,
  dateLabel,
  photoURL,
  watch,
} from "../../../lib/club";
import {
  directory,
  type Directory,
  type EventRecord,
  type Venue,
} from "../../../lib/logistics";
import { availability, starts, ends } from "../../../lib/event-time.mjs";
import {
  Board,
  Calendar,
  SaveDate,
  Status,
  eventUrl,
  splitEvents,
} from "./Calendar";
import { Trigger, privacyText, type Member } from "./Forms";
import "./logistics.css";
const home = "/divisions/logistics";
const steps = [
  [
    Lightbulb,
    "Plan",
    "Suggest a topic, audience and date. List the room and equipment you’ll need.",
  ],
  [
    ClipboardCheck,
    "Approval",
    "The team checks availability and reviews the proposal with you.",
  ],
  [
    CalendarDays,
    "Registration",
    "Organisers publish the schedule, set a deadline and open places.",
  ],
  [
    Radio,
    "Event day",
    "Volunteers set up the room, welcome participants and check them in.",
  ],
  [
    MessageCircle,
    "Debrief",
    "Share feedback. Organisers review turnout and publish the outcome.",
  ],
] as const;
function Process() {
  return (
    <section className="logSection" id="process">
      <small>Behind the scenes</small>
      <h2>
        How an event runs<em>.</em>
      </h2>
      <ol className="processSteps">
        {steps.map(([Symbol, title, copy], i) => (
          <li key={title}>
            <div>
              <Symbol size={23} strokeWidth={1.6} />
            </div>
            <h3>{title}</h3>
            <p>{copy}</p>
            <span>0{i + 1}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
function Guide({ events }: { events: EventRecord[] }) {
  return (
    <div className="howTo">
      <small>Registration guide</small>
      <h2>
        Join an event<em>.</em>
      </h2>
      <p>
        Sign in with your verified institute email. Choose an event to check its
        deadline and available places.
      </p>
      {(
        [
          [
            "Contest",
            "Coding competitions",
            "Open the competition in CICADA Code and select Register. Return there when the problems unlock.",
          ],
          [
            "Hackathon",
            "Hackathons",
            "Each teammate registers with the same team name. Return to the event page to submit your project link.",
          ],
          [
            "Event",
            "Workshops & sessions",
            "Open the session, check the venue and fee, then confirm your place. Your registration appears on the dashboard.",
          ],
        ] as const
      ).map(([kind, title, text]) => {
        const list = events.filter((e) => e.kind === kind);
        return (
          <details key={kind}>
            <summary>
              {title}
              <Plus />
              <Minus />
            </summary>
            <p>{text}</p>
            {list.map((e) => (
              <Link
                key={e.key}
                className="link"
                href={eventUrl(e) + "#register"}
              >
                {e.title}
                <ArrowUpRight size={16} />
              </Link>
            ))}
            {kind === "Contest" && (
              <Link className="link" href="/code?view=contests">
                Browse competitions <ArrowUpRight size={16} />
              </Link>
            )}
          </details>
        );
      })}
    </div>
  );
}
function VenueDetails({ venue: v }: { venue: Venue }) {
  return (
    <div className="venueDetails">
      <small>
        <MapPin size={15} />
        {v.capacity} places
      </small>
      <h3>{v.title}</h3>
      <p>{v.location}</p>
      <p>{v.directions}</p>
      {v.requestNote && <p>{v.requestNote}</p>}
      {v.mapUrl && (
        <a className="link" href={v.mapUrl} target="_blank" rel="noreferrer">
          Open map <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  );
}
function Facilities({ data, member }: { data: Directory; member: Member }) {
  if (!data.venues.length && !data.equipment.length) return null;
  return (
    <section className="logSection" id="venues">
      <small>On campus</small>
      <h2>
        Venues &amp; equipment<em>.</em>
      </h2>
      <p>
        Include the room, expected attendance, equipment and timings in your
        event proposal.
      </p>
      <div className="eventGrid">
        {data.venues.map((v) => (
          <VenueDetails key={v.key} venue={v} />
        ))}
      </div>
      {data.equipment.map((e) => (
        <div key={e.key} className="gearRow">
          <h3>
            {e.title} × {e.quantity}
          </h3>
          <div>
            {data.venues.find((v) => v.key === e.venue)?.title}
            <p>{e.requestNote}</p>
          </div>
        </div>
      ))}
      <Trigger member={member} action="proposeEvent" style="link">
        Request a room or equipment <ArrowRight size={17} />
      </Trigger>
    </section>
  );
}
function Resources({ data }: { data?: Directory }) {
  const files = [
    [
      "Event checklist",
      "event-checklist.html",
      "Printable HTML",
      ClipboardCheck,
    ],
    [
      "Volunteer handbook",
      "volunteer-handbook.html",
      "Printable HTML",
      FileText,
    ],
    ["Event run-sheet", "run-sheet.csv", "CSV template", FileSpreadsheet],
  ] as const;
  return (
    <section className="logSection" id="resources">
      <small>Organiser toolkit</small>
      <h2>
        Resources<em>.</em>
      </h2>
      <div className="downloads">
        {files.map(([name, url, kind, Symbol]) => (
          <a key={name} download href={"/resources/" + url}>
            <Symbol />
            <div>
              {name}
              <small>{kind}</small>
            </div>
            <Download size={19} />
          </a>
        ))}
        {data?.resources.map((r) => (
          <a key={r.key} href={r.url} rel="noreferrer" target="_blank">
            <FileText />
            <div>
              {r.title}
              {r.description && <p>{r.description}</p>}
            </div>
            <ArrowUpRight />
          </a>
        ))}
      </div>
    </section>
  );
}
function Archive({ past, data }: { past: EventRecord[]; data: Directory }) {
  if (!past.length) return null;
  return (
    <section id="archive" className="logSection">
      <small>Event archive</small>
      <h2>
        Past events<em>.</em>
      </h2>
      <div className="eventGrid">
        {past.map((e) => {
          const image = data.photos.find((p) => p.ref === e.key && p.fileId);
          return (
            <article className="eventCard" key={e.key}>
              {image?.fileId && (
                <Image
                  src={photoURL(image.fileId)}
                  width={540}
                  height={300}
                  unoptimized
                  alt={image.caption || image.title}
                />
              )}
              <small>{dateLabel(starts(e))}</small>
              <h3>
                <Link href={eventUrl(e)}>{e.title}</Link>
              </h3>
              {e.report && (
                <>
                  <p>
                    {e.report.attendance} attended · {e.report.registrations}{" "}
                    registered
                  </p>
                  <p>{e.report.outcome}</p>
                </>
              )}
              <Link className="link" href={eventUrl(e) + "#feedback"}>
                View event &amp; give feedback <ArrowUpRight size={16} />
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
function Registration({
  event: e,
  member,
  now,
}: {
  event: EventRecord;
  member: Member;
  now: number;
}) {
  const [booking, set] = useState<{
    registered: boolean;
    remaining?: number;
    team?: string;
    status: string;
  }>();
  const [error, fail] = useState(false);
  const user = member.user;
  useEffect(() => {
    if (!user) return;
    let active = true;
    const poll = () =>
      request({ action: "eventStatus", ref: e.key })
        .then((r) => {
          if (active) {
            set(r);
            fail(false);
          }
        })
        .catch(() => {
          if (active) fail(true);
        });
    void poll();
    const timer = setInterval(() => {
      if (!document.hidden) void poll();
    }, 15000);
    return () => {
      clearInterval(timer);
      active = false;
    };
  }, [e, user]);
  const closed = availability(e, now) === "Closed",
    state = closed ? "Closed" : booking?.status || availability(e, now);
  const contest = e.kind === "Contest";
  return (
    <div className="regBox" id="register">
      <div className="spread">
        <h3>Registration</h3>
        <Status value={state} />
        {booking?.remaining !== undefined && (
          <small>{booking.remaining} seats left</small>
        )}
      </div>
      <p>
        {e.deadline && e.deadline !== e.date
          ? "Register by " + dateLabel(e.deadline)
          : contest
            ? "Round ends " + dateLabel(e.date)
            : "Start · " + dateLabel(e.date)}
      </p>
      {error ? (
        <p role="alert">
          Could not verify your place.{" "}
          <button className="link" onClick={member.refresh}>
            Try again
          </button>
        </p>
      ) : user === undefined || (user && !booking) ? (
        <p>Checking membership…</p>
      ) : booking?.registered ? (
        <>
          <strong>Registered {booking.team}</strong>
          <Ticket eventId={e.key} />
          {e.kind === "Hackathon" && Date.parse(e.date) > now && (
            <Trigger action="submit" member={member} event={e} />
          )}
          {Date.parse(starts(e)) > now && (
            <Trigger
              action="cancelRegistration"
              member={member}
              event={e}
              style="btn"
            />
          )}
        </>
      ) : state === "Open" && !contest ? (
        <Trigger action="register" event={e} member={member}>
          {user ? "Register" : "Sign in to register"}
          <ArrowUpRight size={17} />
        </Trigger>
      ) : state === "Full" ? (
        <p>All places are taken. Check back after a cancellation.</p>
      ) : state === "Closed" ? (
        <p>Registration is closed.</p>
      ) : null}
      {contest && (
        <Link className="btn primary" href={"/code?contest=" + e.key}>
          {booking?.registered || state === "Closed"
            ? "Open competition"
            : "Register in CICADA Code"}
          <ArrowUpRight size={15} />
        </Link>
      )}
      <a className="privacyLink" href="#privacy">
        Registration privacy
      </a>
    </div>
  );
}
function EventPage({
  item: e,
  data,
  member,
  now,
  revision,
}: {
  item: EventRecord;
  data: Directory;
  member: Member;
  now: number;
  revision: number;
}) {
  const done = Date.parse(ends(e)) <= now,
    v = data.venues.find((v) => v.key === e.venueId);
  const pics = data.photos.filter((p) => p.ref === e.key && p.fileId);
  return (
    <div className="eventPage">
      <Link href={home + "#calendar"} className="link">
        <ArrowLeft size={16} />
        All events
      </Link>
      <div className="detailIntro">
        <small>
          {e.kind} · {done ? "Past event" : e.stage || "Club event"}
        </small>
        <h1>
          {e.title}
          <em>.</em>
        </h1>
        <p>
          {dateLabel(starts(e))}
          {e.end || e.start ? " – " + dateLabel(ends(e)) : ""}
        </p>
        <Countdown start={starts(e)} end={ends(e)} />
        <SaveDate event={e} now={now} />
        <div className="actions flex-wrap mt-5">
          {[
            ["teams", "Find teammates"],
            ["polls", "Live polls"],
            ["questions", "Event Q&A"],
          ].map(([tab, label]) => (
            <Link
              key={tab}
              href={
                "/campus?tab=" + tab + "&event=" + encodeURIComponent(e.key)
              }
              className="link"
            >
              {label} ↗
            </Link>
          ))}
        </div>
        {!e.end && !e.start && (
          <p className="timeNote">
            Only the start time is published. Google Calendar reserves one hour
            by default.
          </p>
        )}
      </div>
      <div className="eventLayout">
        <div>
          <h2>
            About the event<em>.</em>
          </h2>
          <p>{e.text}</p>
          {(
            [
              ["Venue", v?.title || e.venue],
              ["Who can attend", e.audience],
              ["Fee", e.fee],
              ["Schedule", e.schedule],
              ["Frequently asked questions", e.faq],
            ] as const
          ).map(
            ([title, body]) =>
              body && (
                <div className="eventField" key={title}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              ),
          )}
          {v && <VenueDetails venue={v} />}
          {e.report && (
            <div className="eventField">
              <h3>Event report</h3>
              <p>
                {e.report.registrations} registered · {e.report.attendance}{" "}
                attended
              </p>
              <p>{e.report.outcome}</p>
            </div>
          )}
          <PhotoWall photos={pics} />
        </div>
        <div>
          {done ? (
            <div className="regBox" id="feedback">
              {member.user && <Ticket eventId={e.key} />}
              <h3>How did it go?</h3>
              <p>
                Tell the organisers what to keep or change for the next event.
              </p>
              <Trigger action="feedback" event={e} member={member}>
                Give feedback
              </Trigger>
              {e.kind === "Contest" && (
                <Link className="link" href={"/code?contest=" + e.key}>
                  Competition results ↗
                </Link>
              )}
            </div>
          ) : (
            <Registration key={revision} event={e} member={member} now={now} />
          )}
          {Date.parse(starts(e)) > now && (
            <Trigger action="volunteer" style="link" event={e} member={member}>
              Volunteer for this event <ArrowUpRight size={16} />
            </Trigger>
          )}
        </div>
      </div>
    </div>
  );
}
function FAQ() {
  return (
    <section className="logSection" id="faq">
      <small>FAQ</small>
      <h2>
        Before you register<em>.</em>
      </h2>
      {[
        [
          "Do I need to be a member?",
          "Anyone can browse the calendar. To register, volunteer, propose an event or send feedback, sign in with a verified @iimsambalpur.ac.in account.",
        ],
        [
          "What if I can't attend after registering?",
          "Open the event from your dashboard and choose Cancel registration before it starts. Once you’ve checked in or submitted a project, contact the organisers. For competitions, manage your place before the round begins.",
        ],
        [
          "Is there a fee?",
          "Check the fee listed on each event. If no fee is listed, ask the organisers before registering. CICADA does not collect payments on this site.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <Plus />
            <Minus />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </section>
  );
}
export default function Logistics({
  eventId,
  children,
}: {
  eventId?: string;
  children?: ReactNode;
}) {
  const [user, setUser] = useState<Student | null>();
  const [data, set] = useState<Directory>();
  const [failure, fail] = useState(false);
  const [now, tick] = useState<number>();
  const [revision, update] = useState(0);
  const refresh = useCallback(() => update((x) => x + 1), []);
  useEffect(() => {
    let active = true;
    admit()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    const timer = setInterval(() => tick(Date.now()), 15000);
    let queued = false;
    const resume = () => {
      if (document.hidden || document.querySelector("dialog[open]")) {
        queued = true;
        return;
      }
      queued = false;
      refresh();
    };
    const closed = () => {
      if (queued) resume();
    };
    const stop = watch("content", resume);
    document.addEventListener("close", closed, true);

    document.addEventListener("visibilitychange", resume);
    return () => {
      active = false;
      clearInterval(timer);
      stop();
      document.removeEventListener("close", closed, true);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [refresh]);
  useEffect(() => {
    let live = true;
    directory()
      .then((d) => {
        if (live) {
          set(d);
          fail(false);
          tick(Date.now());
        }
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [revision]);
  const ready = !!data && !!now;
  useEffect(() => {
    if (ready && location.hash) {
      const node = document.getElementById(location.hash.slice(1));
      if (node) node.scrollIntoView();
    }
  }, [ready, eventId]);
  const member = { user, login: setUser, refresh };
  const { upcoming, past } = splitEvents(data?.events || [], now || 0);
  const volunteerEvents = upcoming.filter(
    (e) => Date.parse(starts(e)) > (now || 0),
  );
  const item = data?.events.find((e) => e.key === eventId);
  return (
    <main className="logistics">
      <div className="logHeader">
        <div className="logWidth bar">
          <Link className="logo" href="/">
            <Image src="/mark.svg" alt="" width={46} height={39} />
            CICADA
          </Link>
          <div className="logNav">
            {[
              ["calendar", "Calendar"],
              ["process", "How it works"],
              ["resources", "Resources"],
              ["faq", "FAQ"],
            ].map(([hash, label]) => (
              <Link key={hash} href={home + "#" + hash}>
                {label}
              </Link>
            ))}
          </div>
          <Link className="btn" href="/dashboard">
            <LayoutDashboard size={16} />
            Dashboard
          </Link>
        </div>
      </div>
      {!eventId && (
        <div className="logHero">
          <div className="logWidth">
            <div className="heroBody">
              <div className="kicker">
                <span />
                Club division
              </div>
              <h1>
                Logistics <em>&amp;</em>
                <br />
                Operations<em>.</em>
              </h1>
              <p>
                Find your next CICADA event, pitch a workshop or help the team
                run it at IIM Sambalpur.
              </p>
              <div className="actions">
                <a href="#calendar" className="btn primary">
                  <CalendarDays size={18} />
                  View calendar
                </a>
                <Trigger member={member} action="proposeEvent" style="btn">
                  Propose an event <ArrowUpRight size={17} />
                </Trigger>
              </div>
            </div>
            {children}
          </div>
        </div>
      )}
      <div className="logWidth">
        {failure && (
          <p role="alert">
            Couldn’t refresh the event listings.{" "}
            <button className="link" onClick={refresh}>
              Try again
            </button>
          </p>
        )}
        {eventId ? (
          ready ? (
            item ? (
              <EventPage
                item={item}
                member={member}
                now={now}
                data={data}
                revision={revision}
              />
            ) : (
              <p>
                This event isn’t listed.{" "}
                <Link className="link" href={home}>
                  Browse events
                </Link>
              </p>
            )
          ) : (
            !failure && <p role="status">Loading event…</p>
          )
        ) : (
          <>
            <section className="logSection calendarBlock" id="calendar">
              <div>
                <small>Club calendar</small>
                <h2>
                  Event calendar<em>.</em>
                </h2>
                {ready ? (
                  <Calendar now={now} events={data.events} />
                ) : (
                  !failure && <p role="status">Loading dates…</p>
                )}
              </div>
              <Guide events={upcoming} />
            </section>
            {ready && !!upcoming.length && (
              <Board events={upcoming} now={now} />
            )}
            <Process />
            <section className="volunteerStrip" id="volunteer">
              <Users size={34} />
              <div>
                <h2>
                  Volunteer with CICADA<em>.</em>
                </h2>
                <p>
                  Set up equipment, welcome participants or keep sessions on
                  time. Choose an event or offer to help at the next one.
                </p>
              </div>
              <Trigger
                action="volunteer"
                member={member}
                events={volunteerEvents}
              >
                Volunteer <ArrowUpRight size={17} />
              </Trigger>
            </section>
            {data && <Facilities data={data} member={member} />}
            <Resources data={data} />
            {data && <Archive data={data} past={past} />}
            <FAQ />
          </>
        )}
        <div id="privacy" className="logPrivacy">
          <h3>
            <ShieldCheck size={19} />
            Registration &amp; data privacy
          </h3>
          <p>{privacyText}</p>
        </div>
        <div className="logFoot">
          <Link href="/">← CICADA home</Link>
          <Link href={home + "#volunteer"}>Volunteer ↗</Link>
          {(user?.admin || user?.leads?.includes("logistics")) && (
            <Link href="/admin/operations">Manage events ↗</Link>
          )}
        </div>
      </div>
    </main>
  );
}
