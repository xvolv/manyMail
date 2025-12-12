"use client";

export default function ResultSummary({ summary }) {
  if (!summary) return null;
  const {
    sent = 0,
    failed = 0,
    invalidSkipped = [],
    details = [],
  } = summary || {};
  return (
    <section>
      <div className="grid">
        <div className="row">
          <div className="badge success">Sent: {sent}</div>
          <div className="badge" style={{ marginLeft: 8 }}>
            Failed: {failed}
          </div>
          <div className="badge" style={{ marginLeft: 8 }}>
            Invalid skipped: {invalidSkipped.length}
          </div>
        </div>
        {invalidSkipped.length > 0 && (
          <div>
            <div className="label">Invalid addresses</div>
            <div
              className="preview mono"
              style={{ maxHeight: 120, overflow: "auto" }}
            >
              {invalidSkipped.map((e, i) => (
                <div key={i}>{e}</div>
              ))}
            </div>
          </div>
        )}
        {details.length > 0 && (
          <div>
            <div className="label">Per-recipient results</div>
            <table className="table mono">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {details.map((r, i) => (
                  <tr key={i}>
                    <td>{r.email}</td>
                    <td
                      className={r.status === "success" ? "success" : "error"}
                    >
                      {r.status}
                    </td>
                    <td>{r.error || r.data?.id || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
