import { z } from "zod";
import { guard } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(120),
  countryId: z.string().min(1),
  image: z.string().trim().max(2000).nullable().optional(),
  featured: z.boolean().default(false),
});

export async function GET() {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  return Response.json(
    await prisma.city.findMany({
      orderBy: [{ country: { name: "asc" } }, { name: "asc" }],
      include: { country: { select: { id: true, name: true, countryCode: true } } },
    }),
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Enter a city name and select a country." }, { status: 400 });
  const { id, ...data } = parsed.data;
  try {
    const city = id
      ? await prisma.city.update({
          where: { id },
          data: { ...data, image: data.image || null },
          include: { country: { select: { id: true, name: true, countryCode: true } } },
        })
      : await prisma.city.create({
          data: { ...data, image: data.image || null },
          include: { country: { select: { id: true, name: true, countryCode: true } } },
        });
    return Response.json(city);
  } catch (cause) {
    const code = (cause as { code?: string }).code;
    if (code === "P2002")
      return Response.json(
        { error: "This city already exists in the selected country." },
        { status: 409 },
      );
    if (code === "P2025" || code === "P2003")
      return Response.json(
        { error: "The selected country or city no longer exists." },
        { status: 404 },
      );
    console.error("Save city failed", cause);
    return Response.json({ error: "Could not save this city." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "A city ID is required." }, { status: 400 });
  try {
    await prisma.city.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (cause) {
    if ((cause as { code?: string }).code === "P2025")
      return Response.json({ error: "City no longer exists." }, { status: 404 });
    console.error("Delete city failed", cause);
    return Response.json({ error: "Could not delete this city." }, { status: 500 });
  }
}
