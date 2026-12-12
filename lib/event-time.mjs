// Event and Hackathon date is the start. Contest date is the judge's closing time.
export const starts = (e) => e.start || e.date;
export const ends = (e) => e.end || e.date;
export const dayKey = (date) =>
  new Date(Date.parse(date) + 19800000).toISOString().slice(0, 10);
export function availability(e, now) {
  if (
    e.state === "final" ||
    e.paused ||
    (e.stage && e.stage !== "Registration open") ||
    !(Date.parse(e.date) > now) ||
    !(Date.parse(e.deadline || e.date) > now)
  )
    return "Closed";
  return e.full ? "Full" : "Open";
}
export function monthDays(key) {
  const first = new Date(key + "-01T00:00:00Z");
  const last = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  );
  return [
    ...Array((first.getUTCDay() + 6) % 7).fill(null),
    ...Array.from(
      { length: last.getUTCDate() },
      (_, i) => key + "-" + String(i + 1).padStart(2, "0"),
    ),
  ];
}
const stamp = (value) =>
  new Date(value)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z/, "Z");
const escapeICS = (s) =>
  String(s || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|[\r\n]/g, "\\n")
    .replace(/[,;]/g, "\\$&");
function fold(s) {
  let line = "",
    bytes = 0;
  for (const c of s) {
    const size = new TextEncoder().encode(c).length;
    if (bytes + size > 75) {
      line += "\r\n ";
      bytes = 1;
    }
    line += c;
    bytes += size;
  }
  return line;
}
export function calendarFiles(e, origin, now) {
  const start = stamp(starts(e)),
    end = Date.parse(ends(e)) > Date.parse(starts(e)) ? stamp(ends(e)) : "";
  const url = origin + "/events/" + encodeURIComponent(e.key);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CICADA//Club events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + encodeURIComponent(e.key) + "@cicada-iim-sambalpur.vercel.app",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + start,
    ...(end ? ["DTEND:" + end] : []),
    "SUMMARY:" + escapeICS(e.title),
    "DESCRIPTION:" + escapeICS(e.text),
    ...(e.venue ? ["LOCATION:" + escapeICS(e.venue)] : []),
    "URL:" + url,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  // The Google editor requires an end value. Use a one-hour calendar hold if unspecified.
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: start + "/" + (end || stamp(Date.parse(starts(e)) + 3600000)),
    details: e.text + "\n" + url,
    location: e.venue || "",
  });
  return {
    ics: lines.map(fold).join("\r\n"),
    google: "https://calendar.google.com/calendar/render?" + params,
  };
}
