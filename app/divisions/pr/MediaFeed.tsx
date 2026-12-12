"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Play,
  X,
  ArrowRight,
} from "lucide-react";
import { dateLabel, photoURL, watch } from "../../../lib/club";
import {
  publicMedia,
  type Highlight,
  type PublicData,
} from "../../../lib/public-media";
import { secureLink, youtubeId } from "../../../lib/media.mjs";

function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current!;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !window.IntersectionObserver
    )
      return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      function draw(time: number) {
        const fraction = Math.min(1, Math.max(0, (time - start) / 950));
        node.textContent = String(
          Math.round(value * (1 - Math.pow(1 - fraction, 3))),
        );
        if (fraction < 1) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}
function Viewer({
  items,
  start,
  close,
}: {
  items: Highlight[];
  start: number;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, pick] = useState(start);
  const item = items[index];
  function move(step: number) {
    pick((i) => (i + step + items.length) % items.length);
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="prViewer"
      ref={dialog}
      aria-label="Event highlights"
      onCancel={close}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}
    >
      <div className="prTools">
        <span>
          {index + 1} / {items.length}
        </span>
        <button onClick={close} aria-label="Close gallery">
          <X />
        </button>
      </div>
      {item.fileId ? (
        <Image
          width={1400}
          height={850}
          src={photoURL(item.fileId)}
          alt={item.caption || item.title}
          unoptimized
        />
      ) : (
        <iframe
          key={item.key}
          title={item.title}
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          src={
            "https://www.youtube-nocookie.com/embed/" + youtubeId(item.videoUrl)
          }
        />
      )}
      <div className="prTools">
        {items.length > 1 && (
          <button aria-label="Previous highlight" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
        )}
        <div aria-live="polite">
          <h3>{item.title}</h3>
          {item.caption && <p>{item.caption}</p>}
          {item.videoUrl && (
            <a
              className="link"
              target="_blank"
              rel="noreferrer"
              href={secureLink(item.videoUrl)}
            >
              Watch on YouTube ↗
            </a>
          )}
        </div>
        {items.length > 1 && (
          <button aria-label="Next highlight" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        )}
      </div>
    </dialog>
  );
}
function Gallery({ groups }: { groups: PublicData["highlights"] }) {
  const [selected, choose] = useState<{ items: Highlight[]; start: number }>();
  return (
    <section className="prSection">
      <small>Gallery</small>
      <h2>
        Event highlights<em>.</em>
      </h2>
      {groups.map(({ event, media }) => (
        <div className="prGroup" key={event.key}>
          <Link className="link" href={"/events/" + event.key}>
            {event.title} <ArrowRight size={16} />
          </Link>
          <div className="prGrid">
            {media.map((item, start) => (
              <button
                className="prThumb"
                key={item.key}
                onClick={() => choose({ items: media, start })}
              >
                {item.fileId ? (
                  <Image
                    width={540}
                    height={320}
                    unoptimized
                    loading="lazy"
                    src={photoURL(item.fileId)}
                    alt=""
                  />
                ) : (
                  <span>
                    <Play />
                    YouTube
                  </span>
                )}
                <strong>{item.title}</strong>
              </button>
            ))}
          </div>
        </div>
      ))}
      {selected && <Viewer {...selected} close={() => choose(undefined)} />}
    </section>
  );
}
function News({ data }: { data: PublicData }) {
  return (
    <>
      {!!data.counts.length && (
        <div className="prNumbers">
          {data.counts.map(([label, value, note]) => (
            <div key={label}>
              <strong aria-label={String(value)}>
                <Count value={value} />
              </strong>
              <h3>{label}</h3>
              <p className="prFine">{note}</p>
            </div>
          ))}
        </div>
      )}
      {!!data.news.length && (
        <section className="prSection">
          <small>Newsroom</small>
          <h2>
            Club news<em>.</em>
          </h2>
          {data.news.map((n) => (
            <article className="prStory" key={n.key}>
              <div>
                <small>{n.kind}</small>
                {dateLabel(n.created)}
              </div>
              <div>
                <h3>{n.title}</h3>
                <p>{n.text}</p>
                {secureLink(n.url) && (
                  <a
                    href={secureLink(n.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="link"
                  >
                    Read more ↗
                  </a>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
      {!!data.social.length && (
        <section className="prSection">
          <small>Social channels</small>
          <h2>
            From the club<em>.</em>
          </h2>
          <div className="prGrid">
            {data.social.map((s) => (
              <a
                key={s.key}
                target="_blank"
                rel="noreferrer"
                className="postLink"
                href={secureLink(s.url)}
              >
                <small>
                  {new URL(s.url!).hostname} <ArrowUpRight size={17} />
                </small>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </a>
            ))}
          </div>
        </section>
      )}
      {!!data.highlights.length && <Gallery groups={data.highlights} />}
      {!!data.quotes.length && (
        <section className="prSection">
          <small>Community</small>
          <h2>
            Student voices<em>.</em>
          </h2>
          <div className="prGrid">
            {data.quotes.map((q) => (
              <figure key={q.key}>
                <blockquote>“{q.quote}”</blockquote>
                <figcaption>{q.attribution}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
export function MediaFeed({ children }: { children: ReactNode }) {
  const [data, set] = useState<PublicData>();
  const [failed, fail] = useState(false);
  const [refresh, retry] = useState(0);
  useEffect(() => {
    let live = true;
    publicMedia()
      .then((result) => {
        if (live) {
          set(result);
          fail(false);
        }
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [refresh]);
  useEffect(() => {
    const stops = ["content", "gallery", "sponsors", "testimonials"].map((t) =>
      watch(t, () => retry((n) => n + 1)),
    );
    return () => stops.forEach((stop) => stop());
  }, []);
  return (
    <>
      {failed && (
        <p role="alert">
          Club updates could not load.{" "}
          <button className="link" onClick={() => retry((v) => v + 1)}>
            Try again
          </button>
        </p>
      )}
      {data && <News data={data} />}
      {children}
      <section className="prSection" id="partners">
        <div className="prPair">
          <div>
            <small>Industry &amp; sponsors</small>
            <h2>
              Partner with us<em>.</em>
            </h2>
            <p>
              Bring a technical problem to management students at IIM Sambalpur.
              We welcome workshop speakers, project mentors and support for
              student hackathons.
            </p>
            <Link className="link" href="/divisions/logistics#calendar">
              Explore the event calendar <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="prOffer">
            {[
              [
                "Lead a workshop",
                "Walk students through a tool or decision your team uses in practice.",
              ],
              [
                "Mentor a project",
                "Review prototypes and help students turn feedback into their next iteration.",
              ],
              [
                "Support an event",
                "Propose a challenge, share technical expertise or sponsor event resources.",
              ],
            ].map(([title, body], i) => (
              <div key={title}>
                <small>0{i + 1}</small>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        {!!data?.past.length && (
          <div className="prGroup">
            <h3>Past events</h3>
            {data.past.map((e) => (
              <Link key={e.key} className="link" href={"/events/" + e.key}>
                {e.title} <ArrowUpRight size={15} />
              </Link>
            ))}
          </div>
        )}
        {!!data?.partners.length && (
          <div className="prGroup">
            <h3>Partners &amp; sponsors</h3>
            <div className="prGrid">
              {data.partners.map((p) => {
                const logo = (
                  <Image
                    src={photoURL(p.fileId)}
                    alt={p.title}
                    width={220}
                    height={94}
                    loading="lazy"
                    unoptimized
                  />
                );
                return secureLink(p.url) ? (
                  <a
                    className="prSponsor"
                    target="_blank"
                    rel="noreferrer"
                    href={secureLink(p.url)}
                    key={p.key}
                  >
                    {logo}
                  </a>
                ) : (
                  <div className="prSponsor" key={p.key}>
                    {logo}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
