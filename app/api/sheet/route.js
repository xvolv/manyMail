import { NextResponse } from "next/server";

function toCsvUrl(input) {
  try {
    const url = new URL(input);
    const path = url.pathname;
    const idMatch = path.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (idMatch) {
      return `https://docs.google.com/spreadsheets/d/${idMatch[1]}/export?format=csv`;
    }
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

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const urlParam = searchParams.get("url");
  if (!urlParam) {
    return NextResponse.json({ error: "Missing url param" }, { status: 400 });
  }

  const target = toCsvUrl(urlParam);
  try {
    const res = await fetch(target, {
      redirect: "follow",
      headers: { "User-Agent": "SmartEmailSender/1.0" },
    });
    // If the sheet is not public, Google redirects to accounts.google.com (login) with HTML content.
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("text/csv")) {
      const text = await res.text();
      return NextResponse.json(
        {
          error:
            "Failed to fetch CSV. Ensure the sheet is Published to the web and accessible without login.",
          status: res.status,
        },
        { status: 400 }
      );
    }
    const csv = await res.text();
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e?.message || "Fetch error" },
      { status: 500 }
    );
  }
}
