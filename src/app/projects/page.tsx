import { DetailLink } from "@/components/site/DetailLink";
import { ArrowUpRight, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    where: { published: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    select: { id: true, slug: true, name: true, description: true, city: true, image: true },
  });

  return (
    <main className="px-6 py-16 md:py-20">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-10">
          <p className="text-sm text-muted-foreground">
            Explore selected residential developments.
          </p>
          <h1 className="mt-2 text-5xl font-medium tracking-tight text-primary md:text-7xl">
            Projects
          </h1>
        </div>
        {projects.length ? (
          <div className="grid gap-6 md:grid-cols-2">
            {projects.map((project) => (
              <DetailLink
                key={project.id}
                href={`/projects/${project.slug}`}
                className="group relative block aspect-[2.35/1] overflow-hidden rounded-[1.75rem] bg-cream"
              >
                {project.image ? (
                  <img
                    src={project.image}
                    alt={project.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/20 via-cream to-secondary">
                    <MapPin className="h-10 w-10 text-primary" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white">
                  <div className="min-w-0">
                    <p className="text-sm text-white/80">
                      {project.city || "Featured development"}
                    </p>
                    <h2 className="mt-1 truncate text-2xl font-medium tracking-tight">
                      {project.name}
                    </h2>
                    {project.description && (
                      <p className="mt-1 line-clamp-1 text-sm text-white/85">
                        {project.description}
                      </p>
                    )}
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1">
                    <ArrowUpRight className="h-5 w-5" />
                  </span>
                </div>
              </DetailLink>
            ))}
          </div>
        ) : (
          <p className="rounded-3xl bg-cream p-8 text-muted-foreground">
            Projects are being added. Please check back soon.
          </p>
        )}
      </div>
    </main>
  );
}
