import { NextRequest, NextResponse } from "next/server";

const CURRENCY_CODE = /^[A-Z]{3}$/;

export async function GET(request: NextRequest) {
  const from = request.nextUrl.searchParams.get("from")?.toUpperCase() ?? "";
  if (!CURRENCY_CODE.test(from)) {
    return NextResponse.json({ error: "Invalid currency code" }, { status: 400 });
  }
  if (from === "USD") return NextResponse.json({ rate: 1 });

  try {
    const response = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`, {
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error("Exchange rate provider request failed");
    const data = await response.json() as {
      result?: string;
      rates?: Record<string, number>;
    };
    const rate = data.result === "success" ? data.rates?.["USD"] : undefined;
    if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
      return NextResponse.json({ error: "USD rate unavailable" }, { status: 502 });
    }
    return NextResponse.json({ rate }, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return NextResponse.json({ error: "USD conversion unavailable" }, { status: 502 });
  }
}
