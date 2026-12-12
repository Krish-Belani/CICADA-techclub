export function secureLink(value) {
  try {
    const link = new URL(value);
    if (link.protocol === "https:" && !link.username && !link.password)
      return link.href;
  } catch {}
  return "";
}
export function youtubeId(value) {
  const url = secureLink(value);
  if (!url) return "";
  const u = new URL(url);
  const id =
    u.hostname === "youtu.be"
      ? u.pathname.slice(1)
      : ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(
            u.hostname,
          ) && u.pathname === "/watch"
        ? u.searchParams.get("v")
        : "";
  return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : "";
}
// Only published content and aggregate reports feed the public counters.
export function impact(items, now) {
  const past = items.filter(
    (e) =>
      ["Contest", "Hackathon", "Event"].includes(e.kind) &&
      Date.parse(e.end || e.date) <= now &&
      (e.report || e.state === "final"),
  );
  const counts = [
    [
      "Members",
      items.filter((r) => r.kind === "Member").length,
      "Published club roster",
    ],
    [
      "Events held",
      past.length,
      "Published reports and finalised competitions",
    ],
    [
      "Participants reached",
      past.reduce(
        (n, e) =>
          n +
          (Number.isSafeInteger(e.report?.attendance) && e.report.attendance > 0
            ? e.report.attendance
            : 0),
        0,
      ),
      "Reported attendances, including repeat visits",
    ],
    [
      "Projects built",
      items.filter((r) => r.kind === "Project").length,
      "Published project showcase",
    ],
  ];
  return { past, counts: counts.filter(([, n]) => n > 0) };
}
