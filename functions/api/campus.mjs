import { field, hash, id, Invalid } from "../runtime.mjs";
import { query, event, operations } from "./operations.mjs";
const table = "competitions",
  body = (r) => JSON.parse(r.body),
  check = (v, m = "Unavailable.") => {
    if (!v) throw new Invalid(m);
  };
async function all(ctx, t, filters) {
  let cursor;
  const rows = [];
  do {
    const page = await query(ctx, t, filters, cursor);
    rows.push(...page.rows);
    cursor = page.rows.length === 100 ? page.rows.at(-1).$id : null;
  } while (cursor);
  return rows;
}
function link(v, github = false) {
  if (!v) return "";
  let url;
  try {
    url = new URL(field(v, 400));
  } catch {
    throw new Invalid("Enter an HTTPS link.");
  }
  check(
    url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (!github || url.hostname === "github.com"),
    github ? "Use a github.com link." : "Use HTTPS.",
  );
  return url.href;
}
async function progress(ctx, alias) {
  const { uid, input: i, save } = ctx;
  const divisions = new Map(
    Object.entries({
      intelligence: "AI & Machine Learning",
      build: "Software Development",
      analytics: "Data & Analytics",
      coding: "Competitive Coding",
      hackathons: "Hackathons",
      logistics: "Logistics",
      pr: "PR & Media",
    }),
  );
  for (const r of await all(ctx, "content", { kind: "Division" }))
    divisions.set(r.$id, body(r).title);
  if (i.op === "affiliation") {
    check(i.division === "" || divisions.has(i.division));
    await save(
      table,
      "ClubCard",
      "club",
      { division: i.division, alias },
      hash("membership", uid),
      true,
    );
  }
  const [cards, records, attendance, rounds] = await Promise.all([
    all(ctx, table, { kind: "ClubCard" }),
    all(ctx, "activity", { kind: ["Registration", "Project", "Submission"] }),
    all(ctx, "attendance", {}),
    all(ctx, "content", { kind: "Contest" }),
  ]);
  const members = new Map(),
    days = {},
    badges = new Set(),
    attended = new Map(attendance.map((r) => [r.registration, r])),
    closed = new Set(
      rounds
        .filter(
          (r) =>
            body(r).state === "final" ||
            (!body(r).state && Date.parse(body(r).date) < Date.now()),
        )
        .map((r) => r.$id),
    );
  const day = 86400000,
    today = Math.floor((Date.now() + 19800000) / day),
    monday = today - ((today + 3) % 7);
  members.set(uid, { alias, division: "", xp: 0, week: 0 });
  for (const r of cards) {
    const c = body(r);
    if (divisions.has(c.division))
      members.set(r.owner, { ...c, xp: 0, week: 0 });
  }
  records.push(...(await all(ctx, "lab_progress", { kind: "SwarmQuiz" })));
  const seen = new Set();
  for (const r of records.reverse()) {
    const m = members.get(r.owner);
    if (!m) continue;
    let stamp = r.$createdAt,
      points,
      badge;
    if (r.kind === "SwarmQuiz") {
      points = 15;
      badge = "Swarm Mind";
    } else if (r.kind === "Submission") {
      const v = body(r),
        key = JSON.stringify([r.owner, r.ref, v.n ?? v.title]);
      if (
        (r.ref !== "practice" && !closed.has(r.ref)) ||
        seen.has(key) ||
        (v.verdict !== "Accepted" && v.passed !== 12)
      )
        continue;
      seen.add(key);
      points = 20;
      badge = "Problem solver";
    } else if (r.kind === "Project") {
      points = 50;
      badge = "Project builder";
    } else {
      const a = attended.get(r.$id);
      if (!a || a.ref !== r.ref) continue;
      stamp = a.$createdAt;
      points = 30;
      badge = "Participant";
    }
    const d = Math.floor((Date.parse(stamp) + 19800000) / day);
    m.xp += points;
    if (d >= monday) m.week += points;
    if (r.owner === uid) {
      badges.add(badge);
      days[d] = (days[d] || 0) + points;
    }
  }
  const me = members.get(uid);
  if (Object.keys(days).length >= 7) badges.add("Seven active days");
  if (me.xp >= 300) badges.add("Club regular");
  const board = [...members.values()]
    .filter((m) => m.division)
    .sort((a, b) => b.week - a.week);
  return {
    me: { ...me, alias },
    number: hash("card", uid).slice(0, 10).toUpperCase(),
    today,
    days,
    badges: [...badges],
    leaders: board
      .slice(0, 20)
      .map(({ alias, week, division }) => ({ alias, week, division })),
    divisions: [...divisions]
      .map(([key, title]) => ({
        key,
        title,
        week: board.reduce((n, m) => n + (m.division === key ? m.week : 0), 0),
      }))
      .sort((a, b) => b.week - a.week),
  };
}
export async function campus(ctx) {
  const { uid, input: i, get, save, remove } = ctx,
    staff = ctx.admin() || ctx.leads.includes("logistics"),
    op = i.op;
  if (op === "scan") {
    check(staff, "Logistics access required.");
    const parts = field(i.token, 100).match(
      /^CICADA\.([a-f0-9]{32})\.([a-f0-9]{32})$/,
    );
    check(parts, "Invalid ticket.");
    return operations({
      ...ctx,
      input: {
        action: "operations",
        section: "attendance",
        op: "mark",
        key: parts[1],
        ticket: parts[2],
        present: true,
        ref: id(i.ref),
      },
    });
  }
  if (op === "pass") {
    const ref = id(i.ref),
      e = await event(ctx, ref, true),
      key = e.kind === "Contest" ? hash("cup-reg", ref, uid) : hash(uid, ref),
      r = await get("activity", key, true);
    if (!r || r.owner !== uid || r.kind !== "Registration" || r.ref !== ref)
      return { registered: false };
    const present = !!(await get(
      "attendance",
      hash("attendance", ref, key),
      true,
    ));
    return {
      registered: true,
      present,
      token: "CICADA." + key + "." + hash("ticket", key, r.$createdAt),
      certificate:
        present &&
        Date.parse(e.end || e.date) <= Date.now() &&
        !["Cancelled", "Postponed"].includes(e.stage)
          ? {
              name: ctx.name,
              title: e.title,
              date: e.date,
              serial: hash("certificate", key, r.$createdAt).slice(0, 14),
            }
          : null,
    };
  }
  const avatar = await get("chat_messages", hash("avatar", uid), true);
  const alias =
    avatar?.kind === "ChatAlias"
      ? body(avatar).alias
      : "Member-" + hash("campus", uid).slice(0, 6);
  if (["progress", "affiliation"].includes(op)) return progress(ctx, alias);
  const tab = i.tab,
    ref = i.event ? id(i.event) : "club";
  check(
    ["projects", "teams", "skills", "mentors", "polls", "questions"].includes(
      tab,
    ),
  );
  const eventTitle = i.event ? (await event(ctx, ref, true)).title : "";
  const kind = "Board" + tab;
  if (op === "post") {
    const question = tab === "questions",
      poll = tab === "polls";
    check(!poll || staff, "Organisers create polls.");
    const post = {
      title: field(i.title, 100),
      text: field(i.text, 700),
      pending: question,
      alias: question ? "Anonymous" : alias,
    };
    if (poll) {
      check(
        Array.isArray(i.options) &&
          i.options.length >= 2 &&
          i.options.length <= 6,
        "Add two to six options.",
      );
      post.options = i.options.map((v) => field(v, 60));
      check(
        new Set(post.options).size === post.options.length,
        "Options must differ.",
      );
    }
    if (tab === "projects") {
      post.demo = link(i.demo);
      post.github = link(i.github, true);
    }
    await save(table, kind, ref, post);
  } else if (op !== "board") {
    const key = id(i.key),
      r = await get(table, key);
    if (op === "removeReply") {
      check(r.kind === "BoardReply" && (r.owner === uid || staff));
      await remove(table, key);
    } else {
      check(r.kind === kind && r.ref === ref);
      const post = body(r);
      check(!post.pending || staff || r.owner === uid);
      if (op === "remove") {
        check(staff || r.owner === uid);
        await remove(table, key);
      } else if (op === "approve") {
        check(staff && post.pending);
        await ctx.call(
          "/tablesdb/cicada/tables/competitions/rows/" + key,
          "PATCH",
          { data: { body: JSON.stringify({ ...post, pending: false }) } },
        );
      } else {
        check(!post.pending);
        if (["connect", "respond", "withdraw"].includes(op)) {
          check(["projects", "teams", "skills", "mentors"].includes(tab));
          if (op === "connect") {
            check(r.owner !== uid);
            await save(
              table,
              "BoardConnect",
              key,
              { alias, text: field(i.text, 300) },
              hash("connect", key, uid),
            );
          } else {
            const note = await get(table, id(i.note));
            check(note.kind === "BoardConnect" && note.ref === key);
            if (op === "withdraw") {
              check(note.owner === uid);
              await remove(table, note.$id);
            } else {
              check(r.owner === uid && !body(note).status);
              check(["accepted", "declined"].includes(i.status));
              const status = i.status,
                reply = status === "accepted" ? field(i.text, 300) : "";
              await ctx.call(
                "/tablesdb/cicada/tables/competitions/rows/" + note.$id,
                "PATCH",
                {
                  data: {
                    body: JSON.stringify({ ...body(note), status, reply }),
                  },
                },
              );
            }
          }
        } else if (op === "reply")
          await save(table, "BoardReply", key, {
            alias: tab === "questions" && r.owner === uid ? "Anonymous" : alias,
            text: field(i.text, 400),
          });
        else if (op === "vote") {
          const choice = i.choice;
          check(
            tab === "projects"
              ? choice === 0 && r.owner !== uid
              : tab === "polls" &&
                  Number.isInteger(choice) &&
                  !!post.options[choice],
          );
          await save(
            table,
            "BoardVote",
            key,
            { choice },
            hash("vote", key, uid),
            true,
          );
        } else throw new Invalid("Invalid action.");
      }
    }
  }
  const posts = (await query(ctx, table, { kind, ref }, null, 50)).rows.filter(
    (r) => staff || r.owner === uid || !body(r).pending,
  );
  const related = posts.length
    ? await all(ctx, table, {
        kind: ["BoardReply", "BoardVote", "BoardConnect"],
        ref: posts.map((r) => r.$id),
      })
    : [];
  return {
    staff,
    alias,
    eventTitle,
    posts: posts.map((r) => {
      const p = body(r),
        counts = (p.options || ["up"]).map(() => 0),
        replies = [],
        connections = [];
      let choice = -1;
      for (const a of related)
        if (a.ref === r.$id) {
          if (a.kind === "BoardConnect") {
            if (a.owner === uid || r.owner === uid)
              connections.push({ ...body(a), key: a.$id });
          } else if (a.kind === "BoardReply")
            replies.push({ ...body(a), key: a.$id, mine: a.owner === uid });
          else {
            counts[body(a).choice]++;
            if (a.owner === uid) choice = body(a).choice;
          }
        }
      return {
        ...p,
        created: r.$createdAt,
        key: r.$id,
        mine: r.owner === uid,
        counts,
        choice,
        replies: replies.reverse(),
        connections,
      };
    }),
  };
}
