"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  Languages,
  MapPin,
  MessageCircle,
  Phone,
  UserRound,
  Video,
} from "lucide-react";
import { useReveal } from "@/components/site/motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AssignedListing = { id: string; title: string; slug: string; city: string };
type Agent = {
  id: string;
  name: string;
  role: string;
  phone: string;
  whatsapp: string | null;
  experienceYears: number;
  verified: boolean;
  address: string;
  languages: string[];
  specialization: string;
  markets: string[];
  qualifications: string[];
  description: string | null;
  image: string | null;
  isLeadership: boolean;
  sortOrder: number;
  listings: AssignedListing[];
};

const STANDARDS = [
  {
    title: "Knowledge Before Advice",
    description: "Continuous training and a thorough understanding of the markets we serve.",
  },
  {
    title: "Analysis Before Recommendation",
    description: "Property recommendations guided by research, value and suitability.",
  },
  {
    title: "Clients Before Transactions",
    description: "Your requirements and long-term objectives remain central to our approach.",
  },
  {
    title: "Relationships Beyond Ownership",
    description: "Responsive communication and continued support beyond the purchase.",
  },
];

function phoneLink(phone: string) {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}
function whatsappLink(number: string, text = "") {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "";
}

function ProfileCard({ agent, onView }: { agent: Agent; onView: (agent: Agent) => void }) {
  const whatsApp = agent.whatsapp || "";
  const meetingMessage = `Hello, I would like to arrange an online meeting with ${agent.name}.`;
  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-border/70 bg-background p-3 shadow-sm"
      data-reveal
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.1rem] bg-[#e8eee8]">
        {agent.image ? (
          <img
            src={agent.image}
            alt={agent.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-[#a9bbb0]">
            <UserRound className="h-16 w-16" />
            <span className="mt-2 text-xs text-muted-foreground">Portrait not added</span>
          </div>
        )}
        {agent.verified && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-3 py-1.5 text-xs font-medium text-primary">
            <BadgeCheck className="h-4 w-4" />
            Verified
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="text-xl font-medium">{agent.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{agent.role}</p>
        <div className="mt-3 min-h-[6.5rem] space-y-2 text-sm">
          {agent.specialization && (
            <p>
              <span className="text-muted-foreground">Specialization</span>
              <span className="mt-0.5 block font-medium">{agent.specialization}</span>
            </p>
          )}
          {agent.markets.length > 0 && (
            <p>
              <span className="text-muted-foreground">Markets covered</span>
              <span className="mt-0.5 block font-medium">{agent.markets.join(", ")}</span>
            </p>
          )}
          {agent.languages.length > 0 && (
            <p className="flex gap-2">
              <Languages className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                <span className="text-muted-foreground">Languages</span>
                <span className="mt-0.5 block font-medium">{agent.languages.join(", ")}</span>
              </span>
            </p>
          )}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
          {whatsApp ? (
            <a
              href={whatsappLink(whatsApp)}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream px-2 py-3 text-xs font-medium hover:bg-primary/10"
            >
              <MessageCircle className="h-4 w-4 text-primary" />
              WhatsApp
            </a>
          ) : (
            <span className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream/50 px-2 py-3 text-xs text-muted-foreground">
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </span>
          )}
          {agent.phone ? (
            <a
              href={phoneLink(agent.phone)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream px-2 py-3 text-xs font-medium hover:bg-primary/10"
            >
              <Phone className="h-4 w-4 text-primary" />
              Call
            </a>
          ) : (
            <span className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream/50 px-2 py-3 text-xs text-muted-foreground">
              <Phone className="h-4 w-4" />
              Call
            </span>
          )}
          {/* {whatsApp ? (
            <a
              href={whatsappLink(whatsApp, meetingMessage)}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream px-2 py-3 text-xs font-medium hover:bg-primary/10"
            >
              <Video className="h-4 w-4 text-primary" />
              Meeting
            </a>
          ) : (
            <span className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream/50 px-2 py-3 text-xs text-muted-foreground">
              <Video className="h-4 w-4" />
              Meeting
            </span>
          )} */}
        </div>
        <button
          type="button"
          onClick={() => onView(agent)}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-ink"
        >
          View Profile <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<Agent | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/agents", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load team profiles.");
        return response.json() as Promise<Agent[]>;
      })
      .then((rows) => {
        if (active && Array.isArray(rows))
          setAgents(
            rows.map((agent) => ({
              ...agent,
              languages: agent.languages ?? [],
              markets: agent.markets ?? [],
              qualifications: agent.qualifications ?? [],
              listings: agent.listings ?? [],
            })),
          );
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const leadership = useMemo(() => agents.filter((agent) => agent.isLeadership), [agents]);
  const advisors = useMemo(() => agents.filter((agent) => !agent.isLeadership), [agents]);
  useReveal([agents.length, loading]);

  return (
    <main className="px-4 pb-20 pt-28 md:px-6 md:pt-32">
      <div className="mx-auto max-w-[1180px]">
        <header
          className="rounded-[1.75rem] bg-[#183B32] px-6 py-16 text-center sm:px-12 sm:py-[4.75rem] text-white"
          data-reveal
        >
          <h1 className="mx-auto max-w-5xl text-3xl font-medium leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            The People Behind Your Property Journey.
          </h1>

          <p className="mx-auto mt-6 max-w-3xl text-base font-medium leading-relaxed text-[#c0bebe] sm:text-lg">
            Real estate decisions deserve more than a sales conversation. Our team combines market
            knowledge, analytical thinking and personal attention to help you discover opportunities
            that align with your ambitions.
          </p>

          <p className="mt-6 text-base font-semibold text-white sm:text-lg">
            Professional expertise. Personal commitment.
          </p>
        </header>

        {loading && (
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-2xl bg-cream" />
            <div className="h-80 animate-pulse rounded-2xl bg-cream" />
          </div>
        )}
        {error && (
          <p className="mt-10 rounded-2xl bg-cream p-6 text-muted-foreground">
            Team profiles are temporarily unavailable. Please try again later.
          </p>
        )}
        {!loading && !error && agents.length === 0 && (
          <p className="mt-10 rounded-2xl bg-cream p-8 text-center text-muted-foreground">
            Team profiles will appear here when confirmed profiles are added.
          </p>
        )}

        {!loading && !error && leadership.length > 0 && (
          <section className="mt-14" aria-labelledby="leadership-title">
            <div className="mb-6 w-full">
              <h2 id="leadership-title" className="text-2xl font-medium sm:text-3xl">
                Leadership Team
              </h2>
              <p className="mt-2 font-medium text-primary">
                Setting the direction. Defining the standards.
              </p>
              <p className="mt-3 text-muted-foreground">
                Our leadership is driven by a shared commitment to intelligent property acquisition,
                professional excellence and lasting client relationships.
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              {leadership.map((agent) => (
                <ProfileCard key={agent.id} agent={agent} onView={setSelected} />
              ))}
            </div>
          </section>
        )}

        {!loading && !error && advisors.length > 0 && (
          <section className="mt-14" aria-labelledby="advisors-title">
            <div className="mb-6 ">
              <h2 id="advisors-title" className="text-2xl font-medium sm:text-3xl">
                Property &amp; Investment Advisors
              </h2>
              <p className="mt-2 font-medium text-primary">
                Understanding your ambitions. Finding the right opportunities.
              </p>
              <p className="mt-3 text-muted-foreground">
                Our advisors focus on understanding your requirements, simplifying complex property
                decisions and guiding you through every stage of your acquisition journey.
              </p>
              <p className="mt-2 text-muted-foreground">
                Whether you are buying locally or from another country, our approach remains
                personal, professional and focused on your objectives.
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              {advisors.map((agent) => (
                <ProfileCard key={agent.id} agent={agent} onView={setSelected} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-14" aria-labelledby="standards-title">
          <h2 id="standards-title" className="text-2xl font-medium sm:text-3xl">
            Our Professional Standards
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {STANDARDS.map((standard) => (
              <article key={standard.title} className="rounded-2xl bg-cream p-5" data-reveal>
                <h3 className="font-semibold text-primary">{standard.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {standard.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mt-14 rounded-[1.75rem] bg-[#18523f] px-6 py-10 text-center text-white sm:px-10 sm:py-12"
          aria-labelledby="team-contact-title"
          data-reveal
        >
          <BriefcaseBusiness className="mx-auto h-6 w-6 text-white/75" />
          <h2 id="team-contact-title" className="mt-4 text-2xl font-medium sm:text-3xl">
            Good Decisions Begin With Good Conversations.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-white/75">
            Wherever you are in your property journey, our team is here to help you take the next
            step with confidence.
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-medium text-primary transition-transform hover:-translate-y-0.5"
          >
            Speak to an Advisor <ArrowUpRight className="h-4 w-4" />
          </Link>
        </section>
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto rounded-[1.75rem] border-0 bg-white p-0 shadow-2xl sm:overflow-hidden">
          {selected && (
            <div className="grid sm:min-h-[min(620px,82vh)] sm:grid-cols-[minmax(260px,0.82fr)_1.18fr]">
              <div className="relative min-h-[260px] overflow-hidden bg-cream sm:min-h-0">
                {selected.image ? (
                  <img
                    src={selected.image}
                    alt={selected.name}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                    <UserRound className="h-16 w-16" />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent p-6 pt-24 text-white sm:hidden">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/75">
                    {selected.role}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight">{selected.name}</p>
                </div>
              </div>
              <div className="flex min-w-0 flex-col p-6 sm:p-8 lg:p-10">
                <DialogHeader className="pr-8">
                  <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-primary sm:block">
                    {selected.role}
                  </p>
                  <DialogTitle className="hidden text-3xl font-semibold tracking-tight sm:block lg:text-4xl">
                    {selected.name}
                  </DialogTitle>
                  <DialogDescription className="mt-1">
                    {selected.isLeadership ? "Leadership team" : "Property & investment advisor"}
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                  {selected.specialization && (
                    <ProfileDetail label="Specialization">{selected.specialization}</ProfileDetail>
                  )}
                  {selected.markets.length > 0 && (
                    <ProfileDetail label="Markets covered">
                      {selected.markets.join(", ")}
                    </ProfileDetail>
                  )}
                  {selected.languages.length > 0 && (
                    <ProfileDetail label="Languages spoken">
                      {selected.languages.join(", ")}
                    </ProfileDetail>
                  )}
                  {selected.qualifications.length > 0 && (
                    <ProfileDetail label="Qualifications">
                      {selected.qualifications.join(" · ")}
                    </ProfileDetail>
                  )}
                  <ProfileDetail label="Verified experience">
                    {selected.verified
                      ? `${selected.experienceYears} ${selected.experienceYears === 1 ? "year" : "years"}`
                      : "Pending confirmation"}
                  </ProfileDetail>
                  <div className="sm:col-span-2">
                    <ProfileDetail label="Biography">
                      {selected.description || "Biography not added."}
                    </ProfileDetail>
                  </div>
                  {selected.listings.length > 0 && (
                    <div className="sm:col-span-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        Assigned properties
                      </p>
                      <ul className="mt-2 space-y-2">
                        {selected.listings.map((listing) => (
                          <li key={listing.id}>
                            <Link
                              href={`/properties/${listing.slug}`}
                              className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
                            >
                              {listing.title}
                              {listing.city ? ` · ${listing.city}` : ""}
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="mt-auto flex flex-wrap gap-3 border-t border-border/60 pt-5 sm:pt-6">
                  {selected.whatsapp && (
                    <a
                      href={whatsappLink(selected.whatsapp)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-cream px-5 text-sm font-medium transition-colors hover:bg-primary hover:text-white"
                    >
                      <MessageCircle className="h-4 w-4 text-primary" />
                      WhatsApp
                    </a>
                  )}
                  {selected.phone && (
                    <a
                      href={phoneLink(selected.phone)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-cream px-5 text-sm font-medium transition-colors hover:bg-primary hover:text-white"
                    >
                      <Phone className="h-4 w-4 text-primary" />
                      Call
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

function ProfileDetail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/60 bg-cream/45 p-3.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1.5 leading-relaxed text-foreground">{children}</p>
    </div>
  );
}
