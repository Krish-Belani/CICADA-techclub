import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  Download,
} from "lucide-react";
import { dateLabel } from "../../../lib/club";
import {
  dayKey,
  monthDays,
  starts,
  ends,
  availability,
  calendarFiles,
} from "../../../lib/event-time.mjs";
import type { EventRecord } from "../../../lib/logistics";
export const eventUrl = (e: EventRecord) =>
  "/events/" + encodeURIComponent(e.key);
export function SaveDate({ event, now }: { event: EventRecord; now: number }) {
  const files = calendarFiles(event, window.location.origin, now);
  return (
    <div className="saveDate">
      <a
        download={"cicada-" + event.key + ".ics"}
        href={
          "data:text/calendar;charset=utf-8," + encodeURIComponent(files.ics)
        }
      >
        <Download size={15} />
        Download .ics
      </a>
      <a href={files.google} target="_blank" rel="noreferrer">
        <CalendarPlus size={15} />
        Google Calendar
      </a>
    </div>
  );
}
export function Calendar({
  events,
  now,
}: {
  events: EventRecord[];
  now: number;
}) {
  const today = dayKey(new Date(now).toISOString());
  const [month, setMonth] = useState(today.slice(0, 7)),
    [selected, pick] = useState("");
  const first = new Date(month + "-01T00:00:00Z");
  const paths = new Map<string, EventRecord[]>();
  for (const e of events) {
    const key = dayKey(starts(e));
    paths.set(key, [...(paths.get(key) || []), e]);
  }
  const title = first.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  function move(n: number) {
    const day = new Date(first);
    day.setUTCMonth(day.getUTCMonth() + n);
    setMonth(n ? day.toISOString().slice(0, 7) : today.slice(0, 7));
    pick("");
  }
  return (
    <div className="monthView">
      <div className="monthTop">
        <h3 aria-live="polite">{title}</h3>
        <button onClick={() => move(0)}>Today</button>
        <button aria-label="Previous month" onClick={() => move(-1)}>
          <ChevronLeft size={19} />
        </button>
        <button aria-label="Next month" onClick={() => move(1)}>
          <ChevronRight size={19} />
        </button>
      </div>
      <div className="monthGrid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((v) => (
          <span key={v}>{v}</span>
        ))}
        {monthDays(month).map((d, i) => {
          const items = paths.get(d);
          if (!d) return <span key={i} />;
          const day = Number(d.slice(-2));
          return (
            <button
              key={d}
              disabled={!items}
              aria-label={
                day +
                " " +
                title +
                (items ? " · " + items.map((e) => e.title).join(", ") : "")
              }
              aria-current={today === d ? "date" : undefined}
              aria-pressed={selected === d}
              onClick={() => pick(selected === d ? "" : d)}
            >
              {day}
              {items && <i />}
            </button>
          );
        })}
      </div>
      <div className="monthKey">
        {[...paths.keys()].some((k) => k.startsWith(month)) ? (
          <>
            <span /> Select a marked event day
          </>
        ) : (
          "No events listed this month"
        )}{" "}
        <b>IST</b>
      </div>
      {selected &&
        paths.get(selected)?.map((e) => (
          <Link className="dateChoice" key={e.key} href={eventUrl(e)}>
            {e.title} · {dateLabel(starts(e))}
            <ArrowUpRight size={16} />
          </Link>
        ))}
    </div>
  );
}
export function Status({ value }: { value: string }) {
  return <span className={"eventStatus status" + value}>{value}</span>;
}
export function EventCard({
  item: e,
  now,
}: {
  item: EventRecord;
  now: number;
}) {
  const state = availability(e, now);
  return (
    <article className="eventCard">
      <div className="spread">
        <small>{e.kind}</small>
        <Status value={state} />
      </div>
      <h3>
        <Link href={eventUrl(e)}>{e.title}</Link>
      </h3>
      <p>
        {dateLabel(starts(e))}
        {e.venue && (
          <>
            <br />
            {e.venue}
          </>
        )}
        {e.fee && (
          <>
            <br />
            Fee · {e.fee}
          </>
        )}
      </p>
      <Link className="link" href={eventUrl(e) + "#register"}>
        {state === "Open" ? "View & register" : "Registration details"}
        <ArrowUpRight size={16} />
      </Link>
      <SaveDate event={e} now={now} />
    </article>
  );
}
export function Board({ events, now }: { events: EventRecord[]; now: number }) {
  const stages = new Map<string, EventRecord[]>();
  for (const e of events) {
    const stage =
      e.stage ||
      (availability(e, now) === "Closed" ? "Closed" : "Registration open");
    stages.set(stage, [...(stages.get(stage) || []), e]);
  }
  return (
    <section className="logSection" id="upcoming">
      <div className="spread">
        <h2>
          Upcoming events<em>.</em>
        </h2>
        <a className="link" href="#stages">
          View stages ↓
        </a>
      </div>
      <div className="eventGrid">
        {events.map((e) => (
          <EventCard key={e.key} item={e} now={now} />
        ))}
      </div>
      <div className="stageBoard" id="stages">
        <h3>Event stages</h3>
        {[
          "Proposed",
          "Approved",
          "Scheduled",
          "Registration open",
          "Closed",
        ].map(
          (s) =>
            stages.has(s) && (
              <div key={s}>
                <small>{s}</small>
                <div>
                  {stages.get(s)?.map((e) => (
                    <Link href={eventUrl(e)} key={e.key}>
                      {e.title}
                      <ArrowUpRight size={15} />
                    </Link>
                  ))}
                </div>
              </div>
            ),
        )}
      </div>
    </section>
  );
}
export function splitEvents(events: EventRecord[], now: number) {
  return {
    upcoming: events.filter((e) => Date.parse(ends(e)) > now),
    past: events.filter((e) => Date.parse(ends(e)) <= now).reverse(),
  };
}
