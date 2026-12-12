const DAY = 86400000;
const day = (time) => Math.floor((time + 19800000) / DAY);
export function codingStats(history, now) {
  const attempts = history.filter((item) => item.kind === "Submission");
  const accepted = attempts.filter(
    (i) => i.passed === 12 || i.verdict === "Accepted",
  );
  const solved = new Set(accepted.map((i) => i.title)).size;
  const days = new Map();
  for (const item of attempts) {
    const date = day(Date.parse(item.created));
    days.set(date, (days.get(date) || 0) + 1);
  }
  const today = day(now);
  let streak = 0;
  for (let i = days.has(today) ? today : today - 1; days.has(i); i--) streak++;
  const week = Array.from({ length: 7 }, (_, i) => ({
    label: new Date(now - (6 - i) * DAY).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
    }),
    count: days.get(today - 6 + i) || 0,
  }));
  return {
    week,
    streak,
    solved,
    attempts: attempts.length,
    accepted: accepted.length,
  };
}
