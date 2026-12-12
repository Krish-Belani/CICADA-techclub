import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { field, Invalid, hash } from "../runtime.mjs";

const hostname = "cicada-iim-sambalpur.vercel.app";
const rows = (table) => "/tablesdb/cicada/tables/" + table + "/rows";
const sha = (value) => createHash("sha256").update(value).digest("hex");
const signingKey = () =>
  process.env.NEWSLETTER_SIGNING_KEY || process.env.TURNSTILE_SECRET_KEY;
const signature = (id, date) =>
  createHmac("sha256", signingKey())
    .update("unsubscribe/" + id + "/" + date)
    .digest("base64url");
const requireValue = (ok, message) => {
  if (!ok) throw new Invalid(message);
};
const invalid = "This unsubscribe link is invalid or expired.";
const unavailable = "Public forms are currently closed.";
const slow = "Please wait ten minutes before submitting again.";
const actions = new Map([
  ["publicContact", "contact"],
  ["publicSubscribe", "subscribe"],
  ["publicUnsubscribe", "unsubscribe"],
]);
function config() {
  const key = process.env.TURNSTILE_SITE_KEY?.trim();
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  // Do not enable public writes with Cloudflare's test credentials.
  if (
    !key ||
    !secret ||
    key.length < 15 ||
    secret.length < 20 ||
    /^[1-5]x0{10}/.test(key) ||
    /^[1-5]x0{10}/.test(secret)
  )
    return { siteKey: null };
  return { siteKey: key };
}
async function verify(token, action) {
  const error = "Verification failed. Please try again.";
  requireValue(
    typeof token === "string" && token.trim() && token.length <= 2048,
    error,
  );
  let result;
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: process.env.TURNSTILE_SECRET_KEY.trim(),
          response: token,
        }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) throw new Error();
    result = await response.json();
  } catch {
    throw new Invalid(error);
  }
  requireValue(
    result?.success === true &&
      result.hostname === hostname &&
      result.action === action,
    error,
  );
}
const matches = (fieldName, val) => ({
  method: "equal",
  attribute: fieldName,
  values: [val],
});
async function limits(call, filters, limit) {
  const q = new URLSearchParams();
  for (const rule of [
    matches("kind", "MediaLimit"),
    ...filters,
    { method: "limit", values: [limit] },
  ])
    q.append("queries[]", JSON.stringify(rule));
  return call(rows("activity") + "?" + q);
}
// Private fixed-window limits work across isolated function executions.
// No client-supplied IP header, plain email or Turnstile token is stored.
async function throttle(call, action, identity) {
  const now = Date.now(),
    bucket = String(Math.floor(now / 600000));
  const recent = await limits(call, [matches("ref", bucket)], 1);
  requireValue(recent.total < 60, slow);
  const slot = createHmac("sha256", signingKey())
    .update(JSON.stringify([bucket, action, identity]))
    .digest("hex")
    .slice(0, 32);
  try {
    await call(rows("activity"), "POST", {
      rowId: slot,
      permissions: [],
      data: { kind: "MediaLimit", owner: "system", ref: bucket, body: "{}" },
    });
  } catch (e) {
    if (e.message === "Already registered.") throw new Invalid(slow);
    throw e;
  }
  try {
    const stale = await limits(
      call,
      [
        {
          method: "lessThan",
          attribute: "$createdAt",
          values: [new Date(now - 3600000).toISOString()],
        },
      ],
      3,
    );
    await Promise.all(
      stale.rows
        .filter(
          (r) => r.kind === "MediaLimit" && Number(r.ref) < Number(bucket) - 1,
        )
        .map((r) =>
          call(rows("activity") + "/" + r.$id, "DELETE", null, false, true),
        ),
    );
  } catch {
    /* Cleanup can resume on the next verified request. */
  }
}
export function unsubscribeURL(row) {
  if (!signingKey() || !row.consentedAt || row.unsubscribedAt) return "";
  return (
    "https://" +
    hostname +
    "/divisions/pr#unsubscribe=" +
    row.$id +
    "." +
    signature(row.$id, row.consentedAt)
  );
}
async function unsubscribe(call, token) {
  const parts =
    typeof token === "string" &&
    token.match(/^([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/);
  requireValue(parts, invalid);
  const key = parts[1],
    path = rows("subscribers") + "/" + key;
  const row = await call(path, "GET", null, false, true);
  requireValue(
    row &&
      row.consentedAt &&
      (timingSafeEqual(
        Buffer.from(parts[2]),
        Buffer.from(signature(key, row.consentedAt)),
      ) ||
        (/^[a-f0-9]{64}$/.test(row.tokenHash) &&
          timingSafeEqual(
            Buffer.from(sha(parts[2])),
            Buffer.from(row.tokenHash),
          ))),
    invalid,
  );
  await throttle(call, "unsubscribe", key);
  if (!row.unsubscribedAt)
    await call(path, "PATCH", {
      data: { unsubscribedAt: new Date().toISOString() },
    });
  return { ok: true };
}
export function publicMedia(input, call) {
  if (input.action === "mediaConfig") return config();
  const action = actions.get(input.action);
  if (!action) return undefined;
  return submit(input, call, action);
}
async function submit(i, call, action) {
  requireValue(config().siteKey, unavailable);
  if (action === "unsubscribe") {
    await verify(i.challenge, action);
    return unsubscribe(call, i.link);
  }
  const email = field(i.email, 254).toLowerCase();
  requireValue(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
      !/[\u0000-\u001f\u007f]/.test(email),
    "Enter a valid email address.",
  );
  let message;
  if (action === "contact") {
    requireValue(
      ["Sponsor", "Media", "General"].includes(i.category),
      "Choose a contact category.",
    );
    message = {
      name: field(i.name, 100),
      email,
      category: i.category,
      message: field(i.message, 1600),
      status: "New",
    };
  } else requireValue(i.consent === true, "Consent is required to subscribe.");
  await verify(i.challenge, action);
  await throttle(call, action, email);
  if (message)
    await call(rows("contact_messages"), "POST", {
      data: message,
      permissions: [],
      rowId: "unique()",
    });
  else {
    const key = hash("newsletter", email),
      path = rows("subscribers") + "/" + key;
    const previous = await call(path, "GET", null, false, true);
    if (!previous || previous.unsubscribedAt) {
      const consentedAt = new Date().toISOString();
      const data = {
        email,
        consentedAt,
        tokenHash: sha(signature(key, consentedAt)),
        unsubscribedAt: "",
      };
      await call(path, "PUT", { data, permissions: [] });
    }
  }
  // Never reveal whether a supplied address was already subscribed.
  return { ok: true };
}
