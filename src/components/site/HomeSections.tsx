"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { formatBudget, formatDeadline, type FutureProject } from "@/lib/future-projects";
import { TeamMembers } from "@/components/site/TeamMembers";
import { DEFAULT_WHY_NAJM, splitAccent, type WhyNajmSettingsData } from "@/lib/why-najm";
import { WHY_NAJM_ICONS } from "@/lib/why-najm-icons";
import { CATEGORY_GROUPS, PROPERTY_CATEGORIES, type HomeSearchOptions } from "@/lib/home-search-options";
import { CATEGORY_LABELS, CATEGORY_TYPES } from "@/lib/property-categories";

/** Giga projects: a responsive image accordion, with details on the active project. */
export function GigaProjects() {
  const [projects, setProjects] = useState<FutureProject[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/future-projects", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load projects.");
        return response.json() as Promise<FutureProject[]>;
      })
      .then((items) => { if (!cancelled) setProjects(items); })
      .catch(() => { if (!cancelled) setProjects([]); })
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, []);

  const visibleProjects = projects.slice(0, 5);
  const activeProject = visibleProjects[activeIndex];
  if (loaded && projects.length === 0) return null;

  return (
    <section id="projects" className="relative bg-ink text-ink-foreground">
      <div className="py-16 lg:py-20">
        <div className="mx-auto w-full max-w-[1440px] px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
          <p className="mb-4 text-lg opacity-60">Upcoming & under construction</p>
          {/* <h2 className="display-lg">The <span className="fancy">Sovereign</span> Giga Projects</h2> */}
          <h2 className="display-lg">Upcoming <span className="fancy">Projects</span></h2>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-10 w-full max-w-[1440px] px-6">
          {!loaded ? (
            <div aria-hidden className="h-[520px] animate-pulse rounded-[2.5rem] bg-ink-foreground/10" />
          ) : (
            <div className="flex h-[520px] gap-3 overflow-x-auto pb-2 md:h-[580px] md:overflow-hidden" aria-label="Upcoming projects">
              {visibleProjects.map((project, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={project.id}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`${project.name}${isActive ? ", selected" : ", show project details"}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    className={`group relative h-full min-w-[64px] shrink-0 overflow-hidden rounded-[2rem] text-left transition-[flex-grow,flex-basis] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[flex-grow] md:min-w-0 ${isActive ? "basis-[78vw] grow-[10] md:basis-0" : "basis-[64px] grow md:basis-0"}`}
                  >
                    <img src={project.image} alt={project.imageAlt || project.name} loading={index === activeIndex ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    <span className="absolute inset-0 bg-black/25 transition-colors duration-500 group-hover:bg-black/15" />
                    <span className={`absolute left-6 top-5 text-6xl font-medium tracking-tighter text-white/90 transition-opacity md:text-8xl ${isActive ? "opacity-100" : "opacity-0"}`}>{String(index + 1).padStart(2, "0")}</span>
                    <span className={`absolute z-10 whitespace-nowrap text-base font-semibold text-white transition-all duration-500 ${isActive ? "bottom-6 left-6 rotate-0 md:bottom-8 md:left-8" : "bottom-16 left-1/2 -translate-x-1/2 rotate-90 md:bottom-20"}`}>{project.name}</span>
                    {isActive && (
                      <span className="absolute inset-x-2 bottom-2 z-10 grid gap-5 rounded-[1.5rem] bg-ink/65 p-5 text-white backdrop-blur-xl md:inset-x-5 md:bottom-5 md:grid-cols-[1.4fr_1fr] md:gap-6 md:p-8">
                        <span className="block min-w-0">
                          <span className="block text-sm opacity-80">{project.status}{project.region ? ` · ${project.region}` : ""}</span>
                          <span className="mt-2 block text-2xl font-medium tracking-tight md:text-4xl">{project.name}</span>
                          {project.text && <span className="mt-3 line-clamp-3 block max-w-xl text-sm opacity-85 md:text-base">{project.text}</span>}
                        </span>
                        <span className="flex flex-col justify-between gap-4">
                          <span className="grid grid-cols-2 gap-3">
                            <span><span className="block text-xs opacity-70 md:text-sm">Est. deadline</span><span className="mt-1 block text-sm font-medium md:text-base">{formatDeadline(project)}</span></span>
                            <span><span className="block text-xs opacity-70 md:text-sm">Budget</span><span className="mt-1 block text-sm font-medium md:text-base">{project.budget === null ? "Not disclosed" : formatBudget(project.budget)}</span></span>
                          </span>
                          <a href="#contact" onClick={(event) => event.stopPropagation()} className="inline-flex w-fit items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm text-primary-foreground transition-colors hover:bg-background hover:text-foreground">
                            Register interest <ArrowUpRight className="h-4 w-4" />
                          </a>
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Title with one accented word, e.g. "Six <promises> behind every deal". */
function AccentTitle({ title, accent, className = "" }: { title: string; accent: string; className?: string }) {
  const [before, match, after] = splitAccent(title, accent);
  return <>{before}{match && <span className={`fancy ${className}`}>{match}</span>}{after}</>;
}

const CATEGORY_IMAGES = { residential: "/images/p2.jpg", commercial: "/images/p3.jpg" } as const;
const MAX_TYPES_SHOWN = 5;

/** Residential / Commercial cards. Their property types come from Admin → Search filters (the homepage Property type options). */
function PropertyTypeCards() {
  const [options, setOptions] = useState<Pick<HomeSearchOptions, "residentialTypes" | "commercialTypes"> | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/home-search-options", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<HomeSearchOptions>) : Promise.reject(new Error("Could not load property types."))))
      .then((data) => { if (!cancelled) setOptions(data); })
      .catch((error) => console.error("Property types could not be loaded", error));
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PROPERTY_CATEGORIES.map((category) => {
        const items = options
          ? options[CATEGORY_GROUPS[category]]
          : CATEGORY_TYPES[category].map((value) => ({ value, label: value }));
        const extra = items.length - MAX_TYPES_SHOWN;
        const href = `/properties?category=${category}`;
        const pill = "rounded-full bg-background px-4 py-0.5 text-sm text-foreground transition-colors hover:bg-primary hover:text-primary-foreground";
        return (
          <div key={category} className="flex gap-5 rounded-[2rem] bg-cream p-3" data-reveal>
            <Link href={href} aria-label={`Browse ${CATEGORY_LABELS[category]} properties`} className="shrink-0">
              <img src={CATEGORY_IMAGES[category]} alt={CATEGORY_LABELS[category]} loading="lazy" className="h-32 w-32 rounded-[1.5rem] object-cover md:h-40 md:w-40" />
            </Link>
            <div className="flex-1 py-3 pr-3">
              <Link href={href} className="group flex items-center justify-between gap-3 text-xl font-medium">
                {CATEGORY_LABELS[category]}
                <ArrowUpRight className="h-5 w-5 text-primary opacity-60 transition-opacity group-hover:opacity-100" />
              </Link>
              {items.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {items.slice(0, MAX_TYPES_SHOWN).map((item) => (
                    <Link key={item.value} href={`${href}&type=${encodeURIComponent(item.value)}`} className={pill}>{item.label}</Link>
                  ))}
                  {extra > 0 && <Link href={href} className={`${pill} text-primary`}>+{extra} more</Link>}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Why Najm: green intro + stats, cream service pillars, white features + team. Intro, stats and promises are managed in Admin → Why Najm / Promises. */
export function WhyNajm() {
  const [s, setS] = useState<WhyNajmSettingsData | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/why-najm", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load Why Najm.");
        return response.json() as Promise<WhyNajmSettingsData>;
      })
      .then((data) => { if (!cancelled) setS(data); })
      .catch((error) => {
        console.error("Why Najm could not be loaded", error);
        if (!cancelled) setS(DEFAULT_WHY_NAJM);
      });
    return () => { cancelled = true; };
  }, []);

  // Hold the space until the admin's content arrives, so default text never flashes first.
  if (!s) return <section id="why-najm" aria-hidden className="min-h-[70vh]" />;

  return (
    <section id="why-najm" className="scroll-mt-24">
      <div className="bg-primary px-6 py-24 text-primary-foreground">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
            <h2 className="display-lg" data-reveal>
              {s.headingAccent && <><span className="fancy !text-primary-foreground">{s.headingAccent}</span>{" "}</>}{s.heading}
            </h2>
            {s.intro && <p className="text-xl opacity-80" data-reveal>{s.intro}</p>}
          </div>
          {s.stats.length > 0 && (
            <div className="mt-16 flex justify-between gap-6 overflow-x-auto md:mt-20 md:gap-12" aria-label="Najm stats">
              {s.stats.map((stat, i) => (
                <div key={`${stat.label}-${i}`} data-reveal>
                  {/* <p className="display-lg">{stat.value}</p> */}
                  <p className="whitespace-nowrap text-[clamp(1.75rem,3.2vw,3rem)] font-medium leading-none tracking-tight">{stat.value}</p>
                  <p className="mt-3 text-lg opacity-75">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {s.pillars.length > 0 && (
        <div className="bg-cream px-6 py-24">
          <div className="mx-auto max-w-[1440px]">
            {s.pillarsTitle && (
              <h3 className="display-md max-w-2xl" data-reveal><AccentTitle title={s.pillarsTitle} accent={s.pillarsAccent} /></h3>
            )}
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {s.pillars.map((p, i) => {
                const Icon = WHY_NAJM_ICONS[p.icon] ?? WHY_NAJM_ICONS.BadgeCheck;
                return (
                  <div key={`${p.title}-${i}`} className="rounded-[2rem] bg-background p-8 transition-transform duration-500 hover:-translate-y-1" data-reveal>
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icon className="h-6 w-6" /></span>
                    <h4 className="mt-10 text-2xl font-medium tracking-tight">{p.title}</h4>
                    {p.description && <p className="mt-3 text-base text-muted-foreground">{p.description}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* <div className="bg-background px-6 py-12">
        <div className="mx-auto max-w-[1440px]">
          <PropertyTypeCards />

          <div className="mt-12 flex flex-wrap items-end justify-between gap-6">
            <h3 className="display-md" data-reveal>The <span className="fancy">people</span> behind Najm</h3>
            <Link href="/about" className="flex items-center gap-2 text-lg text-primary hover:opacity-70" data-reveal>Meet the full team <ArrowUpRight className="h-5 w-5" /></Link>
          </div>
          <div className="mt-10">
            <TeamMembers />
          </div>
        </div>
      </div> */}
    </section>
  );
}
