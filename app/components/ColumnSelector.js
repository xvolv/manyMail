"use client";

import { useEffect, useMemo, useState } from "react";
import { isValidEmail } from "../../lib/emailValidator";

export default function ColumnSelector({
  headers,
  data,
  suggestedIndex,
  onSelect,
}) {
  const [selected, setSelected] = useState(suggestedIndex ?? -1);

  useEffect(() => {
    setSelected(suggestedIndex ?? -1);
  }, [suggestedIndex]);

  const { preview, invalidCount } = useMemo(() => {
    if (selected < 0) return { preview: [], invalidCount: 0 };
    const colValues = data.map((r) => r[selected]).filter((v) => v != null);
    const invalids = colValues.filter((v) => !isValidEmail(String(v)));
    return { preview: colValues.slice(0, 10), invalidCount: invalids.length };
  }, [data, selected]);

  useEffect(() => {
    onSelect?.(selected);
  }, [selected, onSelect]);

  return (
    <section>
      <div className="grid">
        <div>
          <div className="label">Choose the email column</div>
          <select
            value={selected}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            <option value={-1}>-- Select a column --</option>
            {headers.map((h, i) => (
              <option key={i} value={i}>
                {h || `Column ${i + 1}`}
              </option>
            ))}
          </select>
          {selected >= 0 && invalidCount > 0 && (
            <div className="warning" style={{ marginTop: 8 }}>
              This column contains values that may not be valid email addresses.
              Please review or select a different column.
            </div>
          )}
        </div>
        {selected >= 0 && (
          <div>
            <div className="label">Preview (first {preview.length} rows)</div>
            <div
              className="preview mono"
              style={{ maxHeight: 160, overflow: "auto" }}
            >
              {preview.map((v, i) => (
                <div key={i}>{String(v)}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
