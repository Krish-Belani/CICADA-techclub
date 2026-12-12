"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { request, dateLabel, photoURL } from "../lib/club";
type Pass = {
  registered: boolean;
  present: boolean;
  token: string;
  certificate?: { serial: string; title: string; name: string; date: string };
};
export function Ticket({ eventId }: { eventId: string }) {
  const [pass, set] = useState<Pass>(),
    [failed, fail] = useState(false),
    [show, toggle] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    function refresh() {
      if (!document.hidden)
        request({ action: "campus", op: "pass", ref: eventId })
          .then((r) => {
            if (active) {
              set(r);
              fail(false);
            }
          })
          .catch(() => {
            if (active) fail(true);
          });
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [eventId]);
  const token = pass?.token;
  useEffect(() => {
    if (show && token)
      void import("qrcode")
        .then((q) => {
          if (canvas.current)
            return q.toCanvas(canvas.current, token, { width: 216, margin: 4 });
        })
        .catch(() => fail(true));
  }, [show, token]);
  if (!pass?.registered)
    return failed ? <p>Ticket service unavailable. Retrying…</p> : null;
  const c = pass.certificate;
  return (
    <div className="ticketBox">
      {pass.present && <strong>Checked in ✓</strong>}
      {c ? (
        <>
          <button className="btn" onClick={() => window.print()}>
            Print or save certificate
          </button>
          {createPortal(
            <section className="clubCertificate">
              <Image src="/mark.svg" width={88} height={88} alt="" />
              <p>CICADA · IIM Sambalpur</p>
              <h1>Certificate of participation</h1>
              <p>Presented to</p>
              <h2>{c.name}</h2>
              <p>for participating in</p>
              <h2>{c.title}</h2>
              <p>{dateLabel(c.date)}</p>
              <small>Attendance record · {c.serial}</small>
            </section>,
            document.body,
          )}
        </>
      ) : (
        <>
          <button
            className="link"
            aria-expanded={show}
            onClick={() => toggle(!show)}
          >
            {show ? "Hide" : "Show"} my QR ticket
          </button>
          {show && (
            <>
              <canvas aria-label="My check-in QR code" ref={canvas} />
              <small>Show only to check-in staff</small>
              <code>{pass.token}</code>
            </>
          )}
        </>
      )}
    </div>
  );
}
export function Scanner({
  eventId,
  onDone,
}: {
  eventId: string;
  onDone: () => void;
}) {
  const [run, start] = useState(false),
    [message, say] = useState(""),
    video = useRef<HTMLVideoElement>(null),
    busy = useRef(false);
  const latest = useRef(onDone);
  useEffect(() => {
    latest.current = onDone;
  }, [onDone]);
  async function check(token: string) {
    if (busy.current) return;
    busy.current = true;
    start(false);
    say("Verifying ticket…");
    try {
      await request({ action: "campus", op: "scan", ref: eventId, token });
      say("Attendance confirmed ✓");
      latest.current();
    } catch (e) {
      say(e instanceof Error ? e.message : "Ticket unavailable.");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (!run) return;
    let active = true,
      stream: MediaStream | undefined,
      timer: number;
    async function read() {
      const { default: decode } = await import("jsqr");
      if (!active) return;
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      const camera = video.current;
      if (!active || !camera) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      camera.srcObject = stream;
      await camera.play();
      const canvas = document.createElement("canvas"),
        ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      canvas.width = 540;
      canvas.height = Math.round(
        (540 * camera.videoHeight) / camera.videoWidth,
      );
      const scan = () => {
        if (!active) return;
        const { width: w, height: h } = canvas;
        ctx.drawImage(camera, 0, 0, w, h);
        const qr = decode(ctx.getImageData(0, 0, w, h).data, w, h);
        if (qr) void check(qr.data);
        else timer = window.setTimeout(scan, 280);
      };
      scan();
    }
    read().catch(() => {
      if (active) {
        say("Camera unavailable. Paste the ticket code below.");
        start(false);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // check uses only the active event and a current callback ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, eventId]);
  return (
    <div className="ticketBox">
      <button
        className="btn"
        onClick={() => {
          say("");
          start(!run);
        }}
      >
        {run ? "Stop camera" : "Scan QR ticket"}
      </button>
      {run && <video playsInline muted ref={video} width={340} />}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void check(String(new FormData(e.currentTarget).get("token")));
          e.currentTarget.reset();
        }}
      >
        <input
          required
          name="token"
          maxLength={100}
          aria-label="Ticket code"
          placeholder="CICADA.…"
        />
        <button className="link">Check in with code</button>
      </form>
      <p role="status">{message}</p>
    </div>
  );
}
export function PhotoWall({
  photos,
}: {
  photos: { fileId?: string; caption?: string; title: string; key: string }[];
}) {
  const [index, set] = useState(0),
    dialog = useRef<HTMLDialogElement>(null);
  if (!photos.length) return null;
  const p = photos[index % photos.length];
  function step(n: number) {
    set((index + n + photos.length) % photos.length);
  }
  return (
    <div className="clubWall">
      {photos.map((p, i) => (
        <button
          key={p.key}
          onClick={() => {
            set(i);
            dialog.current?.showModal();
          }}
        >
          <Image
            className="pastPhoto"
            width={840}
            height={480}
            unoptimized
            src={photoURL(p.fileId!)}
            alt={p.caption || p.title}
          />
        </button>
      ))}
      <dialog
        ref={dialog}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <Image
          alt={p.caption || p.title}
          unoptimized
          src={photoURL(p.fileId!)}
          width={1200}
          height={800}
        />
        <p>{p.caption || p.title}</p>
        <div className="actions">
          <button className="btn" onClick={() => step(-1)}>
            Previous
          </button>
          <button className="btn" onClick={() => step(1)}>
            Next
          </button>
          <button className="link" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}
export function Countdown({ start, end }: { start: string; end: string }) {
  const [now, set] = useState(0);
  useEffect(() => {
    const tick = () => set(Date.now());
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);
  const live = now >= Date.parse(start),
    s = Math.ceil((Date.parse(live ? end : start) - now) / 1000);
  if (!now || !(s > 0)) return null;
  return (
    <p className="ticketClock">
      {live ? "Live · Ends" : "Starts"} in {Math.floor(s / 86400)}d{" "}
      {Math.floor(s / 3600) % 24}h {Math.floor(s / 60) % 60}m {s % 60}s
    </p>
  );
}
