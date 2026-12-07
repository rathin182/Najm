import { guard } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const { id } = await params;
  const result = await prisma.project.deleteMany({ where: { id } });
  return result.count
    ? new Response(null, { status: 204 })
    : Response.json({ error: "Project not found." }, { status: 404 });
}
