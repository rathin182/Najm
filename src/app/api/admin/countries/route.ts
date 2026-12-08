import { z } from "zod";
import { guard } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { currencies } from "countries-list/currencies";
import { getCountryDataList, type TCurrencyCode } from "countries-list";

const countries = getCountryDataList();

const schema = z.object({
  id: z.string().min(1).optional(),
  countryCode: z
    .string()
    .trim()
    .regex(/^[a-z]{2}$/i, "Select a valid two-letter country code.")
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1).max(120).optional(),
  currencyCode: z.string().trim().length(3).optional(),
  image: z.string().trim().max(2000).nullable().optional(),
  featured: z.boolean().default(false),
});

export async function GET() {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  return Response.json(
    await prisma.country.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { cities: true } } },
    }),
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      {
        error: "Select a country with a valid two-letter country code.",
      },
      { status: 400 },
    );
  const { id, countryCode, image, featured } = parsed.data;
  const selectedCountry = countries.find((country) => country.iso2 === countryCode);
  if (!selectedCountry)
    return Response.json(
      { error: "Select a country from the supported country list." },
      { status: 400 },
    );
  const currencyCode = selectedCountry.currency[0] ?? "XXX";
  const data = {
    name: selectedCountry.name,
    countryCode,
    currencyCode,
    image: image || null,
    featured,
  };
  try {
    const existingCountry = await prisma.country.findUnique({ where: { countryCode } });
    if (existingCountry && existingCountry.id !== id)
      return Response.json(
        { error: `${selectedCountry.name} is already available.` },
        { status: 409 },
      );
    const country = id
      ? await prisma.country.update({ where: { id }, data: { ...data, image: data.image || null } })
      : await prisma.country.create({ data: { ...data, image: data.image || null } });
    return Response.json(country);
  } catch (cause) {
    if ((cause as { code?: string }).code === "P2002")
      return Response.json(
        { error: `${selectedCountry.name} is already available.` },
        { status: 409 },
      );
    if ((cause as { code?: string }).code === "P2025")
      return Response.json(
        { error: "Country no longer exists. Reload and try again." },
        { status: 404 },
      );
    console.error("Save country failed", cause);
    return Response.json({ error: "Could not save this country." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "A country ID is required." }, { status: 400 });
  try {
    await prisma.country.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (cause) {
    if ((cause as { code?: string }).code === "P2025")
      return Response.json({ error: "Country no longer exists." }, { status: 404 });
    console.error("Delete country failed", cause);
    return Response.json({ error: "Could not delete this country." }, { status: 500 });
  }
}
