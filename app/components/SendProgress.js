"use client";

export default function SendProgress({ running, progress, total, logs }) {
  const pct = total > 0 ? Math.round((progress / total) * 100) : 0;
  return (
    <section>
      <div className="grid">
        <div className="row">
          <div className="badge">{running ? "Sending…" : "Idle"}</div>
          <div className="small" style={{ marginLeft: 8 }}>
            {progress}/{total} ({pct}%)
          </div>
        </div>
        <div className="progress">
          <span style={{ width: pct + "%" }} />
        </div>
        <div className="label">Live Log</div>
        <div className="log mono">
          {logs.map((l, i) => (
            <div key={i} className={l.level || ""}>
              {l.message}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
