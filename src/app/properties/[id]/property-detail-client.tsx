"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Property } from "@/data/properties";
import {
  Bath,
  BedDouble,
  Car,
  ChevronLeft,
  ChevronRight,
  Download,
  MapPin,
  Maximize,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { formatCurrency, propertyDetails } from "@/data/properties";
import { buildBrochureHtml } from "@/lib/brochure-template";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { PropertyCard } from "@/components/site/PropertyCard";
import { PropertyCardLink } from "@/components/site/PropertyCardLink";
import { safeReturnTo } from "@/lib/navigation-return";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Pair = [string, string];
type DetailData = {
  developer?: string;
  deed?: string;
  handover?: string;
  state?: string;
  parking?: number;
  plan?: Pair[];
  nearby?: Pair[];
  features?: { heading: string; items: { label: string; value: string }[] }[];
  floorPlans?: string[];
  projectName?: string;
  ownershipType?: string;
  buyerEligibility?: string;
};

const DEFAULT_AGENT = { name: "Najm Estates", phone: "+966110000000" };
const moneyUSD = (sar: number) =>
  `USD ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(sar / 3.75))} approx.`;

export default function PropertyDetailClient({ initialProperty }: { initialProperty: Property }) {
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("from") ?? undefined, "/properties");
  const p = initialProperty.images.length
    ? initialProperty
    : { ...initialProperty, images: ["/images/hero.jpg"] };
  const details = ((p as Property & { details?: DetailData }).details ?? {}) as DetailData;
  const agent = p.assignedAgent;
  const phone = agent?.phone || DEFAULT_AGENT.phone;
  const whatsapp = agent?.whatsapp || phone;
  const phoneHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const whatsappHref = `https://wa.me/${whatsapp.replace(/\D/g, "")}`;
  const gallery = p.images;
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [related, setRelated] = useState<Property[]>([]);
  const countedSlug = useRef("");
  const touchStart = useRef<number | null>(null);
  const brochureDetails = propertyDetails(p);
  const paymentRows = useMemo(
    () =>
      Array.isArray(details.plan)
        ? details.plan.filter(
            (row) => Array.isArray(row) && row.length > 1 && row[0].trim() && row[1].trim(),
          )
        : [],
    [details.plan],
  );
  const specs = [
    { icon: BedDouble, label: "Beds", value: p.beds ? String(p.beds) : "—" },
    { icon: Maximize, label: "Built-up area", value: `${p.area.toLocaleString()} m²` },
    { icon: Bath, label: "Baths", value: p.baths ? String(p.baths) : "—" },
    {
      icon: Car,
      label: "Parking",
      value: typeof details.parking === "number" ? String(details.parking) : null,
    },
  ].filter((item) => item.value !== null);

  useEffect(() => {
    if (countedSlug.current === p.id) return;
    countedSlug.current = p.id;
    void fetch(`/api/listing-views?propertySlug=${encodeURIComponent(p.id)}`, {
      cache: "no-store",
    }).catch(() => {});
  }, [p.id]);
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/listings?paginated=1&page=1&pageSize=4")
      .then((response) =>
        response.ok ? (response.json() as Promise<{ items: Property[] }>) : { items: [] },
      )
      .then((data) => {
        if (!cancelled) setRelated(data.items.filter((item) => item.id !== p.id).slice(0, 4));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [p.id, agent?.phone]);

  const downloadBrochure = () => {
    const html = buildBrochureHtml(p, brochureDetails, window.location.origin);
    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${p.id}-brochure.html`;
      anchor.click();
      URL.revokeObjectURL(url);
    }
    void fetch("/api/brochure-downloads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertySlug: p.id }),
      keepalive: true,
    }).catch(() => {});
  };
  const moveGallery = (delta: number) =>
    setActive((current) => (current + delta + gallery.length) % gallery.length);
  const location = [p.district, p.city].filter(Boolean).join(", ");
  const nearby = Array.isArray(details.nearby)
    ? details.nearby.filter((row) => row?.[0]?.trim() && row?.[1]?.trim())
    : [];
  const floorPlans = Array.isArray(details.floorPlans) ? details.floorPlans.filter(Boolean) : [];

  return (
    <main className="min-h-screen px-4 pb-28 pt-28 md:px-9 lg:pb-20">
      <div className="mx-auto w-full max-w-[1460px]">
        <PropertyCardLink
          href={returnTo}
          className="text-sm text-muted-foreground hover:text-primary"
        >
          ← Back
        </PropertyCardLink>

        <header className="py-5 sm:py-7">
          {details.projectName && (
            <p className="mb-1 text-sm font-medium text-primary">{details.projectName}</p>
          )}
          <h1 className="text-[clamp(36px,4.5vw,56px)] font-medium leading-[1.05] tracking-[-0.055em] text-primary">
            {p.title}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary" />
            {location || "Location not provided"}
            <span>·</span>
            <span className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-foreground">
              {p.status}
            </span>
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
          <section aria-label="Property gallery" className="min-w-0">
            <div className="relative h-[clamp(250px,37vw,500px)] overflow-hidden rounded-2xl bg-cream">
              <button
                type="button"
                onClick={() => setLightbox(true)}
                onTouchStart={(event) => {
                  touchStart.current = event.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(event) => {
                  const end = event.changedTouches[0]?.clientX;
                  if (
                    touchStart.current !== null &&
                    end !== undefined &&
                    Math.abs(end - touchStart.current) > 45
                  )
                    moveGallery(end < touchStart.current ? 1 : -1);
                  touchStart.current = null;
                }}
                className="h-full w-full cursor-zoom-in"
                aria-label="Enlarge property photo"
              >
                <img
                  key={gallery[active]}
                  src={gallery[active]}
                  alt={`${p.title}, photo ${active + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-primary">
                {p.status}
              </span>
              <span className="absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white">
                {active + 1} / {gallery.length}
              </span>
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => moveGallery(-1)}
                    className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-foreground shadow"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => moveGallery(1)}
                    className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-foreground shadow"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActive(0)}
                className="rounded-lg bg-cream px-3 py-2 text-xs font-medium text-primary"
              >
                Main photo
              </button>
              <button
                type="button"
                onClick={() => setLightbox(true)}
                className="rounded-lg bg-cream px-3 py-2 text-xs font-medium text-primary"
              >
                View all photos
              </button>
              <button
                type="button"
                onClick={() =>
                  document.getElementById("floor-plans")?.scrollIntoView({ behavior: "smooth" })
                }
                className="rounded-lg bg-cream px-3 py-2 text-xs font-medium text-primary"
              >
                Floor plan
              </button>
            </div>
          </section>

          <aside className="grid gap-3 rounded-2xl border border-border p-5 sm:p-6">
            <p className="text-sm text-muted-foreground">Asking price</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatCurrency(p.price, p.currencyCode)}
            </p>
            {(!p.currencyCode || p.currencyCode === "SAR") && (
              <p className="text-xs text-muted-foreground">{moneyUSD(p.price)}</p>
            )}
            <div className="mt-4 rounded-lg bg-cream p-3 text-sm">
              {paymentRows.length ? (
                <>
                  <p className="mb-2 font-semibold">Payment plan</p>
                  {paymentRows.map(([label, amount]) => (
                    <p
                      key={label}
                      className="flex justify-between gap-3 border-t border-border/60 py-2"
                    >
                      <span>{label}</span>
                      <span className="font-medium">{amount}</span>
                    </p>
                  ))}
                </>
              ) : (
                <>
                  <p className="font-semibold">Payment plan</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ask the advisor for confirmed payment terms.
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Assigned Property Advisor</p>
              <div className="mt-2 flex items-center gap-3">
                {agent?.image ? (
                  <img src={agent.image} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-cream font-semibold text-primary">
                    {(agent?.name || "N").slice(0, 1)}
                  </span>
                )}
                <div>
                  <p className="text-sm font-semibold">{agent?.name || "Najm Estates"}</p>
                  <p className="text-xs text-muted-foreground">
                    {agent?.role || "Property advisor"}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid gap-2">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
                <a
                  href={phoneHref}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-primary px-3 text-sm font-medium text-primary"
                >
                  <Phone className="h-4 w-4" />
                  Call Advisor
                </a>
                <button
                  type="button"
                  onClick={downloadBrochure}
                  className="inline-flex min-h-9 items-center justify-center gap-2 text-xs font-medium text-primary hover:underline"
                >
                  <Download className="h-4 w-4" />
                  Download Brochure
                </button>
                <button
                  type="button"
                  onClick={() => setEnquiryOpen(true)}
                  className="min-h-9 rounded-lg border border-border text-xs font-medium hover:bg-cream"
                >
                  Request property information
                </button>
              </div>
            </div>
          </aside>
        </div>

        <section
          aria-label="Property specifications"
          className="mt-5 grid grid-cols-2 rounded-xl bg-cream p-4 text-center sm:grid-cols-4"
        >
          {specs.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="flex flex-col items-center border-r border-border/70 px-2 last:border-0"
            >
              <span className="flex items-center gap-2 text-primary">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="text-xl font-semibold">{value}</span>
              </span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </section>

        <div className="mt-5 max-w-[1000px]">
          <section className="border-b border-border py-6">
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">
              Property Specifications
            </h2>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-cream px-3 py-1.5 text-sm">{p.type}</span>
              <span className="rounded-full bg-cream px-3 py-1.5 text-sm">{p.status}</span>
              <span className="rounded-full bg-cream px-3 py-1.5 text-sm">{p.area} m²</span>
            </div>
            <details className="mt-4">
              <summary className="cursor-pointer font-semibold text-primary">
                Additional specifications
              </summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {[
                  ["Bedrooms", p.beds ? String(p.beds) : ""],
                  ["Bathrooms", p.baths ? String(p.baths) : ""],
                  ["Parking", typeof details.parking === "number" ? String(details.parking) : ""],
                  ["Developer", details.developer || ""],
                ]
                  .filter((item): item is [string, string] => Boolean(item[1]))
                  .map(([label, value]) => (
                    <p
                      key={label}
                      className="flex justify-between rounded-lg bg-cream px-4 py-3 text-sm"
                    >
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </p>
                  ))}
              </div>
            </details>
          </section>
          <section className="border-b border-border py-6">
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">
              Property Overview
            </h2>
            <p className="leading-7 text-muted-foreground">{p.description || p.short}</p>
          </section>
          <section className="border-b border-border py-6">
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">Payment Plan</h2>
            {paymentRows.length ? (
              <div className="rounded-xl bg-cream p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  {paymentRows.map(([label, amount]) => (
                    <div key={label}>
                      <small className="text-muted-foreground">{label}</small>
                      <p className="font-semibold text-primary">{amount}</p>
                    </div>
                  ))}
                </div>
                <div className="my-4 h-2 overflow-hidden rounded-full bg-[#d8dfd7]">
                  <div className="h-full w-3/4 bg-primary" />
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Payment terms to be confirmed with the property advisor.
              </p>
            )}
          </section>
          <section id="floor-plans" className="border-b border-border py-6">
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">Floor Plans</h2>
            {floorPlans.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto py-3">
                {floorPlans.map((src, index) => (
                  <button
                    type="button"
                    key={src}
                    onClick={() => {
                      setActive(index);
                      setLightbox(true);
                    }}
                    className="block w-64 shrink-0 rounded-lg bg-cream p-2"
                  >
                    <img
                      src={src}
                      alt={`${p.title} floor plan ${index + 1}`}
                      className="h-44 w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Floor plan image to be supplied for this property.
              </p>
            )}
          </section>
          {p.amenities.length > 0 && (
            <section className="border-b border-border py-6">
              <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">
                Amenities & Features
              </h2>
              <div className="flex flex-wrap gap-2">
                {p.amenities.map((amenity, index) => (
                  <span key={index} className="rounded-full bg-cream px-3 py-1.5 text-sm">
                    {typeof amenity === "string" ? amenity : amenity.name}
                  </span>
                ))}
              </div>
              {details.features?.map((group) => (
                <div key={group.heading} className="mt-4">
                  <h3 className="font-medium">{group.heading}</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {group.items.map((item) => (
                      <p
                        key={item.label}
                        className="flex justify-between rounded-lg bg-cream px-4 py-3 text-sm"
                      >
                        <span>{item.label}</span>
                        <span>{item.value}</span>
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}
          <section className="border-b border-border py-6">
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">
              Location & Connectivity
            </h2>
            <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
              <iframe
                title={`Map of ${location}`}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(location)}&z=13&output=embed`}
                loading="lazy"
                className="h-64 w-full rounded-xl"
              />
              <div className="rounded-xl bg-cream p-4">
                <p className="flex items-center gap-2 font-medium text-primary">
                  <MapPin className="h-4 w-4" />
                  {location || "Location not provided"}
                </p>
                {nearby.length ? (
                  <ul className="mt-3 divide-y divide-border">
                    {nearby.map(([name, distance]) => (
                      <li key={name} className="flex justify-between py-2 text-sm">
                        <span>{name}</span>
                        <strong>{distance}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Nearby landmarks and verified travel times to be confirmed.
                  </p>
                )}
              </div>
            </div>
          </section>
          <section className="border-b border-border py-6">
            <h2 className="mb-3 text-2xl font-medium tracking-tight text-primary">
              Ownership & Property Details
            </h2>
            <div className="space-y-2">
              {[
                ["Developer & project information", details.developer || details.projectName],
                [
                  "Ownership and buyer eligibility",
                  details.ownershipType || details.buyerEligibility,
                ],
                ["Handover & licensing", details.handover || details.deed],
              ].map(([label, value]) => (
                <details key={label}>
                  <summary className="cursor-pointer font-semibold text-primary">{label}</summary>
                  <p className="py-2 text-sm text-muted-foreground">
                    {value || "Verified information to be supplied."}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-12">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold">Similar Properties</h2>
            <PropertyCardLink href="/properties" className="text-sm font-medium text-primary">
              View all
            </PropertyCardLink>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {related.map((item) => (
              <PropertyCard key={item.id} p={item} />
            ))}
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-border bg-white/95 p-3 backdrop-blur lg:hidden">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </a>
        <a
          href={phoneHref}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-primary px-4 text-sm font-semibold text-primary"
        >
          <Phone className="h-4 w-4" />
          Call
        </a>
      </div>

      <Dialog open={lightbox} onOpenChange={setLightbox}>
        <DialogContent className="max-w-6xl border-0 bg-black p-2 [&>button]:text-white">
          <DialogTitle className="sr-only">{p.title} photo gallery</DialogTitle>
          <div className="relative flex min-h-[50vh] items-center justify-center">
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-2 text-white"
              aria-label="Close gallery"
            >
              <X />
            </button>
            <img
              src={gallery[active]}
              alt={`${p.title}, photo ${active + 1}`}
              className="max-h-[82vh] max-w-full object-contain"
            />
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => moveGallery(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 rounded-full bg-black/60 p-2 text-white"
                >
                  <ChevronLeft />
                </button>
                <button
                  type="button"
                  onClick={() => moveGallery(1)}
                  aria-label="Next photo"
                  className="absolute right-2 rounded-full bg-black/60 p-2 text-white"
                >
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={enquiryOpen} onOpenChange={setEnquiryOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Enquire about this property</DialogTitle>
            <DialogDescription>Request more information about {p.title}.</DialogDescription>
          </DialogHeader>
          <EnquiryForm
            cta="Submit enquiry"
            defaultMessage={`I'm interested in ${p.title}.`}
            propertyId={p.id}
            propertyTitle={p.title}
            onSuccess={() => setEnquiryOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </main>
  );
}
