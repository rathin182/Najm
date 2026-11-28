"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, BriefcaseBusiness, MapPin, Search, Star } from "lucide-react";
import { useReveal } from "@/components/site/motion";

type Agent = {
  id: string;
  name: string;
  role: string;
  experienceYears: number;
  review: number | null;
  verified: boolean;
  address: string;
  languages: string[];
  description: string | null;
  image: string | null;
  listingCount: number;
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All roles");
  const [location, setLocation] = useState("All locations");
  const [language, setLanguage] = useState("All languages");

  useEffect(() => {
    let active = true;
    fetch("/api/agents", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load agent profiles.");
        return response.json() as Promise<Agent[]>;
      })
      .then((rows) => { if (active && Array.isArray(rows)) setAgents(rows.map((agent) => ({ ...agent, languages: agent.languages ?? [] }))); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const roles = useMemo(() => ["All roles", ...Array.from(new Set(agents.map((agent) => agent.role).filter(Boolean))).sort()], [agents]);
  const locations = useMemo(() => ["All locations", ...Array.from(new Set(agents.map((agent) => agent.address.split(",").at(-1)?.trim()).filter((value): value is string => Boolean(value)))).sort()], [agents]);
  const languages = useMemo(() => ["All languages", ...Array.from(new Set(agents.flatMap((agent) => agent.languages))).sort()], [agents]);
  const filtered = agents.filter((agent) => {
    const text = `${agent.name} ${agent.role} ${agent.address} ${agent.description ?? ""} ${agent.languages.join(" ")}`.toLowerCase();
    const agentLocation = agent.address.split(",").at(-1)?.trim();
    return text.includes(query.trim().toLowerCase()) && (role === "All roles" || agent.role === role) && (location === "All locations" || agentLocation === location) && (language === "All languages" || agent.languages.includes(language));
  });
  useReveal([filtered.length]);

  return (
    <main className="min-h-screen px-4 pb-24 pt-32 md:px-6">
      <div className="mx-auto max-w-[1400px]">
        <p className="mb-3 text-sm text-muted-foreground">Najm Estate advisors</p>
        <h1 className="display-xl"><span className="fancy">Find your</span> agent</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">Meet our property specialists and find the right advisor for your search.</p>

        <div className="mt-10 grid gap-3 rounded-[1.5rem] bg-cream p-4 md:grid-cols-[minmax(220px,1fr)_repeat(3,minmax(160px,220px))] md:p-5">
          <label className="flex items-center gap-3 rounded-full bg-background px-5 py-3.5">
            <Search className="h-4 w-4 shrink-0 text-primary" />
            <span className="sr-only">Search agents</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, expertise or location" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          </label>
          <label className="sr-only" htmlFor="agent-role">Filter by role</label>
          <select id="agent-role" value={role} onChange={(event) => setRole(event.target.value)} className="rounded-full border-0 bg-background px-5 py-3.5 text-sm outline-none focus:ring-2 focus:ring-primary/30">{roles.map((item) => <option key={item}>{item}</option>)}</select>
          <label className="sr-only" htmlFor="agent-location">Filter by location</label>
          <select id="agent-location" value={location} onChange={(event) => setLocation(event.target.value)} className="rounded-full border-0 bg-background px-5 py-3.5 text-sm outline-none focus:ring-2 focus:ring-primary/30">{locations.map((item) => <option key={item}>{item}</option>)}</select>
          <label className="sr-only" htmlFor="agent-language">Filter by language</label>
          <select id="agent-language" value={language} onChange={(event) => setLanguage(event.target.value)} className="rounded-full border-0 bg-background px-5 py-3.5 text-sm outline-none focus:ring-2 focus:ring-primary/30">{languages.map((item) => <option key={item}>{item}</option>)}</select>
        </div>

        <div className="mt-8 flex items-center justify-between text-sm text-muted-foreground"><span>{loading ? "Loading advisors…" : `${filtered.length} ${filtered.length === 1 ? "advisor" : "advisors"}`}</span></div>
        {error && <p className="mt-8 rounded-2xl bg-cream p-6 text-muted-foreground">Agent profiles are temporarily unavailable. Please try again later.</p>}
        {!loading && !error && filtered.length === 0 && <p className="mt-8 rounded-2xl bg-cream p-8 text-muted-foreground">{agents.length ? "No agents match those filters. Try another search." : "Agent profiles will appear here once they are published."}</p>}
        {loading && <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="aspect-[4/5] animate-pulse rounded-[1.5rem] bg-cream" />)}</div>}
        {!loading && !error && filtered.length > 0 && <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((agent) => <article key={agent.id} className="group overflow-hidden rounded-[1.5rem] bg-cream" data-reveal>
            <div className="relative aspect-[4/3] overflow-hidden bg-secondary">{agent.image ? <img src={agent.image} alt={agent.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-6xl font-medium text-primary/50">{agent.name.slice(0, 1)}</div>}
              {agent.verified && <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-semibold text-emerald-900 shadow-sm"><BadgeCheck className="h-4 w-4" />Verified</span>}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate text-xl font-medium">{agent.name}</h2><p className="mt-1 text-sm text-primary">{agent.role}</p></div>{agent.review != null && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-background px-2.5 py-1 text-sm"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{agent.review.toFixed(1)}</span>}</div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0 text-primary" />{agent.address}</p>
              {agent.languages.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Languages: {agent.languages.join(", ")}</p>}
              <p className="mt-4 line-clamp-3 min-h-[4.5rem] text-sm leading-relaxed text-muted-foreground">{agent.description || "Speak with this advisor about your property search."}</p>
              <div className="mt-5 flex items-center gap-1.5 border-t border-border/70 pt-4 text-sm text-muted-foreground"><BriefcaseBusiness className="h-4 w-4 text-primary" />{agent.experienceYears} {agent.experienceYears === 1 ? "year" : "years"} experience<span className="mx-1">·</span>{agent.listingCount} active {agent.listingCount === 1 ? "listing" : "listings"}</div>
            </div>
          </article>)}
        </div>}
      </div>
    </main>
  );
}
