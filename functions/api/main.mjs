import { handler, field, id, hash, Invalid } from "../runtime.mjs";
import { chat, chatActions } from "./chat.mjs";
import { normalize } from "./profiles.mjs";
import { levels } from "./schema.mjs";
import { profiles } from "./profiles.mjs";
export default handler(async (ctx) => {
  const { input, uid, name, admin, save, get, list, remove } = ctx;
  if (chatActions.has(input.action)) return chat(ctx);
  if (input.action === "profileProgress") {
    const profile = normalize(await get("profiles", uid, true));
    const fields = Object.keys(levels);
    return {
      total: fields.length,
      completed: fields.filter((k) =>
        k === "photo" ? profile.photo : profile.values[k]?.trim(),
      ).length,
    };
  }
  const { action, kind } = input;
  const message = () => field(input.text, 1200);
  switch (action) {
    case "profile":
    case "myProfile":
    case "directory":
    case "photo":
      return profiles(ctx);
    case "activity":
      return { rows: await list("activity", uid, input.cursor) };
    case "suggest":
      await save("activity", "Suggestion", "club", {
        title: "Club suggestion",
        text: message(),
        name,
      });
      break;
    case "register":
    case "submit": {
      const ref = id(input.ref),
        item = await get("content", ref),
        { title, date } = JSON.parse(item.body);
      if (
        !["Event", "Hackathon"].includes(item.kind) ||
        Date.parse(date) < Date.now()
      )
        throw new Invalid("Registration is closed.");
      const key = hash(uid, ref);
      if (action === "register") {
        const team = item.kind === "Hackathon" ? field(input.team, 60) : "";
        await save("activity", "Registration", ref, { title, name, team }, key);
      } else {
        const registration = await get("activity", key);
        if (
          item.kind !== "Hackathon" ||
          registration.owner !== uid ||
          !/^https:\/\//.test(input.url)
        )
          throw new Invalid("Register first and enter an HTTPS link.");
        await save(
          "activity",
          "Project",
          ref,
          {
            name,
            title,
            team: JSON.parse(registration.body).team,
            url: field(input.url, 400),
          },
          hash("project", uid, ref),
          true,
        );
      }
      break;
    }
    default: {
      if (!(await admin())) throw new Invalid("Administrator access required.");
      if (action === "inbox")
        return {
          rows: (await list("activity")).filter((r) => r.kind !== "Submission"),
        };
      if (
        String(input.key || "")
          .trim()
          .toLowerCase()
          .startsWith("cup-") ||
        kind === "Contest"
      )
        throw new Invalid("Use the competition host desk.");
      if (action === "remove") {
        if (input.table === "chat_messages")
          throw new Invalid("Use the chat moderation controls.");
        await remove("content", input.key);
        break;
      }
      if (
        action !== "publish" ||
        ![
          "Division",
          "Member",
          "Announcement",
          "Event",
          "Hackathon",
          "Result",
          "Project",
          "Achievement",
        ].includes(kind)
      )
        throw new Invalid("Unknown action.");
      const title = field(input.title, 90),
        text = message();
      const date = ["Event", "Hackathon", "Contest"].includes(kind)
        ? new Date(input.date).toISOString()
        : "";
      const head =
        kind === "Division" && input.head ? field(input.head, 80) : "";
      await save(
        "content",
        kind,
        "club",
        { title, text, date, head },
        input.key ? id(input.key) : undefined,
        !!input.key,
      );
    }
  }
}, true);
