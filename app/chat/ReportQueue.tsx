import { useState, useEffect } from "react";
import { request, dateLabel } from "../../lib/club";
type Report = {
  key: string;
  room: string;
  alias: string;
  date: string;
  text: string;
  reason: string;
};
export function ReportQueue() {
  const [reports, setReports] = useState<Report[]>(),
    [notice, show] = useState(""),
    [busy, wait] = useState(false);
  async function load() {
    try {
      const r = await request({ action: "chatReports" });
      setReports(r.reports);
      show("");
    } catch {
      show("Unable to load chat reports.");
    }
  }
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);
  async function resolve(key: string, deleteMessage: boolean) {
    if (
      deleteMessage &&
      !confirm("Remove the message and resolve this report?")
    )
      return;
    wait(true);
    try {
      await request({ action: "chatResolve", key, deleteMessage });
      await load();
    } catch {
      show("Unable to resolve the report.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="moderation">
      <div className="actions">
        <h3>Chat reports</h3>
        <button className="link" onClick={load}>
          Refresh
        </button>
      </div>
      {notice ? (
        <p role="alert">{notice}</p>
      ) : !reports ? (
        <p>Loading reports…</p>
      ) : !reports.length ? (
        <p>No open reports.</p>
      ) : (
        reports.map((i) => (
          <article key={i.key} className="entry">
            <small>
              #{i.room} · {dateLabel(i.date)}
            </small>
            <strong>{i.alias}</strong>
            <p>{i.text}</p>
            <b>Reason</b>
            <p>{i.reason}</p>
            <div className="actions">
              <button
                className="btn"
                disabled={busy}
                onClick={() => resolve(i.key, false)}
              >
                Dismiss
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => resolve(i.key, true)}
              >
                Remove and resolve
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
