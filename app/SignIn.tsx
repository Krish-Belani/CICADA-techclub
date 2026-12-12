"use client";
import { useEffect, useState, type FormEvent } from "react";
import { OAuthProvider } from "appwrite";
import { ArrowRight, MailCheck } from "lucide-react";
import { account, type Student } from "../lib/club";
import { admit } from "../lib/auth";
import { domainMessage, instituteEmail } from "../functions/identity.mjs";

export default function SignIn({ done }: { done: (student: Student) => void }) {
  const [signup, setSignup] = useState(false),
    [busy, setBusy] = useState(false),
    [error, show] = useState(""),
    [pending, setPending] = useState<{
      email: string;
      $id: string;
      emailVerification: boolean;
    }>(),
    [sent, setSent] = useState(false);
  useEffect(() => {
    let active = true;
    const alert = sessionStorage.getItem("auth-message");
    if (alert) {
      queueMicrotask(() => show(alert));
      sessionStorage.removeItem("auth-message");
    }
    account
      .get()
      .then((u) => {
        if (!active) return;
        if (!instituteEmail(u.email)) {
          void account.deleteSession({ sessionId: "current" }).catch(() => {});
          show(domainMessage);
        } else setPending(u);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    show("");
    try {
      await task();
    } catch (e) {
      show(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    await account.createEmailVerificationOTP({});
    setSent(true);
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    void run(async () => {
      if (pending) {
        if (!pending.emailVerification) {
          if (!sent) {
            await send();
            return;
          }
          await account.updateEmailVerificationOTP({
            userId: pending.$id,
            secret: data.code,
          });
          setPending({ ...pending, emailVerification: true });
        }
        done(await admit());
        return;
      }
      const address = data.email.trim().toLowerCase();
      if (!instituteEmail(address)) throw Error(domainMessage);
      const response = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          signup
            ? { ...data, action: "signup" }
            : { action: "login", email: address },
        ),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      await account.createEmailPasswordSession({
        email: result.email,
        password: data.password,
      });
      const user = await account.get();
      if (!instituteEmail(user.email)) {
        await account.deleteSession({ sessionId: "current" });
        throw Error(domainMessage);
      }
      setPending(user);
      if (!user.emailVerification) {
        await send();
        return;
      }
      done(await admit());
    });
  }
  return (
    <>
      <h2>
        {pending
          ? pending.emailVerification
            ? "Confirm membership"
            : "Verify your email"
          : signup
            ? "Create account"
            : "Student login"}
      </h2>
      <form onSubmit={submit}>
        {pending ? (
          <>
            <MailCheck className="accent" size={34} />
            <p>
              {pending.emailVerification
                ? "Continue as "
                : sent
                  ? "Enter the six-digit code sent to "
                  : "Send a verification code to "}
              <b>{pending.email}</b>.{" "}
              {sent && !pending.emailVerification
                ? "It expires after 15 minutes."
                : ""}
            </p>
            {sent && !pending.emailVerification && (
              <label>
                Verification code
                <input
                  name="code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                />
              </label>
            )}
          </>
        ) : (
          <>
            <p>
              Use your verified IIM Sambalpur email to access the student
              portal.
            </p>
            {signup && (
              <label>
                Club alias
                <input
                  name="name"
                  maxLength={60}
                  autoComplete="nickname"
                  placeholder="Choose a display name"
                  required
                />
                <span>Used in public rankings. Chat has its own username.</span>
              </label>
            )}
            <label>
              Institute email
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@iimsambalpur.ac.in"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={8}
                maxLength={256}
                autoComplete={signup ? "new-password" : "current-password"}
                required
              />
            </label>
          </>
        )}
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
        <button className="btn primary" disabled={busy}>
          {busy
            ? "Please wait…"
            : pending
              ? pending.emailVerification
                ? "Continue"
                : sent
                  ? "Verify and continue"
                  : "Send code"
              : signup
                ? "Create account"
                : "Sign in"}
          <ArrowRight size={17} />
        </button>
        {pending ? (
          <div className="actions">
            {sent && !pending.emailVerification && (
              <button
                className="link"
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await send();
                    show("A new code has been sent.");
                  })
                }
              >
                Resend code
              </button>
            )}
            <button
              type="button"
              className="link"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await account.deleteSession({ sessionId: "current" });
                  setPending(undefined);
                  setSent(false);
                  setSignup(false);
                })
              }
            >
              Use another account
            </button>
          </div>
        ) : (
          <>
            {process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true" && (
              <button
                className="btn"
                disabled={busy}
                type="button"
                onClick={() =>
                  account.createOAuth2Session({
                    provider: OAuthProvider.Google,
                    success: location.origin + "/?auth=google",
                    failure: location.origin + "/?auth=failed",
                  })
                }
              >
                Continue with Google
              </button>
            )}
            <button
              disabled={busy}
              type="button"
              className="link"
              onClick={() => {
                setSignup(!signup);
                show("");
              }}
            >
              {signup
                ? "Already registered? Sign in"
                : "New to CICADA? Create an account"}
            </button>
          </>
        )}
      </form>
    </>
  );
}
