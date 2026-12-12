"use client";
import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { request } from "../../../lib/club";
type Operation = "contact" | "subscribe" | "unsubscribe";
type Widget = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Widget;
  }
}
const operations = {
  contact: "publicContact",
  subscribe: "publicSubscribe",
  unsubscribe: "publicUnsubscribe",
};
const titles = {
  contact: "Send enquiry",
  subscribe: "Subscribe",
  unsubscribe: "Unsubscribe",
};
const success = {
  contact: "Your enquiry is in the club’s private inbox.",
  subscribe: "Thank you. Your subscription request has been received.",
  unsubscribe: "You’ve been unsubscribed.",
};
function Form({
  action,
  siteKey,
  link,
  loaded,
}: {
  action: Operation;
  siteKey: string;
  link?: string;
  loaded: boolean;
}) {
  const target = useRef<HTMLDivElement>(null),
    widget = useRef<string>("");
  const [challenge, set] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [done, saved] = useState(false);
  useEffect(() => {
    const turnstile = window.turnstile;
    if (!siteKey || !loaded || !turnstile || !target.current || done) return;
    const id = turnstile.render(target.current, {
      sitekey: siteKey,
      action,
      theme: "dark",
      size: target.current.clientWidth < 300 ? "compact" : "flexible",
      callback: (token: string) => {
        set(token);
        warn("");
      },
      "expired-callback": () => set(""),
      "error-callback": () => {
        warn("Verification could not load. Refresh to try again.");
        set("");
      },
    });
    widget.current = id;
    return () => turnstile.remove(id);
  }, [siteKey, action, loaded, done]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge || busy || !siteKey) return;
    const fields = new FormData(e.currentTarget);
    wait(true);
    warn("");
    try {
      await request({
        ...Object.fromEntries(fields),
        action: operations[action],
        challenge,
        consent: fields.has("consent"),
        link,
      });
      saved(true);
    } catch (err) {
      set("");
      window.turnstile?.reset(widget.current);
      warn(
        err instanceof Error
          ? err.message
          : "Could not submit. Please try again.",
      );
    } finally {
      wait(false);
    }
  }
  if (done) return <p role="status">{success[action]}</p>;
  return (
    <form onSubmit={send} aria-label={titles[action]}>
      {action === "contact" && (
        <>
          <label>
            Enquiry type
            <select name="category" required defaultValue="General">
              <option>Sponsor</option>
              <option>Media</option>
              <option>General</option>
            </select>
          </label>
          <label>
            Your name
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
        </>
      )}
      {action !== "unsubscribe" && (
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </label>
      )}
      {action === "contact" && (
        <>
          <label>
            Message
            <textarea name="message" maxLength={1600} required />
          </label>
          <p className="prFine">
            The club team uses these details to review and respond to your
            enquiry.
          </p>
        </>
      )}
      {action === "subscribe" && (
        <label className="prConsent">
          <input name="consent" type="checkbox" required />I agree to receive
          CICADA news by email. I can unsubscribe through the link in each
          issue.
        </label>
      )}
      {action === "unsubscribe" && (
        <p>Confirm that you want to stop receiving the CICADA newsletter.</p>
      )}
      <div ref={target} className="prChallenge" />
      {error && <p role="alert">{error}</p>}
      <button className="btn primary" disabled={!challenge || busy}>
        {busy ? "Submitting…" : titles[action]} <ArrowUpRight size={16} />
      </button>
    </form>
  );
}
export function PublicForms() {
  const [key, setKey] = useState<string | null>(null),
    [loaded, ready] = useState(false),
    [blocked, fail] = useState(false),
    [link, read] = useState("");
  useEffect(() => {
    let active = true;
    function inspect() {
      const token = location.hash.match(
        /^#unsubscribe=([a-f0-9]{32}\.[A-Za-z0-9_-]{43})$/,
      )?.[1];
      if (token) {
        read(token);
        history.replaceState(null, "", location.pathname + "#newsletter");
        document.getElementById("newsletter")?.scrollIntoView();
      }
    }
    inspect();
    window.addEventListener("hashchange", inspect);
    request({ action: "mediaConfig" })
      .then((r) => {
        if (active) setKey(r.siteKey || "");
      })
      .catch(() => {
        if (active) setKey("");
      });
    return () => {
      active = false;
      window.removeEventListener("hashchange", inspect);
    };
  }, []);
  return (
    <section className="prSection" id="contact">
      {key && (
        <Script
          id="pr-turnstile"
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          onReady={() => ready(true)}
          onError={() => fail(true)}
        />
      )}
      <div className="prPair">
        <div>
          <small>
            <MessageSquare size={15} />
            Contact
          </small>
          <h2>
            Get in touch<em>.</em>
          </h2>
          {key ? (
            <Form action="contact" siteKey={key} loaded={loaded} />
          ) : (
            <p>
              {key === null
                ? "Checking availability…"
                : "Sponsor, media and general enquiries are currently closed."}
            </p>
          )}
        </div>
        <div id="newsletter">
          <small>
            <Mail size={15} />
            Newsletter
          </small>
          <h2>
            {link ? "Unsubscribe" : "Club updates"}
            <em>.</em>
          </h2>
          {key ? (
            <Form
              action={link ? "unsubscribe" : "subscribe"}
              key={link || "subscribe"}
              siteKey={key}
              link={link || undefined}
              loaded={loaded}
            />
          ) : (
            <p>
              {key === null
                ? "Checking availability…"
                : link
                  ? "Subscription changes are currently unavailable. Please try this link again later."
                  : "Newsletter sign-up is currently closed."}
            </p>
          )}
        </div>
      </div>
      {blocked && (
        <p role="alert">
          Verification is unavailable. Reload the page to try again.
        </p>
      )}
      {key && (
        <p className="prFine">
          <ShieldCheck size={15} />
          These public forms use Cloudflare Turnstile for spam prevention.
        </p>
      )}
    </section>
  );
}
