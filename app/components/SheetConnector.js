"use client";

import { useState } from "react";
import Papa from "papaparse";

const commonEmailHeaders = ["email", "email address", "e-mail", "e mail"];

function toCsvUrl(input) {
  if (!input) return "";
  try {
    const url = new URL(input);
    const path = url.pathname;
    const idMatch = path.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (idMatch) {
      return `https://docs.google.com/spreadsheets/d/${idMatch[1]}/export?format=csv`;
    }
    // already export or published CSV
    if (
      url.searchParams.get("format") === "csv" ||
      url.searchParams.get("output") === "csv"
    ) {
      return url.toString();
    }
    return input;
  } catch {
    return input;
  }
}

export default function SheetConnector({ onLoaded }) {
  const [sheetUrl, setSheetUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function emitLoadedFromRows(rows) {
    const headers = rows[0].map((h) => String(h || "").trim());
    const data = rows.slice(1);
    const lower = headers.map((h) => h.toLowerCase());
    let suggestedIndex = -1;
    for (let i = 0; i < lower.length; i++) {
      if (commonEmailHeaders.includes(lower[i])) {
        suggestedIndex = i;
        break;
      }
    }
    onLoaded({ headers, data, suggestedEmailColumn: suggestedIndex });
  }

  async function handleFile(file) {
    setError("");
    if (!file) return;
    setLoading(true);
    try {
      const name = (file.name || "").toLowerCase();
      const isCsv = name.endsWith(".csv");
      if (isCsv) {
        const text = await file.text();
        const parsed = Papa.parse(text, { skipEmptyLines: true });
        const rows = parsed.data || [];
        if (rows.length < 1) throw new Error("No data found in file");
        emitLoadedFromRows(rows);
        return;
      }

      // Try Excel via xlsx with dynamic import
      const XLSXMod = await import("xlsx");
      const XLSX = XLSXMod.default || XLSXMod;
      const arrayBuffer = await file.arrayBuffer();
      const wb = XLSX.read(arrayBuffer, { type: "array" });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) throw new Error("No sheet found in workbook");
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, {
        header: 1,
        blankrows: false,
      });
      if (!rows || rows.length < 1) throw new Error("No data found in sheet");
      emitLoadedFromRows(rows);
    } catch (e) {
      setError(e.message || "Failed to read file");
    } finally {
      setLoading(false);
    }
  }

  async function fetchSheet() {
    setError("");
    setLoading(true);
    try {
      const csvUrl = toCsvUrl(sheetUrl);
      const res = await fetch(`/api/sheet?url=${encodeURIComponent(csvUrl)}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch sheet (${res.status})`);
      const text = await res.text();
      const parsed = Papa.parse(text, { skipEmptyLines: true });
      if (parsed.errors?.length) {
        console.warn("PapaParse errors", parsed.errors);
      }
      const rows = parsed.data || [];
      if (rows.length < 1) throw new Error("No data found in sheet");
      const headers = rows[0].map((h) => String(h || "").trim());
      const data = rows.slice(1);

      const lower = headers.map((h) => h.toLowerCase());
      let suggestedIndex = -1;
      for (let i = 0; i < lower.length; i++) {
        if (commonEmailHeaders.includes(lower[i])) {
          suggestedIndex = i;
          break;
        }
      }

      onLoaded({ headers, data, suggestedEmailColumn: suggestedIndex });
    } catch (e) {
      const msg = String(e?.message || "");
      if (msg.includes("Failed to fetch sheet")) {
        setError(
          "Failed to fetch CSV. Ensure the sheet is Published to the web and accessible without login."
        );
      } else {
        setError(e.message || "Failed to parse sheet");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <div className="grid">
        <div>
          <div className="label">
            Public Google Sheets link (Published to web)
          </div>
          <input
            placeholder="https://docs.google.com/spreadsheets/d/.."
            value={sheetUrl}
            onChange={(e) => setSheetUrl(e.target.value)}
          />
          <div className="small">
            We only read CSV export of the sheet in your browser.
          </div>
        </div>
        <div className="row">
          <button
            className="primary"
            disabled={!sheetUrl || loading}
            onClick={fetchSheet}
          >
            {loading ? "Fetching…" : "Connect Sheet"}
          </button>
          {error ? <span className="error mono">{error}</span> : null}
        </div>
        <div>
          <div className="label">Or upload a CSV/Excel file</div>
          <input
            type="file"
            accept=".csv, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={loading}
          />
          <div className="small">
            We parse the first sheet. First row is treated as headers.
          </div>
        </div>
      </div>
    </section>
  );
}
