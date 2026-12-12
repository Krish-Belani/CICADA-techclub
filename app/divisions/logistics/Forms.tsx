"use client";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { X, ShieldCheck, ArrowUpRight } from "lucide-react";
import { request, type Student, dateLabel } from "../../../lib/club";
import type { EventRecord } from "../../../lib/logistics";
import SignIn from "../../SignIn";
export type Member = {
  user?: Student | null;
  login: (user: Student) => void;
  refresh: () => void;
};
export const privacyText =
  "Organisers use your account ID, display name and any team name to manage places, attendance and project entries. Proposals, volunteer offers and feedback go to club staff. Public reports show totals and outcomes. Competition standings show your contest alias. Use the club contact form to ask about your data.";
const labels = {
  proposeEvent: "Propose an event",
  volunteer: "Volunteer",
  feedback: "Send feedback",
  register: "Register",
  cancelRegistration: "Cancel registration",
  submit: "Submit project",
};
type Intent = keyof typeof labels;
const confirmation = {
  proposeEvent:
    "Proposal sent for review. Your request is private until an organiser approves the event.",
  volunteer: "Your offer to help has been saved.",
  feedback: "Thank you. Your feedback has been saved.",
  register: "Registration confirmed.",
  cancelRegistration: "Registration cancelled.",
  submit: "Project submitted.",
};
export function FormDialog({
  action,
  member,
  events = [],
  event,
  close,
}: {
  action: Intent;
  member: Member;
  events?: EventRecord[];
  event?: EventRecord;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [saved, save] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    wait(true);
    fail("");
    try {
      await request({
        ...fields,
        action,
        ref: event?.key || fields.ref,
        preferredDate: fields.preferredDate
          ? new Date(fields.preferredDate + "+05:30").toISOString()
          : undefined,
      });
      save(true);
    } catch (err) {
      fail(
        err instanceof Error ? err.message : "Unable to save. Please retry.",
      );
    } finally {
      wait(false);
    }
  }
  const finish = () => {
    close();
    if (saved) member.refresh();
  };
  return (
    <dialog
      className="panel"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) finish();
      }}
      aria-label={labels[action]}
    >
      <button
        className="close"
        aria-label="Close"
        onClick={finish}
        disabled={busy}
      >
        <X />
      </button>
      <div className="kicker">
        <span />
        CICADA
      </div>
      {saved ? (
        <>
          <h2>{labels[action]}</h2>
          <p role="status">{confirmation[action]}</p>
          <button className="btn primary" onClick={finish}>
            Done
          </button>
        </>
      ) : member.user === undefined ? (
        <p>Checking membership…</p>
      ) : !member.user ? (
        <>
          <p>Sign in to continue with this form.</p>
          <SignIn done={member.login} />
        </>
      ) : (
        <>
          <h2>{labels[action]}</h2>
          {event && <p>{event.title}</p>}
          <form onSubmit={submit}>
            {action === "proposeEvent" && (
              <>
                <label>
                  Event title
                  <input required name="title" maxLength={90} />
                </label>
                <label>
                  What would you like to organise?
                  <textarea
                    required
                    name="description"
                    maxLength={1200}
                    placeholder="Include the audience, venue or equipment you need and how the session will run."
                  />
                </label>
                <label>
                  Preferred start · IST (optional)
                  <input name="preferredDate" type="datetime-local" />
                </label>
              </>
            )}
            {action === "volunteer" && (
              <>
                {!event && (
                  <label>
                    Where would you like to help?
                    <select name="ref" defaultValue="club">
                      <option value="club">Any upcoming event</option>
                      {events.map((e) => (
                        <option value={e.key} key={e.key}>
                          {e.title} · {dateLabel(e.start || e.date)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  How can you help?
                  <textarea
                    required
                    name="text"
                    maxLength={500}
                    placeholder="Tell us your availability and which tasks interest you."
                  />
                </label>
              </>
            )}
            {action === "feedback" && (
              <>
                <label>
                  How was the event?
                  <select name="rating" required defaultValue="">
                    <option value="" disabled>
                      Choose a rating
                    </option>
                    {["Poor", "Fair", "Good", "Very good", "Excellent"].map(
                      (v, i) => (
                        <option key={v} value={i + 1}>
                          {i + 1} · {v}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  What worked well or could improve? (optional)
                  <textarea name="comment" maxLength={1000} />
                </label>
              </>
            )}
            {action === "register" && (
              <>
                {event?.kind === "Hackathon" && (
                  <label>
                    Team name · use the same name as your teammates
                    <input name="team" required maxLength={60} />
                  </label>
                )}
                <p>
                  Confirm your place for {dateLabel(event?.date)}.
                  {event?.fee && " Fee · " + event.fee}
                </p>
              </>
            )}
            {action === "cancelRegistration" && (
              <p>
                This releases your place. You can register again only while
                registration is open and places are available.
              </p>
            )}
            {action === "submit" && (
              <label>
                Project link
                <input
                  type="url"
                  name="url"
                  placeholder="https://"
                  required
                  maxLength={400}
                />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="btn primary" disabled={busy}>
              {busy
                ? "Saving…"
                : action === "proposeEvent"
                  ? "Send proposal"
                  : action === "volunteer"
                    ? "Sign up to help"
                    : action === "register"
                      ? "Confirm registration"
                      : action === "cancelRegistration"
                        ? "Release my place"
                        : labels[action]}
              <ArrowUpRight size={17} />
            </button>
          </form>
        </>
      )}
      <details className="formPrivacy">
        <summary>
          <ShieldCheck size={16} />
          Registration &amp; data privacy
        </summary>
        <p>{privacyText}</p>
      </details>
    </dialog>
  );
}
export function Trigger({
  action,
  member,
  event,
  events,
  children,
  style = "btn primary",
}: {
  action: Intent;
  member: Member;
  event?: EventRecord;
  events?: EventRecord[];
  children?: React.ReactNode;
  style?: string;
}) {
  const [open, set] = useState(false);
  return (
    <>
      <button className={style} onClick={() => set(true)}>
        {children || labels[action]}
      </button>
      {open && (
        <FormDialog
          action={action}
          member={member}
          events={events}
          event={event}
          close={() => set(false)}
        />
      )}
    </>
  );
}
