import { createHash } from "node:crypto";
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
export function handler(callback) {
  return async ({ req, res, error }) => {
    try {
      const jwt = req.headers["x-appwrite-user-jwt"];
      if (!jwt) return res.json({ error: "Sign in to continue." }, 401);
      const call = async (path, method = "GET", payload, asUser = false) => {
        const response = await fetch(
          process.env.APPWRITE_FUNCTION_API_ENDPOINT + path,
          {
            method,
            headers: {
              "X-Appwrite-Project": process.env.APPWRITE_FUNCTION_PROJECT_ID,
              "Content-Type": "application/json",
              ...(asUser
                ? { "X-Appwrite-JWT": jwt }
                : { "X-Appwrite-Key": req.headers["x-appwrite-key"] }),
            },
            body: payload ? JSON.stringify(payload) : undefined,
          },
        );
        if (!response.ok) {
          const fault = await response.json().catch(() => ({}));
          error(path.split("?")[0] + " " + response.status + " " + fault.type);
          if (response.status === 409) throw new Invalid("Already registered.");
          throw new Invalid(
            "Could not complete this request. Please try again.",
          );
        }
        return response.status === 204 ? {} : response.json();
      };
      const user = await call("/account", "GET", null, true);
      const uid = id(user.$id),
        name = user.name || "Student";
      const admin = async () =>
        (
          await call("/account/memberships", "GET", null, true)
        ).memberships.some(
          (m) => m.teamId === "cicada-admins" && m.confirm && m.userId === uid,
        );
      const path = (table) => "/tablesdb/cicada/tables/" + table + "/rows";
      const get = (table, key) => call(path(table) + "/" + id(key));
      const remove = (table, key) =>
        call(path(table) + "/" + id(key), "DELETE");
      const list = async (table) =>
        (
          await call(
            path(table) +
              "?queries[]=" +
              encodeURIComponent(
                JSON.stringify({ method: "limit", values: [100] }),
              ) +
              "&queries[]=" +
              encodeURIComponent(
                JSON.stringify({
                  method: "orderDesc",
                  attribute: "$createdAt",
                }),
              ),
          )
        ).rows;
      const save = (table, kind, ref, body, key, upsert = false) => {
        const data = { kind, owner: uid, ref, body: JSON.stringify(body) };
        const permissions = [
          'read("user:' + uid + '")',
          'read("team:cicada-admins")',
        ];
        return upsert
          ? call(path(table) + "/" + id(key), "PUT", { data, permissions })
          : call(path(table), "POST", {
              data,
              permissions,
              rowId: key || "unique()",
            });
      };
      const result = await callback({
        input: req.bodyJson,
        uid,
        name,
        admin,
        save,
        get,
        list,
        remove,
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
