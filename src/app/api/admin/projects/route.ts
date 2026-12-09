import { z } from "zod";
import { guard } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/lib/slug";

const projectSchema = z.object({
  id: z.string().min(1).max(200).optional(),
  name: z.string().trim().min(1).max(160),
  description: z.string().max(20000).default(""),
  city: z.string().trim().max(120).optional(),
  countryId: z.string().trim().min(1).nullable().optional(),
  cityId: z.string().trim().min(1).nullable().optional(),
  locationId: z.string().trim().transform((value) => value || null).nullable().optional(),
  image: z
    .string()
    .trim()
    .max(2000)
    .refine((value) => !value || value.startsWith("/") || /^https?:\/\//i.test(value))
    .nullable()
    .default(null),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export async function GET() {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const projects = await prisma.project.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    include: { _count: { select: { listings: true } } },
  });
  return Response.json(projects);
}

export async function POST(request: Request) {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const parsed = projectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid project data.", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { id, countryId, cityId, locationId, ...data } = parsed.data;
  try {
    const current = id
      ? await prisma.project.findUnique({ where: { id }, select: { slug: true, countryId: true, cityId: true, locationId: true, city: true } })
      : null;
    if (!id && (!countryId || !cityId)) {
      return Response.json({ error: "Select a country and city for this project." }, { status: 400 });
    }
    if (!!countryId !== !!cityId) {
      return Response.json({ error: "Select both a country and city." }, { status: 400 });
    }
    const selectedCity = countryId && cityId
      ? await prisma.city.findFirst({ where: { id: cityId, countryId }, select: { name: true } })
      : null;
    if (countryId && cityId && !selectedCity) {
      return Response.json({ error: "Choose a city that belongs to the selected country." }, { status: 400 });
    }
    if (locationId) {
      if (!countryId || !cityId) {
        return Response.json({ error: "Select a country and city before choosing a location." }, { status: 400 });
      }
      const selectedLocation = await prisma.location.findFirst({
        where: { id: locationId, cityId, countryId },
        select: { id: true },
      });
      if (!selectedLocation) {
        return Response.json({ error: "Choose a location that belongs to the selected city." }, { status: 400 });
      }
    }
    const projectData = {
      ...data,
      city: selectedCity?.name ?? data.city ?? current?.city ?? "",
      countryId: countryId ?? current?.countryId ?? null,
      cityId: cityId ?? current?.cityId ?? null,
      locationId: locationId === undefined ? current?.locationId ?? null : locationId,
    };
    const slug = await uniqueSlug(data.name, async (candidate) => !!(await prisma.project.findUnique({ where: { slug: candidate }, select: { id: true } })), current?.slug, "project");
    const project = id
      ? await prisma.project.upsert({
          where: { id },
          update: { ...projectData, slug },
          create: { id, ...projectData, slug },
          include: { _count: { select: { listings: true } } },
        })
      : await prisma.project.create({ data: { ...projectData, slug }, include: { _count: { select: { listings: true } } } });
    return Response.json(project);
  } catch (cause) {
    console.error("Project save failed", cause);
    return Response.json({ error: "Could not save this project." }, { status: 500 });
  }
}
