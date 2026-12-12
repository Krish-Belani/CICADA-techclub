import { id, hash, Invalid } from "../runtime.mjs";
import { limits, levels } from "./schema.mjs";
const files = "/storage/buckets/assets/files";
const directory = "/tablesdb/cicada/tables/directory/rows/";
const audiences = ["public", "members", "private"];
const keyFor = (uid) => hash("directory", uid);
export function normalize(row) {
  const old = row ? JSON.parse(row.body) : {};
  return {
    values: old.values || { bio: old.text || "" },
    visibility: old.visibility || {},
    photo: old.photo || "",
  };
}
export function validate(input) {
  const values = {},
    visibility = {};
  for (const key of Object.keys(levels)) {
    const level = input.visibility?.[key] ?? "private";
    if (!audiences.includes(level))
      throw new Invalid("Choose a valid privacy level.");
    visibility[key] = level;
    if (key === "photo") continue;
    const value = input.values?.[key] ?? "";
    if (typeof value !== "string" || value.length > limits[key])
      throw new Invalid("Check the length of " + levels[key] + ".");
    values[key] = value.trim();
    if (values[key] && ["github", "linkedin", "portfolio"].includes(key)) {
      let url;
      try {
        url = new URL(values[key]);
      } catch {
        throw new Invalid("Enter a full HTTPS link for " + levels[key] + ".");
      }
      const host =
        key === "github"
          ? "github.com"
          : key === "linkedin"
            ? "linkedin.com"
            : "";
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        (host && url.hostname !== host && !url.hostname.endsWith("." + host))
      )
        throw new Invalid("Check the link for " + levels[key] + ".");
    }
  }
  return { values, visibility };
}
export function projection(profile, member = false) {
  const result = {};
  for (const key of Object.keys(levels)) {
    const level = profile.visibility[key];
    if (!(level === "public" || (member && level === "members"))) continue;
    const value = key === "photo" ? profile.photo : profile.values[key];
    if (value) result[key] = value;
  }
  return result;
}
export async function preparePhoto(source) {
  if (
    typeof source !== "string" ||
    source.length > 1398104 ||
    !/^[a-z0-9+/]+=*$/i.test(source)
  )
    throw new Invalid("Choose a WebP up to 1 MB.");
  const data = Buffer.from(source, "base64");
  if (data.length > 1048576) throw new Invalid("Photo exceeds 1 MB.");
  try {
    const sharp = (await import("sharp")).default;
    const image = sharp(data, { limitInputPixels: 512 * 512, failOn: "error" });
    const meta = await image.metadata();
    if (
      meta.format !== "webp" ||
      meta.width !== 512 ||
      meta.height !== 512 ||
      (meta.pages || 1) !== 1
    )
      throw Error();
    return await image.webp({ quality: 86 }).toBuffer();
  } catch {
    throw new Invalid("Use a single square 512 px WebP photo.");
  }
}
export async function profiles({ input, uid, save, get, list, remove, call }) {
  if (input.action === "directory") {
    const batch = await list("profiles", null, input.cursor);
    return {
      profiles: batch
        .map((r) => ({ key: r.owner, values: projection(normalize(r), true) }))
        .filter((r) => Object.keys(r.values).length),
      cursor: batch.length === 100 ? batch.at(-1).$id : null,
    };
  }
  if (input.action === "photo") {
    // A member may read only a photo explicitly shared with their audience.
    const key = id(input.key);
    const photo = id(input.photo);
    const row = await get("profiles", key, true);
    if (!row || projection(normalize(row), true).photo !== photo)
      throw new Invalid("Photo unavailable.");
    return {
      data: (
        await call(
          files + "/" + photo + "/download",
          "GET",
          null,
          false,
          false,
          true,
        )
      ).toString("base64"),
    };
  }
  const current = normalize(await get("profiles", uid, true));
  if (input.action === "myProfile") {
    const data = current.photo
      ? (
          await call(
            files + "/" + id(current.photo) + "/download",
            "GET",
            null,
            false,
            false,
            true,
          )
        ).toString("base64")
      : "";
    return { ...current, photo: data };
  }
  const next = { ...validate(input), photo: current.photo };
  const output = keyFor(uid);
  const upload = input.photo ? await preparePhoto(input.photo) : null;
  const publicPhoto = next.visibility.photo === "public";
  const rotate =
    !!current.photo && (current.visibility.photo === "public") !== publicPhoto;
  // Clear the old public projection first. A partially completed save fails closed.
  await remove("directory", output, true);
  if (current.photo && (rotate || input.clearPhoto || upload)) {
    const retained =
      !upload && !input.clearPhoto
        ? await call(
            files + "/" + id(current.photo) + "/download",
            "GET",
            null,
            false,
            false,
            true,
          )
        : null;
    await call(files + "/" + id(current.photo), "PUT", { permissions: [] });
    next.photo = "";
    if (retained && !upload)
      next.photo = await storePhoto(call, retained, publicPhoto);
  }
  if (upload) next.photo = await storePhoto(call, upload, publicPhoto);
  try {
    await save("profiles", "Profile", uid, next, uid, true);
  } catch (e) {
    if (next.photo && next.photo !== current.photo)
      await call(files + "/" + id(next.photo), "DELETE", null, false, true);
    throw e;
  }
  if (current.photo && current.photo !== next.photo)
    await call(files + "/" + id(current.photo), "DELETE", null, false, true);
  const visible = projection(next);
  if (Object.keys(visible).length)
    await call(directory + output, "PUT", {
      data: { body: JSON.stringify(visible) },
      permissions: [],
    });
  return { ok: true };
}
async function storePhoto(call, data, visible) {
  const form = new FormData();
  form.append("fileId", "unique()");
  form.append(
    "file",
    new Blob([data], { type: "image/webp" }),
    "portrait.webp",
  );
  if (visible) form.append("permissions[]", 'read("any")');
  return (await call(files, "POST", form)).$id;
}
