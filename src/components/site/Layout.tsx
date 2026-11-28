"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_CONTACT_SETTINGS, type ContactOffice } from "@/lib/contact-settings";
import { showRouteLoading } from "@/components/site/PageTransition";
import { CATEGORY_GROUPS, type HomeSearchOptions } from "@/lib/home-search-options";
import { CATEGORY_TYPES, type PropertyCategoryKey } from "@/lib/property-categories";

export function SmoothScroll() {
  useEffect(() => {
    let cancelled = false;
    let lenis: import("lenis").default | undefined;
    let tick: ((t: number) => void) | undefined;
    let gsapRef: typeof import("gsap").gsap | undefined;
    (async () => {
      const [lenisModule, gsapModule, scrollTriggerModule] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      const Lenis = lenisModule.default;
      const { gsap } = gsapModule;
      const { ScrollTrigger } = scrollTriggerModule;
      gsap.registerPlugin(ScrollTrigger);
      gsapRef = gsap;
      const l = new Lenis({ duration: 0.8, smoothWheel: true });
      lenis = l;
      (window as unknown as { __lenis?: unknown }).__lenis = l;
      l.on("scroll", ScrollTrigger.update);
      tick = (t: number) => lenis?.raf(t * 1000);
      gsap.ticker.add(tick);
    })().catch((error) => console.error("Smooth scrolling could not be initialized", error));
    return () => {
      cancelled = true;
      if (tick && gsapRef) gsapRef.ticker.remove(tick);
      lenis?.destroy();
      const scrollState = window as unknown as { __lenis?: unknown };
      if (scrollState.__lenis === lenis) delete scrollState.__lenis;
    };
  }, []);
  return null;
}

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [buyRentMenu, setBuyRentMenu] = useState<"buy" | "rent" | null>(null);
  const [activePropertyCategory, setActivePropertyCategory] = useState<PropertyCategoryKey | null>(null);
  const [propertyTypes, setPropertyTypes] = useState<HomeSearchOptions | null>(null);
  const [scrolled, setScrolled] = useState(() => pathname !== "/");
  useEffect(() => {
    const on = () => setScrolled(pathname !== "/" || window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [pathname]);
  useEffect(() => {
    let active = true;
    fetch("/api/home-search-options", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<HomeSearchOptions> : Promise.reject())
      .then((options) => { if (active) setPropertyTypes(options); })
      .catch(() => { /* Keep the menu available with built-in options if the request fails. */ });
    return () => { active = false; };
  }, []);
  const navigateWithLoader = (href: string) => {
    setOpen(false);
    setBuyRentMenu(null);
    if (href === pathname) return;
    showRouteLoading();
    window.requestAnimationFrame(() => router.push(href));
  };
  const navigateToTransaction = (transaction: "buy" | "rent", category?: PropertyCategoryKey, type?: string) => {
    const params = new URLSearchParams({ transaction });
    if (category) params.set("category", category);
    if (type) params.set("type", type);
    navigateWithLoader(`/properties?${params.toString()}`);
  };
  const categoryTypes = (category: PropertyCategoryKey) => propertyTypes?.[CATEGORY_GROUPS[category]] ?? CATEGORY_TYPES[category].map((value) => ({ value, label: value }));
  const link = `rounded-full px-4 py-2 text-sm transition-colors hover:bg-background/60 ${scrolled ? "text-foreground" : "text-white"}`;
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <nav className={`relative mx-auto flex max-w-full items-center justify-between rounded-md py-2 pl-6 pr-2 transition-colors duration-500 ${scrolled ? "bg-background/50 shadow-sm backdrop-blur-xl" : "bg-transparent"}`}>
        <Link href="/" onClick={(event) => { event.preventDefault(); navigateWithLoader("/"); }} className={`relative z-10 flex items-baseline text-lg font-medium tracking-tight ${scrolled ? "text-foreground" : "text-white"}`}>
          <span className={`font-display text-2xl ${scrolled ? "text-primary" : "text-primary"}`}>Najm</span>&nbsp;Estate
        </Link>
        <div className="relative z-10 hidden items-center gap-1 md:flex">
          <Link href="/" onClick={(event) => { event.preventDefault(); navigateWithLoader("/"); }} className={`${link} ${pathname === "/" ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>Home</Link>
          <Link href="/properties" onClick={(event) => { event.preventDefault(); navigateWithLoader("/properties"); }} className={`${link} ${pathname.startsWith("/properties") ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>Properties</Link>
          {(["buy", "rent"] as const).map((transaction) => (
            <div
              key={transaction}
              className="relative"
              onMouseEnter={() => { setBuyRentMenu(transaction); setActivePropertyCategory(null); }}
              onMouseLeave={() => { setBuyRentMenu(null); setActivePropertyCategory(null); }}
            >
              <button
                type="button"
                onClick={() => navigateToTransaction(transaction)}
                onFocus={() => setBuyRentMenu(transaction)}
                className={`${link} inline-flex items-center gap-1.5`}
                aria-haspopup="true"
                aria-expanded={buyRentMenu === transaction}
              >
                {transaction === "buy" ? "Buy" : "Rent"}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${buyRentMenu === transaction ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              {buyRentMenu === transaction && (
                <div className="absolute left-0 top-full z-[70] flex min-w-[220px] items-start" onMouseEnter={() => setBuyRentMenu(transaction)}>
                  <div className="rounded-2xl border border-border/70 bg-background/95 p-2 shadow-xl backdrop-blur-xl">
                    {(["residential", "commercial"] as const).map((category) => (
                      <button
                        key={category}
                        type="button"
                        onMouseEnter={() => setActivePropertyCategory(category)}
                        onFocus={() => setActivePropertyCategory(category)}
                        onClick={() => setActivePropertyCategory(category)}
                        className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm capitalize transition-colors ${activePropertyCategory === category ? "bg-primary/10 text-primary" : "hover:bg-cream"}`}
                      >
                        {category}<span className="ml-1" aria-hidden="true">›</span>
                      </button>
                    ))}
                  </div>
                  {activePropertyCategory && (
                    <div className="ml-2 max-h-72 min-w-[230px] overflow-y-auto rounded-2xl border border-border/70 bg-background/95 p-2 shadow-xl backdrop-blur-xl">
                      {categoryTypes(activePropertyCategory).length ? categoryTypes(activePropertyCategory).map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => navigateToTransaction(transaction, activePropertyCategory, option.value)}
                          className="block w-full rounded-xl px-4 py-3 text-left text-sm transition-colors hover:bg-primary/10 hover:text-primary"
                        >
                          {option.label}
                        </button>
                      )) : <p className="px-4 py-3 text-sm text-muted-foreground">Loading property types…</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {/* <a href="/#vault" className={link}>Invest</a> */}
          {/* <a href="/#projects" className={link}>Giga Projects</a> */}
          <Link href="/destinations" onClick={(event) => { event.preventDefault(); navigateWithLoader("/destinations"); }} className={`${link} ${pathname === "/destinations" ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>Destinations</Link>
          <Link href="/knowledge" onClick={(event) => { event.preventDefault(); navigateWithLoader("/knowledge"); }} className={`${link} ${pathname === "/knowledge" ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>Knowledge Hub</Link>
          <Link href="/agents" onClick={(event) => { event.preventDefault(); navigateWithLoader("/agents"); }} className={`${link} ${pathname.startsWith("/agents") ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>Agents</Link>
          <Link href="/about" onClick={(event) => { event.preventDefault(); navigateWithLoader("/about"); }} className={`${link} ${pathname === "/about" ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>About</Link>
          <Link href="/contact" onClick={(event) => { event.preventDefault(); navigateWithLoader("/contact"); }} className={`${link} ${pathname === "/contact" ? (scrolled ? "bg-background/70" : "bg-white/20") : ""}`}>Contact</Link>
        </div>
        <Link href="/contact" onClick={(event) => { event.preventDefault(); navigateWithLoader("/contact"); }} className="relative z-10 hidden items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm text-ink-foreground transition-colors hover:bg-primary md:flex">
          Book a viewing <ArrowUpRight className="h-4 w-4" />
        </Link>
        <button className="relative z-10 rounded-full bg-ink p-2.5 text-ink-foreground md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>
      {open && (
        <div className="glass mx-auto mt-2 flex max-w-6xl flex-col gap-3 rounded-[1.5rem] p-6 text-lg md:hidden">
          <Link href="/" onClick={(event) => { event.preventDefault(); navigateWithLoader("/"); }}>Home</Link>
          <Link href="/properties" onClick={(event) => { event.preventDefault(); navigateWithLoader("/properties"); }}>Properties</Link>
          <div className="flex gap-3">
            <button type="button" onClick={() => navigateToTransaction("buy")} className="rounded-full bg-cream px-4 py-2">Buy</button>
            <button type="button" onClick={() => navigateToTransaction("rent")} className="rounded-full bg-cream px-4 py-2">Rent</button>
          </div>
          <a href="/#vault" onClick={() => setOpen(false)}>Invest</a>
          <Link href="/destinations" onClick={(event) => { event.preventDefault(); navigateWithLoader("/destinations"); }}>Destinations</Link>
          <Link href="/knowledge" onClick={(event) => { event.preventDefault(); navigateWithLoader("/knowledge"); }}>Knowledge Hub</Link>
          <Link href="/agents" onClick={(event) => { event.preventDefault(); navigateWithLoader("/agents"); }}>Agents</Link>
          <Link href="/about" onClick={(event) => { event.preventDefault(); navigateWithLoader("/about"); }}>About</Link>
          <Link href="/contact" onClick={(event) => { event.preventDefault(); navigateWithLoader("/contact"); }}>Contact</Link>
        </div>
      )}
    </header>
  );
}

type FooterData = {
  phone: string;
  email: string;
  office: ContactOffice | null;
  cities: string[];
};

const FOOTER_FALLBACK: FooterData = {
  phone: DEFAULT_CONTACT_SETTINGS.phone,
  email: DEFAULT_CONTACT_SETTINGS.email,
  office: DEFAULT_CONTACT_SETTINGS.offices[0] ?? null,
  cities: ["Riyadh", "Jeddah", "Dammam", "AlUla"],
};

// Stays null until loaded so stale defaults never flash.
function useFooterData() {
  const [data, setData] = useState<FooterData | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/site-footer", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: FooterData) => active && setData(d))
      .catch(() => active && setData(FOOTER_FALLBACK));
    return () => {
      active = false;
    };
  }, []);
  return data;
}

export function SubscribeSection() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? "Could not subscribe. Please try again.");
      setEmail("");
      toast.success("Subscribed — welcome to Najm.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not subscribe. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="px-3 pb-10 pt-24" aria-labelledby="subscribe-heading">
      <div className="grid gap-8 rounded-[2rem] bg-cream px-6 py-12 md:grid-cols-2 md:items-center md:px-12 md:py-16">
        <div>
          <h2 id="subscribe-heading" className="display-lg">
            Get private listings <span className="fancy">first</span>
          </h2>
          <p className="mt-4 max-w-md text-lg text-muted-foreground">
            New private listings and market insights, straight to your inbox.
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex w-full max-w-xl items-center gap-2 rounded-full bg-background p-1.5 md:justify-self-end">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            aria-label="Email address"
            maxLength={254}
            className="min-w-0 flex-1 bg-transparent px-4 text-base outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-primary px-6 py-3 text-sm text-primary-foreground transition-colors hover:bg-ink disabled:opacity-60"
          >
            {busy ? "Subscribing…" : "Subscribe"}
          </button>
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  const data = useFooterData();

  const explore = [
    { label: "Home", href: "/" },
    { label: "Properties", href: "/properties" },
    { label: "Investment Vault", href: "/#vault" },
    { label: "Giga Projects", href: "/#projects" },
    { label: "Knowledge Hub", href: "/knowledge" },
    { label: "Find an agent", href: "/agents" },
  ];
  const company = [
    { label: "About us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const linkCls = "group inline-flex items-center gap-2 text-ink-foreground/80 transition-colors hover:text-ink-foreground";
  const dot = <span className="h-1.5 w-0 rounded-full bg-primary transition-all duration-300 group-hover:w-3" />;

  const officeCity = data?.office?.city.replace(/\s*\(.*?\)\s*/g, " ").trim();
  const officeLine = data?.office
    ? [data.office.address, officeCity].filter(Boolean).join(", ")
    : "";

  return (
    <footer className="px-3 pb-3">
      <div className="overflow-hidden rounded-[2rem] bg-ink text-ink-foreground">
        {/* CTA band */}
        <div className="grid gap-8 bg-primary px-6 py-14 text-primary-foreground md:grid-cols-[1.4fr_1fr] md:items-end md:px-12">
          <h2 className="display-lg max-w-2xl">Find the address that <span className="fancy !text-primary-foreground">defines</span> you.</h2>
          <div className="flex flex-col gap-4 md:items-end">
            <p className="max-w-sm text-primary-foreground/80 md:text-right">Speak to an advisor today — private viewings across Riyadh, Jeddah and beyond.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/contact" className="rounded-full bg-primary-foreground px-6 py-3 text-sm font-medium text-primary transition-transform hover:-translate-y-0.5">Book a consultation</Link>
              <Link href="/properties" className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-ink-foreground transition-transform hover:-translate-y-0.5">Browse homes</Link>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-6 pt-16 md:px-12">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
            <div>
              <Link href="/" className="text-3xl font-semibold tracking-tight">Najm<span className="fancy !text-primary"> Estate</span></Link>
              <p className="mt-4 max-w-sm text-ink-foreground/60">Curated residences and investment opportunities across the Kingdom.</p>
              {data && (data.phone || data.email) && (
                <div className="mt-8 grid max-w-md grid-cols-2 gap-4 text-sm">
                  {data.phone && (
                    <a href={`tel:${data.phone.replace(/[^\d+]/g, "")}`} className="rounded-2xl bg-ink-foreground/5 p-4 transition-colors hover:bg-ink-foreground/10"><span className="block text-ink-foreground/50">Call</span>{data.phone}</a>
                  )}
                  {data.email && (
                    <a href={`mailto:${data.email}`} className="min-w-0 break-words rounded-2xl bg-ink-foreground/5 p-4 transition-colors hover:bg-ink-foreground/10"><span className="block text-ink-foreground/50">Email</span>{data.email}</a>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
              <div className="flex flex-col gap-3.5">
                <p className="mb-1 text-ink-foreground/45">Explore</p>
                {explore.map((l) => <Link key={l.label} href={l.href} className={linkCls}>{dot}{l.label}</Link>)}
              </div>
              <div className="flex flex-col gap-3.5">
                <p className="mb-1 text-ink-foreground/45">Company</p>
                {company.map((l) => <Link key={l.label} href={l.href} className={linkCls}>{dot}{l.label}</Link>)}
              </div>
              {data && data.cities.length > 0 && (
                <div className="flex flex-col gap-3.5">
                  <p className="mb-1 text-ink-foreground/45">Cities</p>
                  {data.cities.map((c) => (
                    <Link key={c} href={`/properties?city=${encodeURIComponent(c)}`} className={linkCls}>{dot}{c}</Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 bg-ink py-6 text-sm text-ink-foreground/50" style={{ boxShadow: "0 -1px 0 0 color-mix(in oklab, var(--ink-foreground) 10%, transparent)" }}>
            <p>© {new Date().getFullYear()} Najm Estate · Licensed by REGA{officeLine ? ` · ${officeLine}` : ""}</p>
            <div className="flex gap-2">
              {["Instagram", "LinkedIn", "X"].map((s) => (
                <a key={s} href="#" className="rounded-full bg-ink-foreground/5 px-4 py-2 transition-colors hover:bg-primary hover:text-primary-foreground">{s}</a>
              ))}
            </div>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="rounded-full bg-ink-foreground/5 px-4 py-2 transition-colors hover:bg-ink-foreground hover:text-ink">Back to top ↑</button>
          </div>
        </div>
        <p className="pointer-events-none -mb-[0.22em] select-none text-center leading-none" style={{ fontSize: "clamp(5rem, 19vw, 18rem)" }}>
          <span className="fancy !text-primary">Najm</span>
        </p>
      </div>
    </footer>
  );
}
export function SectionTitle({ word, rest, eyebrow, className = "" }: { word: string; rest: string; eyebrow?: string; className?: string }) {
  return (
    <div className={className} data-reveal>
      {eyebrow && <p className="mb-3 text-sm text-muted-foreground">{eyebrow}</p>}
      <h2 className="display-lg">
        <span className="fancy">{word}</span>{rest}
      </h2>
    </div>
  );
}
