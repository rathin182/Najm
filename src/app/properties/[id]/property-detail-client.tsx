"use client";

import { useEffect, useRef, useState } from "react";
import type { Property } from "@/data/properties";
import { ArrowLeft, BadgeCheck, Bath, BedDouble, Building2, Calendar, Car, Compass, Download, FileCheck2, Globe, Home, Languages, Layers, Mail, MapPin, Maximize, MessageCircle, Phone, Sofa, Star, Trees } from "lucide-react";
import { formatSAR, propertyDetails } from "@/data/properties";
import { buildBrochureHtml } from "@/lib/brochure-template";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { PropertyCard } from "@/components/site/PropertyCard";
import { PropertyCardLink } from "@/components/site/PropertyCardLink";
import { useLiquidGlass, useReveal } from "@/components/site/motion";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import { normalizeAmenity } from "@/lib/property-amenities";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const DEFAULT_AGENT = { name: "Lama Al-Qahtani", phone: "+966110000000" };

/** WhatsApp-style avatar colour, stable per name. */
const avatarColor = (name: string) => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return `hsl(${h} 45% 42%)`;
};

/** Shows the assigned agent profile, with legacy listing details as a compatibility fallback. */
function AgentCard({ p, onSubmitEnquiry, onRequestCallback }: { p: Property; onSubmitEnquiry: () => void; onRequestCallback: () => void }) {
  const details = (p as { details?: { agentName?: string; agentPhone?: string } }).details;
  const agent = p.assignedAgent;
  const name = agent?.name || details?.agentName?.trim() || DEFAULT_AGENT.name;
  const phone = agent?.phone || details?.agentPhone?.trim() || (details?.agentName?.trim() ? "" : DEFAULT_AGENT.phone);
  const initial = ([...name][0] ?? "?").toUpperCase();
  return (
    <section className="mt-4 rounded-xl bg-[#FFFFFF] p-5" aria-label="Listing agent">
      <div className="flex items-center gap-4">
        {agent?.image ? <img src={agent.image} alt={name} className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-full object-cover" /> : <span aria-hidden="true" className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-full text-2xl font-medium text-white" style={{ backgroundColor: avatarColor(name) }}>{initial}</span>}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold underline decoration-foreground/30 underline-offset-2">{name}</h2>
          <p className="text-sm text-muted-foreground">{agent?.role || "Listing agent"}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            {agent?.review != null && <span className="inline-flex items-center gap-1 font-medium text-foreground"><Star className="h-4 w-4 fill-current text-amber-500" />{agent.review.toFixed(1)}</span>}
            <span className={`inline-flex items-center gap-1 ${agent?.verified ? "text-primary" : "text-muted-foreground"}`}>
              {agent?.verified && <BadgeCheck className="h-4 w-4" />}{agent?.verified ? "Verified agent" : "Not verified"}
            </span>
          </div>
        </div>
      </div>
      {agent?.description && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{agent.description}</p>}
      {(agent?.languages?.length ?? 0) > 0 && (
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">
              Languages Spoken
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {agent?.languages?.map((language, index) => (
              <div
                key={`${language}-${index}`}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground"
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{language}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 flex items-center justify-center divide-x divide-border">
        {phone && (
          <a
            href={`tel:${phone.replace(/[^\d+]/g, "")}`}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 px-2 text-sm font-medium hover:bg-[#F7F1E5]"
          >
            <Phone className="h-4 w-4" />
            Call
          </a>
        )}

        {agent?.whatsapp && (
          <a
            href={`https://wa.me/${agent.whatsapp.replace(/\D/g, "")}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 px-2 text-sm font-medium hover:bg-[#F7F1E5]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        )}

        {agent?.email && (
          <a
            href={`mailto:${agent.email}`}
            aria-label="Email agent"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 px-2 text-sm font-medium hover:bg-[#F7F1E5]"
          >
            <Mail className="h-4 w-4" />
            Email
          </a>
        )}
      </div>
      <div className="mt-4 grid gap-3">
        {/* {phone && <button type="button" onClick={onRequestCallback} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-ink-foreground hover:bg-primary"><Phone className="h-4 w-4" />Request a callback</button>} */}
        <button type="button" onClick={onSubmitEnquiry} className="min-h-12 rounded-md px-4 text-sm font-medium hover:bg-[#EFE6D5] bg-[#F7F1E5]">Request Information </button>
      </div>
    </section>
  );
}

export default function PropertyDetailClient({ initialProperty }: { initialProperty: Property }) {
  const p = initialProperty.images.length > 0 ? initialProperty : { ...initialProperty, images: ["/images/hero.jpg"] };
  const d = propertyDetails(p);
  const savedFeatures = (p as Property & { details?: { features?: unknown } }).details?.features;
  const featureGroups = Array.isArray(savedFeatures)
    ? savedFeatures.filter((group): group is { heading: string; items: { label: string; value: string }[] } =>
      Boolean(
        group &&
        typeof group === "object" &&
        "heading" in group &&
        typeof group.heading === "string" &&
        "items" in group &&
        Array.isArray(group.items),
      ),
    ).map((group) => ({
      heading: group.heading,
      items: group.items.filter((item): item is { label: string; value: string } =>
        Boolean(
          item &&
          typeof item === "object" &&
          "label" in item &&
          typeof item.label === "string" &&
          "value" in item &&
          typeof item.value === "string" &&
          (item.label.trim() || item.value.trim()),
        ),
      ),
    })).filter((group) => group.heading.trim() && group.items.length > 0)
    : [];
  const inv = (p as { details?: { annualRent?: number; priceGrowth5yr?: number; serviceCharge?: number } }).details;
  const savedRent = inv?.annualRent;
  const annualRent = savedRent && savedRent > 0 ? savedRent : Math.round(p.price * ((p.investment?.yield ?? 0) / 100));
  const [active, setActive] = useState(0);
  const thumbnailStrip = useRef<HTMLDivElement>(null);
  const previousActive = useRef(0);
  const [related, setRelated] = useState<Property[]>([]);
  const [usdPrice, setUsdPrice] = useState<number | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryMode, setEnquiryMode] = useState<"enquiry" | "callback">("enquiry");
  const countedSlug = useRef("");
  useReveal([p.id]);
  useEffect(() => {
    const strip = thumbnailStrip.current;
    const thumbnail = strip?.querySelector<HTMLButtonElement>(`[data-thumbnail-index="${active}"]`);
    if (!strip || !thumbnail) return;
    const stripRect = strip.getBoundingClientRect();
    const thumbnailRect = thumbnail.getBoundingClientRect();
    const scrollingBackward = active < previousActive.current;
    const nextScrollLeft = scrollingBackward
      ? strip.scrollLeft + thumbnailRect.right - stripRect.right
      : strip.scrollLeft + thumbnailRect.left - stripRect.left;
    strip.scrollTo({ left: nextScrollLeft, behavior: "smooth" });
    previousActive.current = active;
  }, [active]);
  useEffect(() => {
    if (countedSlug.current === p.id) return;
    countedSlug.current = p.id;
    void fetch(`/api/listing-views?propertySlug=${encodeURIComponent(p.id)}`, { cache: "no-store" })
      .then((response) => { if (!response.ok && countedSlug.current === p.id) countedSlug.current = ""; })
      .catch(() => { if (countedSlug.current === p.id) countedSlug.current = ""; });
  }, [p.id]);
  useEffect(() => {
    let cancelled = false;
    const currency = (p.currencyCode || "SAR").toUpperCase();
    if (currency === "USD") {
      setUsdPrice(p.price);
      return;
    }
    setUsdPrice(null);
    void fetch(`/api/currency/usd?from=${encodeURIComponent(currency)}`)
      .then(async (response) => response.ok ? response.json() as Promise<{ rate: number }> : null)
      .then((data) => { if (!cancelled && data && Number.isFinite(data.rate)) setUsdPrice(p.price * data.rate); })
      .catch(() => { });
    return () => { cancelled = true; };
  }, [p.price, p.currencyCode]);
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/listings?paginated=1&page=1&pageSize=3")
      .then(async (response) => response.ok ? response.json() as Promise<{ items: Property[] }> : { items: [] })
      .then((data) => { if (!cancelled) setRelated(data.items); })
      .catch(() => { });
    return () => { cancelled = true; };
  }, [p.id]);
  useLiquidGlass(".lg-detail", { frost: 1.5, refraction: 0.006, bevelDepth: 0.06, bevelWidth: 0.1 });

  const downloadBrochure = () => {
    const html = buildBrochureHtml(p, d, window.location.origin);
    const w = window.open("", "_blank");
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
    } else {
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${p.id}-brochure.html`;
      a.click();
      URL.revokeObjectURL(url);
    }
    void fetch("/api/brochure-downloads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertySlug: p.id }), keepalive: true }).catch(() => { });
  };

  const facts = [
    { icon: Maximize, label: "Built-up area", value: `${p.area} m²` },
    { icon: Trees, label: "Plot size", value: `${d.plot} m²` },
    { icon: BedDouble, label: "Bedrooms", value: p.beds || "—" },
    { icon: Bath, label: "Bathrooms", value: p.baths },
    { icon: Car, label: "Parking", value: d.parking },
    { icon: Layers, label: "Levels", value: p.details?.floors?.trim() || d.floors },
    ...(p.totalFloors != null ? [{ icon: Layers, label: "Total floors", value: p.totalFloors }] : []),
    { icon: Home, label: "Type", value: p.type },
    { icon: Calendar, label: "Completion", value: `${p.year} · ${p.status}` },
    { icon: Sofa, label: "Furnishing", value: d.furnishing },
    { icon: Compass, label: "Facing", value: d.facing },
    { icon: Building2, label: "Developer", value: d.developer },
    { icon: FileCheck2, label: "Title deed", value: d.deed },
  ];
  return (
    <main className="px-4 pb-28 pt-28 md:px-6">
      <div className="mx-auto w-full max-w-[1680px]">
        <PropertyCardLink href="/properties" className="inline-flex items-center gap-2 text-lg text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-5 w-5" /> All properties
        </PropertyCardLink>

        {/* Gallery and enquiry panel */}
        <div className="mt-1 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0">
            <div className="relative aspect-[16/10] min-h-0 overflow-hidden rounded-[2rem] bg-cream lg:aspect-[16/9]">
              <img key={active} src={p.images[active]} alt={p.title} className="h-full w-full object-cover animate-in fade-in duration-700" />
            </div>
            <div ref={thumbnailStrip} className="mt-3 flex gap-3 overflow-x-auto scrollbar-hidden pb-2">
              {p.images.map((img, imageIndex) => {
                return (
                  <button key={`${img}-${imageIndex}`} data-thumbnail-index={imageIndex} onClick={() => setActive(imageIndex)} aria-label={`View photo ${imageIndex + 1}`} aria-current={imageIndex === active ? "true" : undefined} className={`group relative aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-[1.25rem] bg-cream sm:w-40 lg:w-48 ${imageIndex === active ? "outline outline-2 outline-primary outline-offset-[-2px]" : ""}`}>
                    <img src={img} alt={`${p.title} view ${imageIndex + 1}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </button>
                );
              })}
            </div>
            {/* <div className="mt-5 rounded-[2rem] bg-cream p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Asking price</p>
                  <p className="mt-1 text-2xl font-medium tracking-tight">{formatSAR(p.price)}</p>
                </div>
                <button onClick={downloadBrochure} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                  <Download className="h-4 w-4" /> Download brochure
                </button>
              </div>
              <p className="mt-4 flex items-start gap-2 border-t border-foreground/10 pt-4 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{[p.district, p.city].filter(Boolean).join(", ") || "Location not provided"}</span>
              </p>
            </div> */}
          </div>
          <aside className="w-full lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[2rem] bg-[#F7F1E5] p-4 shadow-soft sm:p-5">
              <div className="flex flex-col gap-1 px-1">
                <span className="text-sm font-medium text-muted-foreground">
                  Asking price
                </span>
                <span className="text-2xl font-semibold tracking-tight text-primary">
                  {new Intl.NumberFormat(undefined, { style: "currency", currency: p.currencyCode || "SAR", maximumFractionDigits: 0 }).format(p.price)}
                </span>
                <span className="text-sm  tracking-tight text-foreground" aria-live="polite">
                  {usdPrice !== null ? `Approx. ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(usdPrice)} USD` : "Approx. USD conversion unavailable"}
                </span>
              </div>
              <PaymentSummary p={p} />
              <AgentCard
                p={p}
                onSubmitEnquiry={() => { setEnquiryMode("enquiry"); setEnquiryOpen(true); }}
                onRequestCallback={() => { setEnquiryMode("callback"); setEnquiryOpen(true); }}
              />
              <button
                type="button"
                onClick={downloadBrochure}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md  bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-ink"
              >
                <Download className="h-4 w-4" /> Download brochure
              </button>
            </div>
            <Dialog open={enquiryOpen} onOpenChange={setEnquiryOpen}>
              <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overflow-x-hidden rounded-[1.75rem] border-none bg-white p-0 shadow-2xl [&>button]:right-5 [&>button]:top-5 [&>button]:rounded-full [&>button]:bg-white/15 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-offset-0 [&>button]:hover:bg-white/25 [&>button]:focus:ring-white">
                <div className="bg-primary px-7 pb-7 pt-8 text-primary-foreground sm:px-8">
                  <DialogHeader className="space-y-0 text-left">
                    <p className="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-primary-foreground/65">
                      {enquiryMode === "callback" ? "Callback request" : "Property enquiry"}
                    </p>
                    <DialogTitle className="max-w-[85%] text-2xl font-semibold leading-tight tracking-tight text-primary-foreground sm:text-3xl">
                      {enquiryMode === "callback" ? "Request a callback" : "Enquire about this property"}
                    </DialogTitle>
                    <DialogDescription className="mt-3 max-w-md text-sm leading-6 text-primary-foreground/80 sm:text-base">
                      Arrange a private viewing or request information about <span className="font-medium text-white">{p.title}</span>.
                    </DialogDescription>
                  </DialogHeader>
                </div>
                <div className="px-6 py-6 sm:px-8 sm:py-8">
                  <EnquiryForm
                    cta={enquiryMode === "callback" ? "Request callback" : "Submit enquiry"}
                    defaultMessage={enquiryMode === "callback" ? `Please call me back regarding ${p.title}.` : `I'm interested in ${p.title}.`}
                    propertyId={p.id}
                    propertyTitle={p.title}
                    onSuccess={() => setEnquiryOpen(false)}
                  />
                </div>
              </DialogContent>
            </Dialog>
          </aside>

          <div className="mt-10 lg:col-start-1">
            <div className="min-w-0">
              {[p.locationName, p.district, p.city, p.country].some(Boolean) && (
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-[#F7F1E5] px-3.5 py-1.5 text-sm font-medium text-foreground shadow-sm">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{[p.locationName, p.district, p.city, p.country].filter((part, index, parts): part is string => Boolean(part) && parts.indexOf(part) === index).join(", ")}</span>
                </div>
              )}
              <h1 className="display-md"><span className="fancy">{p.title.split(" ")[0]}</span> {p.title.split(" ").slice(1).join(" ")}</h1>
              <p className="mt-4 text-md text-muted-foreground">{p.short}</p>
              {/* <button onClick={downloadBrochure} className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-primary px-7 py-3 text-base font-medium text-primary-foreground transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
              <Download className="h-5 w-5" /> Download brochure
            </button> */}
              {/* {p.investment && (
              <div className="mt-8 flex flex-wrap items-center gap-6 rounded-[2rem] bg-primary p-6 text-primary-foreground md:p-8">
                <p className="display-md">{p.investment.yield}%</p>
                <div>
                  <p className="text-lg">Estimated annual rental yield</p>
                  <p className="opacity-75">{p.investment.label}</p>
                </div>
              </div>
            )} */}

              <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {facts.map((f) => (
                  <div key={f.label} className="rounded-[1.5rem] bg-primary/[0.06] p-5" data-reveal>
                    <f.icon className="h-6 w-6 text-primary" />
                    <p className="mt-5 text-lg font-medium">{f.value}</p>
                    <p className="text-sm text-muted-foreground">{f.label}</p>
                  </div>
                ))}
              </div>

              <Block title="Overview" level={2}>
                <p className="text-lg leading-relaxed text-muted-foreground">{p.description}</p>
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                  Built by {d.developer} and completed to {p.status === "Ready" ? "move-in condition" : `handover in ${p.year}`}, the home faces {d.facing.toLowerCase()} for balanced daylight through the day. It comes {d.furnishing.toLowerCase()}, with {d.parking} covered parking spaces and a verified title deed ({d.deed}).
                </p>

                {/* Property Plan */}
                {(() => {
                  const plan = (p.details?.plan ?? []).filter(([label, value]) => label.trim() && value.trim());
                  const stages = plan.map(([label, value]) => {
                    const parsed = Number.parseFloat(value.replace(/,/g, ""));
                    const percentage = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
                    return { label, value, percentage };
                  });
                  const totalPercentage = stages.reduce((total, stage) => total + stage.percentage, 0);
                  const downPayment = stages.find(({ label }) => /down payment/i.test(label));
                  const paymentPlanAvailable = stages.length > 0 || Boolean(p.years);

                  return paymentPlanAvailable ? (
                    <Block title="Payment plan" level={3}>
                      <div className="rounded-2xl bg-cream p-4 sm:p-5">
                        {p.years ? <h4 className="text-xl font-semibold text-primary">{p.years}-Year Payment Plan</h4> : null}
                        <div className="mt-3 grid gap-4 grid-cols-2 sm:grid-cols-2">
                          <div>
                            <p className="text-sm text-muted-foreground">Property price</p>
                            <p className="text-2xl font-semibold text-primary">{formatSAR(p.price)}</p>
                          </div>
                          {downPayment ? (
                            <div>
                              <p className="text-sm text-muted-foreground">Initial down payment</p>
                              <p className="text-2xl font-semibold text-primary">
                                {formatSAR((p.price * downPayment.percentage) / 100)}
                              </p>
                            </div>
                          ) : null}
                        </div>
                        {totalPercentage > 0 ? (
                          <div
                            className="mt-3 flex h-3 overflow-hidden rounded-full bg-[#DDD6C6]"
                            role="img"
                            aria-label={`Payment distribution totaling ${totalPercentage}%`}
                          >
                            {stages.filter((stage) => stage.percentage > 0).map((stage, index) => (
                              <span
                                key={`${stage.label}-${index}`}
                                className={index === 0 ? "bg-primary" : index % 2 ? "bg-primary/55" : "bg-[#C7A96B]"}
                                style={{ width: `${(stage.percentage / totalPercentage) * 100}%` }}
                              />
                            ))}
                          </div>
                        ) : null}
                        <div className="mt-3 grid gap-4 grid-cols-2 md:grid-cols-3">
                          {stages.map(({ label, value, percentage }, index) => (
                            <div key={`${label}-${index}`}>
                              <p className="font-semibold text-primary">{value}</p>
                              <p className="text-sm font-medium">{label}</p>
                              {percentage > 0 ? (
                                <p className="text-xs text-muted-foreground">
                                  {formatSAR((p.price * percentage) / 100)}
                                </p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    </Block>
                  ) : null;
                })()}

                {/* Floor Plan */}
                {(p.details?.floorPlans?.length || p.details?.rooms?.length || p.details?.bathrooms?.length) ? (
                  <Block title="Floor plan" level={3}>
                    <FloorPlanDisplay
                      plans={p.details?.floorPlans ?? []}
                      rooms={p.details?.rooms ?? []}
                      bathrooms={p.details?.bathrooms ?? []}
                    />
                    {featureGroups.length > 0 && (
                      <div className="mt-10 space-y-8">
                        {featureGroups.map((group, groupIndex) => (
                          <div key={`${group.heading}-${groupIndex}`}>
                            <h4 className="border-b border-border pb-3 text-lg font-medium">{group.heading}</h4>
                            <table className="w-full border-collapse text-left text-sm sm:text-base">
                              <tbody>
                                {group.items.map((item, itemIndex) => (
                                  <tr key={`${item.label}-${itemIndex}`} className="border-b border-border last:border-b-0">
                                    <th scope="row" className="w-1/2 py-4 pr-4 font-normal text-muted-foreground">{item.label}</th>
                                    <td className="py-4 pl-4 font-medium text-foreground">{item.value}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    )}
                  </Block>
                ) : null}

                <Block title="Amenities" level={3}>
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {p.amenities.map((value, index) => {
                      const amenity = normalizeAmenity(value);
                      return <li key={`${amenity.name}-${index}`} className="flex items-center gap-3 rounded-2xl bg-cream px-5 py-4 text-lg"><DynamicIcon name={amenity.icon as IconName} className="h-5 w-5 shrink-0 text-primary" />{amenity.name}</li>;
                    })}
                  </ul>
                </Block>

                <Block title="Location" level={3}>
                  <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
                    <div className="relative h-[380px] overflow-hidden rounded-[2rem] bg-cream">
                      <iframe
                        title={`Map of ${p.district}, ${p.city}`}
                        src={`https://maps.google.com/maps?q=${d.lat},${d.lng}&z=14&output=embed`}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="h-full w-full grayscale-[35%]"
                      />
                    </div>
                    <div className="rounded-[2rem] bg-primary/[0.06] p-6">
                      <p className="flex items-center gap-2 text-lg font-medium"><MapPin className="h-5 w-5 text-primary" />{p.district}, {p.city}</p>
                      <ul className="mt-4">
                        {d.nearby.map(([k, v]) => (
                          <li key={k} className="flex items-center justify-between py-2.5 text-base">
                            <span className="text-muted-foreground">{k}</span><span className="font-medium text-primary">{v}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Block>

                {/* {p.investment && (
                  <Block title="Investment snapshot" level={3}>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      {[
                        ["Est. annual rent", formatSAR(annualRent)],
                        ["Gross yield", `${p.investment!.yield}%`],
                        typeof inv?.priceGrowth5yr === "number" ? ["5-yr price growth", `${inv.priceGrowth5yr > 0 ? "+" : ""}${inv.priceGrowth5yr}%`] : null,
                        inv?.serviceCharge && inv.serviceCharge > 0 ? ["Service charge", `${formatSAR(inv.serviceCharge)}/yr`] : null,
                      ].filter((c): c is string[] => c !== null).map(([k, v]) => (
                        <div key={k} className="rounded-[1.75rem] bg-ink p-6 text-ink-foreground">
                          <p className="text-2xl font-medium tracking-tight">{v}</p>
                          <p className="mt-2 text-sm opacity-70">{k}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 rounded-[2rem] bg-cream p-6">
                      <p className="text-lg font-medium">{p.district} price trend (SAR/m²)</p>
                      <div className="mt-6 flex h-40 items-end gap-3">
                        {[0.72, 0.76, 0.81, 0.85, 0.9, 0.95, 1].map((h, i) => (
                          <div key={i} className="flex flex-1 flex-col items-center gap-2">
                            <div className="w-full rounded-t-xl bg-primary" style={{ height: `${h * 100}%`, opacity: 0.45 + h * 0.55 }} />
                            <span className="text-xs text-muted-foreground">{2020 + i}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Block>
                )} */}

                <Block title="Documents & compliance" level={3}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[["Title deed", d.deed], ["REGA advertising licence", `AD-${7100 + p.id.length * 37}`], ["Building permit", `BP-${p.year}-${400 + p.id.length}`], ["Escrow account", p.status === "Off-plan" ? "Wafi-registered" : "Not required"]].map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-4 rounded-2xl bg-primary/[0.06] px-5 py-4">
                        <span className="flex items-center gap-3"><FileCheck2 className="h-5 w-5 text-primary" />{k}</span><span className="font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                </Block>

                {/* <Block title="Property plan" >
                  <div className="rounded-[2rem] bg-primary p-6 text-primary-foreground">
                    <p className="text-lg opacity-80">Typical purchase structure</p>
                    <p className="mt-2 text-sm opacity-75">Estimated downpayment: <span className="font-semibold text-white">{formatSAR(p.price * (p.status === "Off-plan" ? 0.1 : 0.2))}</span></p>
                    <div className="mt-4 space-y-3">
                      {d.plan.filter(([k]) => k && k.toLowerCase() !== "bank financing").map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between rounded-2xl bg-primary-foreground/10 px-5 py-4">
                          <span>{k}</span><span className="text-2xl font-medium">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Block> */}

              </Block>

            </div>

          </div>

          <section className="mt-28 lg:col-start-1">
            <h2 className="display-lg"><span className="fancy">Similar</span> homes</h2>
            <div className="mt-14 grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
              {related.filter((x) => x.id !== p.id).slice(0, 3).map((x) => <PropertyCard key={x.id} p={x} />)}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function FloorPlanDisplay({
  plans,
  rooms,
  bathrooms,
}: {
  plans: NonNullable<NonNullable<Property["details"]>["floorPlans"]>;
  rooms: [string, string][];
  bathrooms: [string, string][];
}) {
  const [activeFloor, setActiveFloor] = useState<(typeof plans)[number] | null>(null);
  const visibleRooms = (activeFloor?.rooms ?? rooms).filter(([name, size]) => name.trim() || size.trim());
  const visibleBathrooms = (activeFloor?.bathrooms ?? bathrooms).filter(([name, size]) => name.trim() || size.trim());

  return (
    <>
      {plans.length > 0 ? (
        <div className="divide-y divide-border border-y border-border">
          {plans.map((plan) => {
            const floorRooms = plan.rooms.filter(([name, size]) => name.trim() || size.trim());
            const floorBathrooms = plan.bathrooms.filter(([name, size]) => name.trim() || size.trim());
            return (
              <div key={plan.floor} className="grid gap-4 py-4 sm:grid-cols-[150px_140px_minmax(0,1fr)_minmax(0,1fr)] sm:items-start sm:gap-5">
                <button type="button" disabled={!plan.image} onClick={() => setActiveFloor(plan)} className="group relative h-28 w-full bg-transparent text-left disabled:cursor-default sm:h-24" aria-label={plan.image ? `Open floor ${plan.floor} plan` : `No image for floor ${plan.floor}`}>
                  {plan.image ? (
                    <img src={plan.image} alt={`Floor ${plan.floor} plan preview`} className="h-full w-full rounded-xl object-cover object-center transition-transform duration-200 group-hover:scale-[1.03]" />
                  ) : <span className="flex h-full items-center justify-center text-sm text-muted-foreground">No image</span>}
                </button>
                <div className="sm:pt-1">
                  <h4 className="font-semibold">Floor {plan.floor}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">{floorRooms.length} room{floorRooms.length === 1 ? "" : "s"} · {floorBathrooms.length} bathroom{floorBathrooms.length === 1 ? "" : "s"}</p>
                  {plan.image && <button type="button" onClick={() => setActiveFloor(plan)} className="mt-2 text-xs font-medium text-primary hover:underline">View floor plan</button>}
                </div>
                <FloorPlanRows title="Rooms" rows={floorRooms} empty="No rooms added" />
                <FloorPlanRows title="Bathrooms" rows={floorBathrooms} empty="No bathrooms added" />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2">
          <FloorPlanRows title="Rooms" rows={rooms.filter(([name, size]) => name.trim() || size.trim())} empty="No room details added" />
          <FloorPlanRows title="Bathrooms" rows={bathrooms.filter(([name, size]) => name.trim() || size.trim())} empty="No bathroom details added" />
        </div>
      )}

      <Dialog open={activeFloor !== null} onOpenChange={(open) => { if (!open) setActiveFloor(null); }}>
        <DialogContent className="h-[84dvh] w-[90vw] max-w-[1200px] gap-0 overflow-hidden rounded-2xl border-0 p-0 sm:rounded-2xl [&>button]:z-10 [&>button]:right-4 [&>button]:top-4 [&>button]:rounded-full [&>button]:bg-white [&>button]:p-2 [&>button]:text-foreground [&>button]:opacity-100 [&>button]:hover:bg-cream">
          {activeFloor && (
            <div className="grid h-full min-h-0 md:grid-cols-[300px_minmax(0,1fr)]">
              <aside className="order-2 overflow-y-auto bg-background p-5 sm:p-6 md:order-1">
                <DialogHeader className="text-left">
                  <DialogTitle className="text-2xl">Floor {activeFloor.floor}</DialogTitle>
                  <DialogDescription>Room and bathroom details for this floor.</DialogDescription>
                </DialogHeader>
                <div className="mt-7 space-y-7">
                  <FloorPlanRows title="Rooms" rows={visibleRooms} empty="No rooms added" />
                  <FloorPlanRows title="Bathrooms" rows={visibleBathrooms} empty="No bathrooms added" />
                </div>
              </aside>
              <div className="order-1 flex min-h-0 items-center justify-center overflow-hidden bg-[#F5F3EE] p-0 md:order-2">
                <img src={activeFloor.image} alt={`Floor ${activeFloor.floor} plan full view`} className="h-full w-full object-cover" />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function FloorPlanRows({ title, rows, empty }: { title: string; rows: [string, string][]; empty: string }) {
  return (
    <div className="min-w-0">
      <h4 className="mb-1 border-b border-border pb-2 text-sm font-semibold uppercase tracking-wide">{title}</h4>
      {rows.length ? (
        <ul className="divide-y divide-border/70">
          {rows.map(([name, size], index) => (
            <li key={`${name}-${index}`} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="truncate">{name || `${title.slice(0, -1)} ${index + 1}`}</span>
              {size && <span className="shrink-0 text-muted-foreground">{size} m²</span>}
            </li>
          ))}
        </ul>
      ) : <p className="py-2 text-sm text-muted-foreground">{empty}</p>}
    </div>
  );
}

function PaymentSummary({ p, className = "" }: { p: Property; className?: string }) {
  const details = p.details;
  const plan = details?.plan?.filter(([label, value]) => label.trim() && value.trim()) ?? [];
  const downPayment = plan.find(([label]) => /down payment/i.test(label))?.[1];
  const years = p.years ? `${p.years} years` : "";
  if (!downPayment && !years) return null;
  return (
    <div className={`mt-3 flex min-h-11 items-center justify-between rounded-md bg-[#EFE6D5] px-15 py-2 text-center text-md font-semibold text-foreground ${className}`}>
      <span className="text-[#195B3B]">{downPayment}</span>
      {years && <span className="h-5 w-px shrink-0 bg-[#195B3B]" aria-hidden="true" />}
      {years && <span className="text-[#195B3B]">{years}</span>}
    </div>
  );
}

function Block({ title, rest = "", accentLast = false, level = 2, children }: { title: string; rest?: string; accentLast?: boolean; level?: 2 | 3; children: React.ReactNode }) {
  const headingClass = level === 2 ? "display-md mb-6" : "mb-5 text-2xl font-semibold tracking-tight sm:text-3xl";
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section className="mt-16" data-reveal>
      <Heading className={headingClass}>{accentLast ? <>{title}<span className="fancy">{rest}</span></> : <><span className="fancy">{title}</span>{rest}</>}</Heading>
      {children}
    </section>
  );
}
