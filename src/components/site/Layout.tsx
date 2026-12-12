"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WhatsappLogo, WhatsappLogoIcon } from "@phosphor-icons/react";
import { ChevronDown, Menu, Phone, Video, X } from "lucide-react";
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
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [internationalOpen, setInternationalOpen] = useState(false);
  const [countries, setCountries] = useState<{ name: string; cities: string[] }[]>([]);
  const [activeInternationalCountry, setActiveInternationalCountry] = useState("");
  const [scrolled, setScrolled] = useState(() => pathname !== "/");
  const contactData = useFooterData();
  useEffect(() => {
    const on = () => setScrolled(pathname !== "/" || window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [pathname]);
  useEffect(() => {
    let active = true;
    fetch("/api/home-search-options", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{
        quickFilters?: {
          countries?: { value: string; label: string }[];
          citiesByCountry?: Record<string, { value: string; label: string }[]>;
        };
      }> : Promise.reject())
      .then((options) => {
        if (active) {
          const countryOptions = options.quickFilters?.countries ?? [];
          const citiesByCountry = options.quickFilters?.citiesByCountry ?? {};
          setCountries(countryOptions.map(({ label, value }) => ({
            name: label,
            cities: (citiesByCountry[value] ?? []).map((city) => city.label),
          })));
          setActiveInternationalCountry(countryOptions[0]?.label ?? "");
        }
      })
      .catch(() => {
        if (active) setCountries([]);
      });
    return () => {
      active = false;
    };
  }, []);
  const navigateWithLoader = (href: string) => {
    setOpen(false);
    setAdvisorOpen(false);
    setInternationalOpen(false);
    if (href === pathname) return;
    showRouteLoading();
    window.requestAnimationFrame(() => router.push(href));
  };
  const link =
    "whitespace-nowrap rounded-md px-3 py-2 text-[15px] text-foreground transition-colors hover:text-primary";
  const phone = contactData?.phone ?? "";
  const whatsapp = contactData?.whatsapp ?? "";
  const phoneHref = phone ? `tel:${phone.replace(/[^+\d]/g, "")}` : "";
  const whatsappHref = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}` : "";
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-8 pt-8">
      <nav
        className={`relative mx-auto flex items-center justify-between rounded-xl border border-border/50 py-3 pl-4 pr-2 transition-colors duration-500 sm:pl-5 ${scrolled ? "bg-background/95 shadow-sm backdrop-blur-xl" : "bg-background/90 shadow-sm backdrop-blur-xl"}`}
      >
        <Link
          href="/"
          onClick={(event) => {
            event.preventDefault();
            navigateWithLoader("/");
          }}
          className="relative z-10 flex shrink-0 items-baseline text-lg font-medium tracking-tight text-foreground"
        >
          <span className="font-display text-xl text-primary sm:text-2xl">Najm</span>&nbsp;Estates
        </Link>
        <div className="relative z-10 hidden min-w-0 items-center gap-1.5 xl:flex">
          <Link
            href="/"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/");
            }}
            className={`${link} ${pathname === "/" ? "text-primary" : ""}`}
          >
            Home
          </Link>
          <Link
            href="/properties"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/properties");
            }}
            className={`${link} ${pathname.startsWith("/properties") ? "text-primary" : ""}`}
          >
            Properties
          </Link>
          {/* <Link
            href="/#featured-projects"
            onClick={(event) => {
              event.preventDefault();
              if (pathname === "/")
                document
                  .getElementById("featured-projects")
                  ?.scrollIntoView({ behavior: "smooth" });
              else navigateWithLoader("/#featured-projects");
            }}
            className={link}
          >
            Projects
          </Link> */}
          <div
            className="relative"
            onMouseEnter={() => setInternationalOpen(true)}
            onMouseLeave={() => setInternationalOpen(false)}
          >
            <button
              type="button"
              onClick={() => setInternationalOpen((value) => !value)}
              onFocus={() => setInternationalOpen(true)}
              aria-expanded={internationalOpen}
              className={`${link} inline-flex items-center gap-1 ${internationalOpen ? "text-primary" : ""}`}
            >
              International
              <ChevronDown
                className={`h-3 w-3 transition-transform ${internationalOpen ? "rotate-180" : ""}`}
              />
            </button>
            {internationalOpen && (
              <div className="absolute left-0 top-full z-[70] min-w-52 origin-top-left animate-in fade-in-0 slide-in-from-top-1 duration-400 ease-out motion-reduce:animate-none rounded-xl border border-border/70 bg-background p-2 shadow-xl">
                {countries.length ? (
                  <div className="grid w-[30rem] grid-cols-2 gap-2">
                    <div className="border-r border-border/70 pr-2">
                      {countries.map((country) => (
                        <Link
                          key={country.name}
                          href={`/properties?country=${encodeURIComponent(country.name)}`}
                          onMouseEnter={() => setActiveInternationalCountry(country.name)}
                          onFocus={() => setActiveInternationalCountry(country.name)}
                          onClick={(event) => {
                            event.preventDefault();
                            navigateWithLoader(`/properties?country=${encodeURIComponent(country.name)}`);
                          }}
                          className={`block rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-cream ${activeInternationalCountry === country.name ? "bg-cream font-medium text-primary" : ""}`}
                        >
                          {country.name}
                        </Link>
                      ))}
                    </div>
                    <div className="pl-1">
                      <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{activeInternationalCountry || "Cities"}</p>
                      {countries.find((country) => country.name === activeInternationalCountry)?.cities.length ? (
                        countries.find((country) => country.name === activeInternationalCountry)!.cities.map((city) => (
                          <Link
                            key={city}
                            href={`/properties?country=${encodeURIComponent(activeInternationalCountry)}&city=${encodeURIComponent(city)}`}
                            onClick={(event) => {
                              event.preventDefault();
                              navigateWithLoader(`/properties?country=${encodeURIComponent(activeInternationalCountry)}&city=${encodeURIComponent(city)}`);
                            }}
                            className="block rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-cream"
                          >
                            {city}
                          </Link>
                        ))
                      ) : (
                        <p className="px-3 py-2 text-sm text-muted-foreground">No cities listed</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="px-3 py-2 text-sm text-muted-foreground">No active countries</p>
                )}
              </div>
            )}
          </div>
          <Link
            href="/knowledge"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/knowledge");
            }}
            className={`${link} ${pathname === "/knowledge" ? "text-primary" : ""}`}
          >
            Knowledge Hub
          </Link>
          <Link
            href="/agents"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/agents");
            }}
            className={`${link} ${pathname.startsWith("/agents") ? "text-primary" : ""}`}
          >
            Our Team
          </Link>
          <Link
            href="/about"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/about");
            }}
            className={`${link} ${pathname === "/about" ? "text-primary" : ""}`}
          >
            About Us
          </Link>
          <Link
            href="/contact"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/contact");
            }}
            className={`${link} ${pathname === "/contact" ? "text-primary" : ""}`}
          >
            Contact
          </Link>
        </div>
        {(phone || whatsapp) && (
          <div
            className="relative z-10 hidden xl:block"
            onMouseEnter={() => setAdvisorOpen(true)}
            onMouseLeave={() => setAdvisorOpen(false)}
          >
            <button
              type="button"
              onClick={() => setAdvisorOpen((value) => !value)}
              onFocus={() => setAdvisorOpen(true)}
              aria-expanded={advisorOpen}
              className="inline-flex items-center gap-3 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Speak to an Advisor
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${advisorOpen ? "rotate-180" : ""}`}
              />
            </button>
            {advisorOpen && (
              <div className="absolute right-0 top-full z-[70] w-72 origin-top-right animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200 ease-out motion-reduce:animate-none rounded-xl border border-border/70 bg-background p-2 shadow-xl">
                {whatsapp && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-cream"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-cream text-primary">
                      <WhatsappLogoIcon size={20} weight="regular" aria-hidden="true" />
                    </span>
                    <span className="flex-1">
                      <strong className="block text-sm">WhatsApp</strong>
                      <small className="text-muted-foreground">Chat with an advisor</small>
                    </span>
                    <span className="text-primary">›</span>
                  </a>
                )}
                {phone && (
                  <a
                    href={phoneHref}
                    className="flex items-center gap-3 rounded-lg border-t border-border px-2 py-3 hover:bg-cream"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-cream text-primary">
                      <Phone className="h-4 w-4" />
                    </span>
                    <span className="flex-1">
                      <strong className="block text-sm">Call Us</strong>
                      <small className="text-muted-foreground">Speak directly</small>
                    </span>
                    <span className="text-primary">›</span>
                  </a>
                )}
                {whatsapp ? (
                  <a
                    href={`${whatsappHref}?text=${encodeURIComponent("Hello, I would like to arrange an online meeting with a Najm Estates advisor.")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-lg border-t border-border px-2 py-3 hover:bg-cream"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-cream text-primary">
                      <Video className="h-4 w-4" />
                    </span>
                    <span className="flex-1">
                      <strong className="block text-sm">Book Online Meeting</strong>
                      <small className="text-muted-foreground">Virtual property consultation</small>
                    </span>
                    <span className="text-primary">›</span>
                  </a>
                ) : (
                  <Link
                    href="/contact"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateWithLoader("/contact?meeting=1");
                    }}
                    className="flex items-center gap-3 rounded-lg border-t border-border px-2 py-3 hover:bg-cream"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-cream text-primary">
                      <Video className="h-4 w-4" />
                    </span>
                    <span className="flex-1">
                      <strong className="block text-sm">Book Online Meeting</strong>
                      <small className="text-muted-foreground">Virtual property consultation</small>
                    </span>
                    <span className="text-primary">›</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
        <div className="relative z-10 flex shrink-0 items-center gap-1 xl:hidden">
          {whatsapp && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat on WhatsApp"
              className="rounded-lg p-2 text-primary hover:bg-cream"
            >
              <WhatsappLogo size={22} weight="regular" aria-hidden="true" />
            </a>
          )}
          {phone && (
            <a
              href={phoneHref}
              aria-label="Call us"
              className="rounded-lg p-2 text-primary hover:bg-cream"
            >
              <Phone className="h-4 w-4" />
            </a>
          )}
          <button
            className="rounded-lg p-2 text-primary hover:bg-cream"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="mx-auto mt-2 flex max-w-6xl flex-col gap-1 rounded-2xl border border-border bg-background p-4 text-base shadow-xl xl:hidden">
          <Link
            href="/"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/");
            }}
          >
            Home
          </Link>
          <Link
            href="/properties"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/properties");
            }}
          >
            Properties
          </Link>
          {/* <Link
            href="/#featured-projects"
            onClick={(event) => {
              event.preventDefault();
              if (pathname === "/") {
                setOpen(false);
                document
                  .getElementById("featured-projects")
                  ?.scrollIntoView({ behavior: "smooth" });
              } else navigateWithLoader("/#featured-projects");
            }}
          >
            Projects
          </Link> */}
          <button
            type="button"
            onClick={() => setInternationalOpen((value) => !value)}
            className="flex items-center justify-between py-2 text-left"
          >
            International
            <ChevronDown className="h-4 w-4" />
          </button>
          {internationalOpen &&
            (countries.length ? (
              countries.map((country) => (
                <div key={country.name} className="pl-3">
                  <Link
                    className="block py-2 text-sm font-medium"
                    href={`/properties?country=${encodeURIComponent(country.name)}`}
                    onClick={(event) => {
                      event.preventDefault();
                      navigateWithLoader(`/properties?country=${encodeURIComponent(country.name)}`);
                    }}
                  >
                    {country.name}
                  </Link>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 border-l border-border pl-3 pb-2">
                    {country.cities.map((city) => (
                      <Link
                        key={city}
                        className="text-sm text-muted-foreground hover:text-primary"
                        href={`/properties?country=${encodeURIComponent(country.name)}&city=${encodeURIComponent(city)}`}
                        onClick={(event) => {
                          event.preventDefault();
                          navigateWithLoader(`/properties?country=${encodeURIComponent(country.name)}&city=${encodeURIComponent(city)}`);
                        }}
                      >
                        {city}
                      </Link>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <span className="pl-4 text-sm text-muted-foreground">No active countries</span>
            ))}
          <Link
            href="/knowledge"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/knowledge");
            }}
          >
            Knowledge Hub
          </Link>
          <Link
            href="/agents"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/agents");
            }}
          >
            Our Team
          </Link>
          <Link
            href="/about"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/about");
            }}
          >
            About Us
          </Link>
          <Link
            href="/contact"
            onClick={(event) => {
              event.preventDefault();
              navigateWithLoader("/contact");
            }}
          >
            Contact
          </Link>
          <button
            type="button"
            onClick={() => setAdvisorOpen((value) => !value)}
            className="flex items-center justify-between rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground"
          >
            Speak to an Advisor
            <ChevronDown className="h-4 w-4" />
          </button>
          {advisorOpen && (
            <div className="flex flex-col gap-3 rounded-lg bg-cream p-3 text-sm">
              {whatsapp && (
                <a href={whatsappHref} target="_blank" rel="noreferrer">
                  WhatsApp <span className="text-muted-foreground">· Chat with an advisor</span>
                </a>
              )}
              {phone && (
                <a href={phoneHref}>
                  Call Us <span className="text-muted-foreground">· Speak directly</span>
                </a>
              )}
              {whatsapp ? (
                <a
                  href={`${whatsappHref}?text=${encodeURIComponent("Hello, I would like to arrange an online meeting with a Najm Estates advisor.")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Book Online Meeting{" "}
                  <span className="text-muted-foreground">· Virtual property consultation</span>
                </a>
              ) : (
                <Link
                  href="/contact?meeting=1"
                  onClick={(event) => {
                    event.preventDefault();
                    navigateWithLoader("/contact?meeting=1");
                  }}
                >
                  Book Online Meeting{" "}
                  <span className="text-muted-foreground">· Virtual property consultation</span>
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

type FooterData = {
  phone: string;
  whatsapp: string;
  email: string;
  instagramUrl: string;
  linkedinUrl: string;
  xUrl: string;
  office: ContactOffice | null;
  cities: string[];
};

const FOOTER_FALLBACK: FooterData = {
  phone: DEFAULT_CONTACT_SETTINGS.phone,
  whatsapp: DEFAULT_CONTACT_SETTINGS.whatsapp,
  email: DEFAULT_CONTACT_SETTINGS.email,
  instagramUrl: DEFAULT_CONTACT_SETTINGS.instagramUrl,
  linkedinUrl: DEFAULT_CONTACT_SETTINGS.linkedinUrl,
  xUrl: DEFAULT_CONTACT_SETTINGS.xUrl,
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

        <form
          onSubmit={onSubmit}
          className="flex w-full max-w-xl items-center gap-2 rounded-full bg-background p-1.5 md:justify-self-end"
        >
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
  const isTeamPage = usePathname() === "/agents";

  const explore = [
    { label: "Home", href: "/" },
    { label: "Properties", href: "/properties" },
    { label: "Investment Vault", href: "/#vault" },
    { label: "Giga Projects", href: "/#projects" },
    { label: "Knowledge Hub", href: "/knowledge" },
    { label: "Our Team", href: "/agents" },
  ];
  const company = [
    { label: "About us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const linkCls =
    "group inline-flex items-center gap-2 text-ink-foreground/80 transition-colors hover:text-ink-foreground";
  const dot = (
    <span className="h-1.5 w-0 rounded-full bg-primary transition-all duration-300 group-hover:w-3" />
  );

  const officeCity = data?.office?.city.replace(/\s*\(.*?\)\s*/g, " ").trim();
  const officeLine = data?.office
    ? [data.office.address, officeCity].filter(Boolean).join(", ")
    : "";
  const socials = [
    { label: "Instagram", href: data?.instagramUrl },
    { label: "LinkedIn", href: data?.linkedinUrl },
    { label: "X", href: data?.xUrl },
  ].filter((item) => item.href && /^https:\/\//i.test(item.href));

  return (
    <footer className="px-3 pb-3">
      <div className="overflow-hidden rounded-[2rem] bg-ink text-ink-foreground">
        {!isTeamPage && (
          <div className="grid gap-8 bg-primary px-6 py-14 text-primary-foreground md:grid-cols-[1.4fr_1fr] md:items-end md:px-12">
            <h2 className="display-lg max-w-2xl">
              Find the address that <span className="fancy !text-primary-foreground">defines</span>{" "}
              you.
            </h2>
            <div className="flex flex-col gap-4 md:items-end">
              <p className="max-w-sm text-primary-foreground/80 md:text-right">
                Speak to an advisor today — private viewings across Riyadh, Jeddah and beyond.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="rounded-full bg-primary-foreground px-6 py-3 text-sm font-medium text-primary transition-transform hover:-translate-y-0.5"
                >
                  Book a consultation
                </Link>
                <Link
                  href="/properties"
                  className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-ink-foreground transition-transform hover:-translate-y-0.5"
                >
                  Browse homes
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-7xl px-6 pt-16 md:px-12">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
            <div>
              <Link href="/" className="text-3xl font-semibold tracking-tight">
                Najm<span className="fancy !text-primary"> Estate</span>
              </Link>
              <p className="mt-4 max-w-sm text-ink-foreground/60">
                Curated residences and investment opportunities across the Kingdom.
              </p>
              {data && (data.phone || data.email) && (
                <div className="mt-8 grid max-w-md grid-cols-2 gap-4 text-sm">
                  {data.phone && (
                    <a
                      href={`tel:${data.phone.replace(/[^\d+]/g, "")}`}
                      className="rounded-2xl bg-ink-foreground/5 p-4 transition-colors hover:bg-ink-foreground/10"
                    >
                      <span className="block text-ink-foreground/50">Call</span>
                      {data.phone}
                    </a>
                  )}
                  {data.email && (
                    <a
                      href={`mailto:${data.email}`}
                      className="min-w-0 break-words rounded-2xl bg-ink-foreground/5 p-4 transition-colors hover:bg-ink-foreground/10"
                    >
                      <span className="block text-ink-foreground/50">Email</span>
                      {data.email}
                    </a>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
              <div className="flex flex-col gap-3.5">
                <p className="mb-1 text-ink-foreground/45">Explore</p>
                {explore.map((l) => (
                  <Link key={l.label} href={l.href} className={linkCls}>
                    {dot}
                    {l.label}
                  </Link>
                ))}
              </div>
              <div className="flex flex-col gap-3.5">
                <p className="mb-1 text-ink-foreground/45">Company</p>
                {company.map((l) => (
                  <Link key={l.label} href={l.href} className={linkCls}>
                    {dot}
                    {l.label}
                  </Link>
                ))}
              </div>
              {data && data.cities.length > 0 && (
                <div className="flex flex-col gap-3.5">
                  <p className="mb-1 text-ink-foreground/45">Cities</p>
                  {data.cities.map((c) => (
                    <Link
                      key={c}
                      href={`/properties?city=${encodeURIComponent(c)}`}
                      className={linkCls}
                    >
                      {dot}
                      {c}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="mt-16 flex flex-wrap items-center justify-between gap-4 bg-ink py-6 text-sm text-ink-foreground/50"
            style={{
              boxShadow: "0 -1px 0 0 color-mix(in oklab, var(--ink-foreground) 10%, transparent)",
            }}
          >
            <p>
              © {new Date().getFullYear()} Najm Estate · Licensed by REGA
              {officeLine ? ` · ${officeLine}` : ""}
            </p>
            {socials.length > 0 && (
              <div className="flex gap-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-ink-foreground/5 px-4 py-2 transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="rounded-full bg-ink-foreground/5 px-4 py-2 transition-colors hover:bg-ink-foreground hover:text-ink"
            >
              Back to top ↑
            </button>
          </div>
        </div>
        <p
          className="pointer-events-none -mb-[0.22em] select-none text-center leading-none"
          style={{ fontSize: "clamp(5rem, 19vw, 18rem)" }}
        >
          <span className="fancy !text-primary">Najm</span>
        </p>
      </div>
    </footer>
  );
}
export function SectionTitle({
  word,
  rest,
  eyebrow,
  className = "",
}: {
  word: string;
  rest: string;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <div className={className} data-reveal>
      {eyebrow && <p className="mb-3 text-sm text-muted-foreground">{eyebrow}</p>}
      <h2 className="display-lg">
        <span className="fancy">{word}</span>
        {rest}
      </h2>
    </div>
  );
}
