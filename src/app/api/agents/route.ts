import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: [{ isLeadership: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        role: true,
        phone: true,
        whatsapp: true,
        experienceYears: true,
        verified: true,
        address: true,
        languages: true,
        specialization: true,
        markets: true,
        qualifications: true,
        description: true,
        image: true,
        isLeadership: true,
        sortOrder: true,
        listings: {
          where: { status: "LIVE" },
          orderBy: [{ updatedAt: "desc" }],
          select: { id: true, title: true, slug: true, city: true },
        },
      },
    });

    return Response.json(agents, {
      headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" },
    });
  } catch (cause) {
    console.error("Public agent directory query failed", cause);
    return Response.json({ error: "Agent profiles are temporarily unavailable." }, { status: 503 });
  }
}
