import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: [{ verified: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        role: true,
        experienceYears: true,
        review: true,
        verified: true,
        address: true,
        languages: true,
        description: true,
        image: true,
        _count: { select: { listings: { where: { status: "LIVE" } } } },
      },
    });

    return Response.json(agents.map(({ _count, ...agent }) => ({ ...agent, listingCount: _count.listings })), {
      headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" },
    });
  } catch (cause) {
    console.error("Public agent directory query failed", cause);
    return Response.json({ error: "Agent profiles are temporarily unavailable." }, { status: 503 });
  }
}
