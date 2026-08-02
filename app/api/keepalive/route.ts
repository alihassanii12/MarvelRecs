// Keep-alive ping — called every 10 minutes to prevent Render cold start
import { NextResponse } from "next/server";

const BACKEND = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
  "https://marvelrecs-backend.onrender.com";

export async function GET() {
  try {
    const res = await fetch(`${BACKEND}/api/movies/?search=iron&page_size=1`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    return NextResponse.json({ ok: res.ok, status: res.status, ts: Date.now() });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
