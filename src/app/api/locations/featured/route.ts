import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const cities = await prisma.city.findMany({
    where: { featured: true },
    orderBy: [{ country: { name: "asc" } }, { name: "asc" }],
    select: { id: true, name: true, image: true },
  });
  return NextResponse.json(cities, {
    headers: { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300" },
  });
}
