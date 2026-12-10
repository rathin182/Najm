import {
  BadgeCheck,
  Bath,
  BedDouble,
  CarFront,
  MapPin,
  Maximize,
  MessageCircle,
  Phone,
} from "lucide-react";
import { formatCurrency, type Property } from "@/data/properties";
import { PropertyCardLink } from "@/components/site/PropertyCardLink";

const moneyUSD = (sar: number) =>
  `USD ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(sar / 3.75))} approx.`;

export function PropertyCard({
  p,
  locationBadge = false,
  cityOnly = false,
}: {
  p: Property;
  locationBadge?: boolean;
  cityOnly?: boolean;
  showPaymentSummary?: boolean;
}) {
  const href = `/properties/${p.id}`;
  const location = cityOnly ? p.city : [p.district, p.city].filter(Boolean).join(", ");
  const details = p.details;
  const plan = details?.plan?.filter(([label, value]) => label.trim() && value.trim()) ?? [];
  const downPayment =
    plan.find(([label]) => /down payment/i.test(label))?.[1] ??
    plan.find(([, value]) => /%/.test(value))?.[1];
  const duration = p.years ? `${p.years} Years` : "";
  const parking = details?.parking;
  const highlights = (p.short || "")
    .split(/[.!;|\u2022]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
  const advisor = p.assignedAgent;
  const phone = advisor?.phone?.replace(/[^+\d]/g, "") ?? "";
  const whatsapp = (advisor?.whatsapp || advisor?.phone || "").replace(/\D/g, "");
  const message = encodeURIComponent(
    `Hello, I’m interested in ${p.title} (${p.id}): ${typeof window === "undefined" ? "" : window.location.origin + href}`,
  );
  const hasPropertyDetails = !!(
    p.beds > 0 ||
    p.area > 0 ||
    p.baths > 0 ||
    (typeof parking === "number" && parking > 0)
  );
  const hasPaymentDetails = !!(downPayment || duration);
  const hasHighlights = highlights.length > 0;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-border/60 bg-secondary shadow-sm transition-shadow hover:shadow-md">
      <div className="relative z-10 aspect-[1.58/1] sm:aspect-[1.45/1] m-1">
        <PropertyCardLink href={href} className="group absolute inset-0 block">
          <img
            src={p.images[0]}
            alt={p.title}
            loading="lazy"
            width={1024}
            height={800}
            className="h-full w-full rounded-[1.35rem] object-cover transition-transform duration-500 "
          />
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ${p.status === "Ready" ? "bg-white/95 text-emerald-900" : "bg-amber-50/95 text-amber-900"}`}
            >
              {p.status === "Off-plan" ? "Off-plan" : "Ready"}
            </span>
            {locationBadge && (
              <span className="max-w-[70%] truncate rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-emerald-900 shadow-sm">
                <MapPin className="mr-1 inline h-3 w-3" />
                {location}
              </span>
            )}
          </div>
        </PropertyCardLink>
      </div>
      <div className="flex min-h-[22rem] flex-1 flex-col bg-[#ffffff] p-3 pb-1 mt-1.5 mx-1 mb-1 rounded-[1.25rem] sm:p-4 sm:pb-1">
        <PropertyCardLink href={href} className="block">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-xl font-semibold leading-tight tracking-tight text-primary sm:text-3xl">
              {formatCurrency(p.price, p.currencyCode)}
            </p>
            <span className="shrink-0 text-sm text-muted-foreground">{p.type}</span>
          </div>
          {(!p.currencyCode || p.currencyCode === "SAR") && (
            <p className="text-sm leading-tight text-muted-foreground">{moneyUSD(p.price)}</p>
          )}
          <h3 className="mt-4 line-clamp-1 text-md font-medium leading-tight sm:text-xl">
            {p.title}
          </h3>
          <p className="min-h-5 line-clamp-1 text-sm uppercase tracking-wide text-muted-foreground">
            {details?.projectName || "\u00a0"}
          </p>
        </PropertyCardLink>
        {hasPropertyDetails && (
          <div className="mt-4 flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-2 text-[11px] font-semibold text-muted-foreground sm:gap-x-3 sm:text-sm">
            {p.beds > 0 && (
              <span className="flex items-center gap-1 whitespace-nowrap">
                <BedDouble className="h-3.5 w-3.5 text-primary" />
                {p.beds} Beds
              </span>
            )}
            {p.beds > 0 &&
              (p.area > 0 || p.baths > 0 || (typeof parking === "number" && parking > 0)) && (
                <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
              )}
            {p.area > 0 && (
              <span className="flex items-center gap-1 whitespace-nowrap">
                <Maximize className="h-3.5 w-3.5 text-primary" />
                {p.area} m²
              </span>
            )}
            {p.area > 0 && (p.baths > 0 || (typeof parking === "number" && parking > 0)) && (
              <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
            )}
            {p.baths > 0 && (
              <span className="flex items-center gap-1 whitespace-nowrap">
                <Bath className="h-3.5 w-3.5 text-primary" />
                {p.baths} Baths
              </span>
            )}
            {p.baths > 0 && typeof parking === "number" && parking > 0 && (
              <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
            )}
            {typeof parking === "number" && parking > 0 && (
              <span className="flex items-center gap-1 whitespace-nowrap">
                <CarFront className="h-3.5 w-3.5 text-primary" />
                {parking} Parking
              </span>
            )}
          </div>
        )}
        {hasPaymentDetails && (
          <div className="mt-2 flex overflow-hidden rounded-sm bg-cream text-center text-sm font-semibold text-primary sm:text-md">
            <span className="flex-1 px-2 py-1.5">
              {downPayment ? `${downPayment} Down Payment` : ""}
            </span>
            {downPayment && duration && <span className="my-1 w-px bg-green-700" />}
            {duration && <span className="flex-1 px-2 py-1.5">{duration}</span>}
          </div>
        )}
        <div className="mt-3 min-h-[3.5rem] flex flex-wrap content-start items-start gap-y-1 border-b border-border/50 pb-2 text-sm leading-tight text-muted-foreground">
          {hasHighlights &&
            highlights.map((highlight, idx) => (
              <span key={`${highlight}-${idx}`} className="inline-flex items-center">
                {idx > 0 && (
                  <span className="mx-2 select-none text-muted-foreground/70" aria-hidden="true">
                    •
                  </span>
                )}
                <span className="text-sm">{highlight}</span>
              </span>
            ))}
        </div>
        <div className="mt-auto flex h-16 shrink-0 items-center gap-3 pt-2">
          {advisor?.image ? (
            <img
              src={advisor.image}
              alt={advisor.name}
              loading="lazy"
              className="h-13 w-13 rounded-full object-cover"
            />
          ) : (
            advisor && (
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {advisor.name.slice(0, 1)}
              </span>
            )
          )}
          {advisor ? (
            <PropertyCardLink href={href} className="min-w-0 flex-1">
              <span className="flex items-center gap-1 truncate text-18px font-semibold text-primary">
                {advisor.name}
                {advisor.verified && (
                  <BadgeCheck className="h-4 w-4 shrink-0" aria-label="Verified" />
                )}
              </span>
              <span className="block truncate text-[13px] text-muted-foreground">
                {advisor.role}
              </span>
            </PropertyCardLink>
          ) : (
            <span className="flex-1 text-[10px] text-muted-foreground">Contact Najm Estates</span>
          )}
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${message}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp ${advisor?.name ?? "advisor"} about ${p.title}`}
              onClick={(event) => event.stopPropagation()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream text-primary hover:bg-primary hover:text-white"
            >
              <MessageCircle className="h-[18px] w-[18px]" />
            </a>
          )}
          {phone && (
            <a
              href={`tel:${phone}`}
              aria-label={`Call ${advisor?.name ?? "advisor"}`}
              onClick={(event) => event.stopPropagation()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream text-primary hover:bg-primary hover:text-white"
            >
              <Phone className="h-[18px] w-[18px]" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
