import { createHash } from "node:crypto";
import {
  memberTeam,
  instituteEmail,
  eligible,
  isMember,
  domainMessage,
  validIdentity,
} from "./identity.mjs";
export const hash = (...parts) =>
  createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 32);
export class Invalid extends Error {}
export function field(value, max = 100) {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Invalid("Check your input and try again.");
  return value.trim();
}
export function id(value) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,35}$/.test(field(value)))
    throw new Invalid("Invalid item.");
  return value.trim();
}
export function handler(callback, canEnroll = false, publicRoute) {
  return async ({ req, res, error }) => {
    try {
      const jwt = req.headers["x-appwrite-user-jwt"];

      const call = async (
        path,
        method = "GET",
        payload,
        asUser = false,
        optional = false,
        bytes = false,
      ) => {
        const form = payload instanceof FormData;
        const response = await fetch(
          process.env.APPWRITE_FUNCTION_API_ENDPOINT + path,
          {
            method,
            headers: {
              "X-Appwrite-Project": process.env.APPWRITE_FUNCTION_PROJECT_ID,
              ...(!form ? { "Content-Type": "application/json" } : {}),
              ...(asUser
                ? { "X-Appwrite-JWT": jwt }
                : { "X-Appwrite-Key": req.headers["x-appwrite-key"] }),
            },
            body: form
              ? payload
              : payload
                ? JSON.stringify(payload)
                : undefined,
          },
        );
        if (optional && response.status === 404) return null;
        if (!response.ok) {
          const fault = await response.json().catch(() => ({}));
          error(method + " " + response.status + " " + fault.type);
          if (response.status === 409) throw new Invalid("Already registered.");
          throw new Invalid(
            "Could not complete this request. Please try again.",
          );
        }
        if (bytes) return Buffer.from(await response.arrayBuffer());
        return response.status === 204 ? {} : response.json();
      };
      const guestResponse = publicRoute?.(req.bodyJson || {}, call);
      if (guestResponse !== undefined) return res.json(await guestResponse);
      if (!jwt) return res.json({ error: "Sign in to continue." }, 401);
      const own = (path) => call(path, "GET", null, true);
      const user = await own("/account");
      const uid = id(user.$id);
      if (!instituteEmail(user.email))
        return res.json({ error: domainMessage }, 403);
      if (!eligible(user))
        return res.json(
          { error: "Verify your institute email before continuing." },
          403,
        );
      const session = await own("/account/sessions/current");
      const identities =
        session.provider === "google"
          ? (await own("/account/identities")).identities
          : [];
      if (!validIdentity(user, session, identities))
        return res.json({ error: domainMessage }, 403);
      const memberships = async () =>
        (await own("/account/memberships")).memberships;
      let teams = await memberships();
      const joined = () => isMember(teams, memberTeam, uid);
      // Existing unlabelled memberships in the dedicated administrator team
      // are the original club Admin grant. Explicit lesser roles never qualify.
      const admin = () =>
        isMember(
          teams.filter(
            (m) =>
              !m.roles?.length ||
              m.roles.some((role) =>
                ["admin", "owner"].includes(role.toLowerCase()),
              ),
          ),
          "cicada-admins",
          uid,
        );
      const leads = () =>
        ["logistics", "pr", "ai"].filter((area) =>
          teams.some(
            (m) =>
              isMember([m], memberTeam, uid) &&
              m.roles?.includes(area + "-lead"),
          ),
        );
      const input = req.bodyJson || {};
      if (canEnroll && input.action === "access") {
        if (!joined()) {
          try {
            await call("/teams/" + memberTeam + "/memberships", "POST", {
              userId: uid,
              roles: ["member"],
            });
          } catch (e) {
            if (e.message !== "Already registered.") throw e;
          }
          teams = await memberships();
        }
        if (joined())
          return res.json({
            verified: true,
            admin: admin(),
            ...(leads().length ? { leads: leads() } : {}),
          });
      }
      if (!joined())
        return res.json(
          { error: "Verified membership required. Sign in again." },
          403,
        );
      // Never reuse a provider-supplied real name for community or arena entries.
      const name =
        session.provider === "google"
          ? "Student-" + hash(uid).slice(0, 7)
          : user.name || "Student";
      const path = (table) => "/tablesdb/cicada/tables/" + table + "/rows";
      const get = (table, key, optional = false) =>
        call(path(table) + "/" + id(key), "GET", null, false, optional);
      const remove = (table, key, optional = false) =>
        call(path(table) + "/" + id(key), "DELETE", null, false, optional);
      const list = async (table, owner, cursor) => {
        const query = [
          { method: "limit", values: [100] },
          { method: "orderDesc", attribute: "$createdAt" },
        ];
        if (owner)
          query.push({ method: "equal", attribute: "owner", values: [owner] });
        if (cursor) query.push({ method: "cursorAfter", values: [id(cursor)] });
        const result = await call(
          path(table) +
            "?" +
            query
              .map((q) => "queries[]=" + encodeURIComponent(JSON.stringify(q)))
              .join("&"),
        );
        return result.rows;
      };
      const save = (table, kind, ref, body, key, upsert = false) => {
        const data = {
          kind,
          owner: ["Pulse", "EventLock"].includes(kind) ? "system" : uid,
          ref,
          body: JSON.stringify(body),
        };
        // Sensitive records are readable only through this gate, including after an email change.
        const permissions = [];
        if (kind === "Pulse") permissions.push('read("team:verified-members")');
        return upsert
          ? call(path(table) + "/" + id(key), "PUT", { data, permissions })
          : call(path(table), "POST", {
              data,
              permissions,
              rowId: key || "unique()",
            });
      };
      const result = await callback({
        input,
        uid,
        name,
        admin,
        leads: leads(),
        save,
        get,
        list,
        remove,
        call,
      });
      return res.json(result || { ok: true });
    } catch (e) {
      if (!(e instanceof Invalid)) error(e.name);
      return res.json(
        {
          error:
            e instanceof Invalid
              ? e.message
              : "Check your request and try again.",
        },
        400,
      );
    }
  };
}
