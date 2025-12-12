import { NextResponse } from "next/server";
import { Resend } from "resend";
import { validateEmailList, isValidEmail } from "../../../lib/emailValidator";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function applyTemplate(html, subject, headers, row) {
  const map = {};
  for (let i = 0; i < headers.length; i++) {
    const key = String(headers[i] || "").trim();
    map[key] = row[i] != null ? String(row[i]) : "";
  }
  const replace = (str) =>
    (str || "").replace(/\{\{\s*([\w .\-]+)\s*\}\}/g, (_, k) => {
      const key = String(k).trim();
      return map.hasOwnProperty(key) ? map[key] : "";
    });
  return { html: replace(html), subject: replace(subject) };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      headers = [],
      rows = [],
      emailColumnIndex = -1,
      subject = "",
      htmlContent = "",
      fromName = "SmartEmailSender",
      batchSize = 10,
      batchDelayMs = 800,
    } = body || {};

    if (!Array.isArray(headers) || !Array.isArray(rows)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    if (emailColumnIndex < 0) {
      return NextResponse.json(
        { error: "Email column not selected" },
        { status: 400 }
      );
    }
    if (!subject) {
      return NextResponse.json(
        { error: "Subject is required" },
        { status: 400 }
      );
    }
    // Unsubscribe link not required

    const selectedEmails = rows
      .map((r) => (r?.[emailColumnIndex] ?? "") + "")
      .map((s) => s.trim())
      .filter(Boolean);
    const { validEmails, invalidEmails } = validateEmailList(selectedEmails);

    const apiKey = body.apiKey || process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Resend API key is missing. Provide it in the request or set RESEND_API_KEY.",
        },
        { status: 400 }
      );
    }
    const resend = new Resend(apiKey);
    const fromDomain =
      body.fromDomain ||
      process.env.RESEND_FROM_DOMAIN ||
      "no-reply@resend.dev";
    const from = `${(fromName && fromName.trim()) || "SmartEmailSender"} <${fromDomain}>`;

    const details = [];
    let sent = 0;
    let failed = 0;

    // Prepare batches preserving full row context
    for (let i = 0; i < rows.length; i += batchSize) {
      const rowsBatch = rows.slice(i, i + batchSize);

      for (const row of rowsBatch) {
        const to = String(row?.[emailColumnIndex] ?? "").trim();
        if (!isValidEmail(to)) {
          // skip invalids (already collected globally)
          continue;
        }

        const { html, subject: personalizedSubject } = applyTemplate(
          htmlContent,
          subject,
          headers,
          row
        );
        try {
          const data = await resend.emails.send({
            from,
            to,
            subject: personalizedSubject,
            html,
          });
          details.push({ email: to, status: "success", data });
          sent += 1;
        } catch (error) {
          details.push({
            email: to,
            status: "error",
            error: error?.message || "Unknown error",
          });
          failed += 1;
        }
      }

      // delay between batches
      if (i + batchSize < rows.length) {
        await sleep(batchDelayMs);
      }
    }

    return NextResponse.json({
      sent,
      failed,
      invalidSkipped: invalidEmails,
      details,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e?.message || "Internal error" },
      { status: 500 }
    );
  }
}
