"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  ChartNoAxesCombined,
  Compass,
  FileCheck2,
  Handshake,
  Home,
  Landmark,
  MapPinned,
  ShieldCheck,
  Sparkles,
  WalletCards,
} from "lucide-react";
import { TeamMembers } from "@/components/site/TeamMembers";
import type { AboutSection } from "@/lib/about-sections";
import { useReveal } from "@/components/site/motion";

const iconSet = [MapPinned, ShieldCheck, Building2, ChartNoAxesCombined, WalletCards, Landmark];
const expertiseIcons = [Compass, Home, Sparkles, ChartNoAxesCombined, MapPinned, FileCheck2];

function RichCopy({ text, className = "" }: { text: string; className?: string }) {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) =>
      paragraph
        .replace(/[\t ]*\n[\t ]*/g, " ")
        .replace(/\s{2,}/g, " ")
        .trim(),
    )
    .filter(Boolean);
  return (
    <div className={`w-full space-y-4 leading-relaxed ${className}`}>
      {paragraphs.map((paragraph, index) => (
        <p key={`${index}-${paragraph.slice(0, 12)}`}>{paragraph}</p>
      ))}
    </div>
  );
}

function SectionHeading({ section, light = false }: { section: AboutSection; light?: boolean }) {
  const showEyebrow = section.type !== "VISION_MISSION" && section.type !== "VALUES";
  return (
    <div className="w-full" data-reveal>
      {showEyebrow && (
        <p
          className={`mb-4 text-xs font-semibold uppercase tracking-[0.24em] ${light ? "text-white/55" : "text-primary"}`}
        >
          {section.type.replaceAll("_", " ")}
        </p>
      )}
      <h2
        className={`${section.type === "INTRO" ? "display-xl" : "display-lg"} ${light ? "text-white" : ""}`}
      >
        {section.title}
      </h2>
      {section.type !== "CHAIRMAN" && section.type !== "INTRO" && section.description && (
        <RichCopy
          text={section.description}
          className={`mt-5 text-lg ${light ? "text-white/70" : "text-muted-foreground"}`}
        />
      )}
    </div>
  );
}

function Photo({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className="flex h-full min-h-64 items-center justify-center bg-cream p-8 text-center text-muted-foreground">
      <div>
        <Home className="mx-auto mb-3 h-8 w-8 opacity-50" />
        <p>Upload an approved image in About admin</p>
      </div>
    </div>
  );
}

function ActionLink({ section, light = false }: { section: AboutSection; light?: boolean }) {
  if (!section.buttonLabel || !section.buttonDestination) return null;
  return (
    <Link
      href={section.buttonDestination}
      className={`mt-8 inline-flex items-center gap-3 rounded-full px-6 py-3.5 text-sm font-medium transition-transform hover:-translate-y-0.5 ${light ? "bg-white text-ink" : "bg-ink text-ink-foreground"}`}
    >
      {section.buttonLabel}
      <ArrowUpRight className="h-4 w-4" />
    </Link>
  );
}

