import { z } from "zod";
import { guard } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

const projectSchema = z.object({
  id: z.string().min(1).max(200).optional(),
  name: z.string().trim().min(1).max(160),
  description: z.string().max(20000).default(""),
  city: z.string().trim().max(120).default(""),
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
  const { id, ...data } = parsed.data;
  try {
    const project = id
      ? await prisma.project.upsert({
          where: { id },
          update: data,
          create: { id, ...data },
          include: { _count: { select: { listings: true } } },
        })
      : await prisma.project.create({ data, include: { _count: { select: { listings: true } } } });
    return Response.json(project);
  } catch (cause) {
    console.error("Project save failed", cause);
    return Response.json({ error: "Could not save this project." }, { status: 500 });
  }
}
