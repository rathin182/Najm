import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { ProjectPropertyGrid } from "@/components/site/ProjectPropertyGrid";
import { prisma } from "@/lib/prisma";
import { listingToProperty } from "@/lib/listing-property";
import { safeReturnTo } from "@/lib/navigation-return";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string | string[] }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const returnTo = safeReturnTo(query.from, "/projects");
  const project = await prisma.project.findFirst({
    where: { OR: [{ slug: id }, { id }], published: true },
    include: {
      listings: {
        where: { status: "LIVE" },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        include: {
          media: { orderBy: { position: "asc" } },
          agent: true,
          project: { select: { name: true } },
        },
      },
    },
  });

  if (!project) notFound();
  if (project.slug !== id) redirect(`/projects/${project.slug}?from=${encodeURIComponent(returnTo)}`);
  const properties = project.listings.map(listingToProperty);

  return (
    <main className="px-6 py-12 md:py-30">
      <div className="mx-auto max-w-[1400px]">
        <Link
          href={returnTo}
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <header className="mb-8">
          <h1 className="text-4xl font-medium tracking-tight text-primary md:text-6xl">
            {project.name}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-muted-foreground">
            {project.city && (
              <>
                <MapPin className="h-4 w-4" />
                {project.city}
                <span>·</span>
              </>
            )}
            <span>Featured development</span>
          </p>
        </header>
        <section className="relative overflow-hidden rounded-[1.75rem] bg-cream">
          <div className="relative h-[clamp(220px,25vw,400px)]">
            {project.image ? (
              <img src={project.image} alt={project.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/20 via-cream to-secondary">
                <MapPin className="h-12 w-12 text-primary" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/20 to-transparent" />
            <div className="absolute inset-y-0 left-0 flex max-w-2xl flex-col justify-center px-7 py-8 text-white sm:px-11">
              <h2 className="text-3xl font-medium tracking-tight sm:text-5xl">
                Discover the development.
              </h2>
              {project.description && (
                <p className="mt-4 max-w-xl text-base text-white/90 sm:text-lg">
                  {project.description}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">
                Homes and opportunities in this development
              </p>
              <h2 className="mt-1 text-3xl font-medium tracking-tight text-primary sm:text-4xl">
                Available Properties
              </h2>
            </div>
            <span className="text-sm text-muted-foreground">
              {properties.length} {properties.length === 1 ? "property" : "properties"}
            </span>
          </div>
          {properties.length ? (
            <ProjectPropertyGrid properties={properties} />
          ) : (
            <p className="mt-6 rounded-3xl bg-cream p-8 text-muted-foreground">
              There are no published properties linked to this project yet.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