function AboutSectionView({ section }: { section: AboutSection }) {
  switch (section.type) {
    case "INTRO":
      return (
        <section className="grid items-center gap-9 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="order-2 lg:order-1" data-reveal>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
              About Najm Estates
            </p>
            <h1 className="display-lg">{section.title}</h1>
            <RichCopy text={section.description} className="mt-7 text-xl text-muted-foreground" />
          </div>
          <div
            className="order-1 aspect-[4/3] overflow-hidden rounded-[2rem] bg-cream lg:order-2 lg:aspect-[5/6]"
            data-reveal
          >
            <Photo src={section.image} alt={section.imageAlt || section.title} />
          </div>
        </section>
      );
    case "CHAIRMAN":
      return (
        <section
          className="grid overflow-hidden rounded-[2rem] bg-cream lg:grid-cols-[0.8fr_1.2fr]"
          id="chairman"
        >
          <div className="min-h-[380px] lg:min-h-[620px]" data-reveal>
            <Photo src={section.image} alt={section.imageAlt || "Chairman portrait"} />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-16" data-reveal>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
              Chairman’s Message
            </p>
            <h2 className="display-lg">{section.title}</h2>
            <RichCopy
              text={section.description}
              className="mt-6 w-full text-base text-muted-foreground sm:text-lg"
            />
          </div>
        </section>
      );
    case "PHILOSOPHY":
      return (
        <section
          className="rounded-[2rem] bg-[#183b32] px-6 py-12 text-white sm:px-10 sm:py-16 lg:px-16 lg:py-20"
          id="philosophy"
        >
          <SectionHeading section={section} light />
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-white/15 md:grid-cols-3">
            {section.items.map((item, index) => (
              <article key={item.title} className="bg-[#183b32] p-7 sm:p-9" data-reveal>
                <span className="text-sm text-white/45">0{index + 1}</span>
                <h3 className="mt-8 text-2xl font-medium">{item.title}</h3>
                <p className="mt-4 leading-relaxed text-white/65">{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      );
    case "SELECTION":
      return (
        <section id="selection">
          <SectionHeading section={section} />
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {section.items.map((item, index) => {
              const Icon = iconSet[index % iconSet.length]!;
              return (
                <article
                  key={item.title}
                  className="group min-h-52 rounded-2xl border border-border/70 p-6 transition-colors hover:border-primary/40 hover:bg-cream/60"
                  data-reveal
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" strokeWidth={1.5} />
                  </div>
                  <h3 className="mt-8 text-xl font-medium">{item.title}</h3>
                  {item.description && (
                    <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      );
    case "EXPERTISE":
      return (
        <section className="rounded-[2rem] bg-cream px-6 py-10 sm:px-10 sm:py-14" id="expertise">
          <SectionHeading section={section} />
          <div className="mt-8 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {section.items.map((item, index) => {
              const Icon = expertiseIcons[index % expertiseIcons.length]!;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-4 border-t border-ink/10 py-5"
                  data-reveal
                >
                  <Icon className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.6} />
                  <h3 className="font-medium text-md">{item.title}</h3>
                </div>
              );
            })}
          </div>
        </section>
      );
    case "TEAM":
      return (
        <section id="team">
          <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
            <SectionHeading section={section} />
            <div className="flex justify-end" data-reveal>
              <ArrowDownRight className="h-12 w-12 shrink-0 text-primary" strokeWidth={1} />
            </div>
          </div>
          <div
            className="mt-9 aspect-[16/6] max-h-[560px] overflow-hidden rounded-[2rem] bg-cream"
            data-reveal
          >
            <Photo src={section.image} alt={section.imageAlt || "Najm Estates professional team"} />
          </div>
          <div className="mt-10">
            <TeamMembers />
          </div>
          {/* <RichCopy text={section.description} className="mt-8 w-full text-muted-foreground" /> */}
        </section>
      );
    case "COMMITMENT":
      return (
        <section id="commitment">
          <SectionHeading section={section} />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {section.items.map((item, index) => (
              <article
                key={item.title}
                className="relative rounded-[1.5rem] bg-cream p-7 sm:p-9"
                data-reveal
              >
                <span className="text-xs uppercase tracking-[0.2em] text-primary">
                  Stage 0{index + 1}
                </span>
                <h3 className="mt-7 text-2xl font-medium">{item.title}</h3>
                <p className="mt-4 leading-relaxed text-muted-foreground">{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      );
    case "VISION_MISSION":
      return (
        <section id="vision-mission">
          <SectionHeading section={section} />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {section.items.map((item, index) => (
              <article
                key={item.title}
                className={`rounded-[1.5rem] p-7 sm:p-10 ${index === 0 ? "bg-primary text-primary-foreground" : "bg-cream"}`}
                data-reveal
              >
                <p className="text-xs uppercase tracking-[0.2em] opacity-60">Najm Estates</p>
                <h3 className="display-md mt-5">{item.title}</h3>
                <p className="mt-5 text-lg leading-relaxed opacity-80">{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      );
    case "VALUES":
      return (
        <section className="py-2" id="values">
          <SectionHeading section={section} />
          <div className="mt-8 divide-y divide-border border-y border-border">
            {section.items.map((item, index) => (
              <article
                key={item.title}
                className="grid gap-2 py-5 sm:grid-cols-[60px_0.8fr_1.2fr] sm:items-baseline sm:py-7"
                data-reveal
              >
                <span className="text-xs text-primary">0{index + 1}</span>
                <h3 className="text-xl font-medium sm:text-2xl">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      );
    case "CLOSING":
      return (
        <section
          className="relative isolate min-h-[430px] overflow-hidden rounded-[2rem] bg-ink text-white sm:min-h-[520px]"
          id="about-contact"
        >
          <div className="absolute inset-0 -z-20">
            <Photo src={section.image} alt={section.imageAlt || "Najm Estates architecture"} />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/95 via-ink/75 to-ink/20" />
          <div
            className="flex min-h-[430px] w-full flex-col items-start justify-center p-7 sm:min-h-[520px] sm:p-12 lg:p-16"
            data-reveal
          >
            <h2 className="display-lg">{section.title}</h2>
            <RichCopy text={section.description} className="mt-5 text-lg text-white/75" />
            <ActionLink section={section} light />
          </div>
        </section>
      );
  }
}

export function AboutPageSections() {
  const [sections, setSections] = useState<AboutSection[]>([]);
  const [loaded, setLoaded] = useState(false);
  useReveal([sections]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/about/sections", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load About sections.");
        return response.json() as Promise<AboutSection[]>;
      })
      .then((items) => {
        if (!cancelled) setSections(items);
      })
      .catch(() => {
        if (!cancelled) setSections([]);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded)
    return (
      <div className="space-y-8" aria-label="Loading About sections">
        <div className="h-20 max-w-4xl animate-pulse rounded-xl bg-cream" />
        <div className="h-7 max-w-2xl animate-pulse rounded-xl bg-cream" />
        <div className="aspect-[16/8] animate-pulse rounded-[2rem] bg-cream" />
      </div>
    );
  if (sections.length === 0)
    return (
      <div className="py-16 text-muted-foreground">About content is temporarily unavailable.</div>
    );

  return (
    <div className="space-y-20 md:space-y-28">
      {[...sections]
        .sort((a, b) => a.order - b.order)
        .map((section) => (
          <AboutSectionView key={section.id} section={section} />
        ))}
    </div>
  );
}
