import { ArrowUpRight, BadgeCheck, BanknoteArrowDown, Bath, BedDouble, MapPin, Maximize } from "lucide-react";
import { formatSAR, type Property } from "@/data/properties";
import { PropertyCardLink } from "@/components/site/PropertyCardLink";

export function PropertyCard({ p, locationBadge = false, cityOnly = false, showPaymentSummary = false }: { p: Property; locationBadge?: boolean; cityOnly?: boolean; showPaymentSummary?: boolean }) {
  const href = `/properties/${p.id}`;
  const locationText = cityOnly ? p.city : `${p.district}, ${p.city}`;
  const downPaymentPercent = p.status === "Off-plan" ? 10 : 20;
  const remainingPercent = 100 - downPaymentPercent;
  return (
    <PropertyCardLink href={href} className="group block">
      <div className="relative z-10 aspect-[4/3.4] rounded-[1.75rem] bg-secondary">
        <div className="absolute inset-0 overflow-hidden rounded-[1.75rem]">
          <img src={p.images[0]} alt={p.title} loading="lazy" width={1024} height={800}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
        </div>
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
          <span className={`max-w-full truncate rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-md ${p.status === "Ready" ? "bg-white/90 text-emerald-900" : "bg-amber-50/95 text-amber-900"}`}>
            {p.status}
          </span>
          {locationBadge && <span className="max-w-[70%] truncate rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-900 shadow-sm backdrop-blur-md">{locationText}</span>}
        </div>
        {p.assignedAgent && (
          <div className="absolute bottom-0 left-4 z-20 translate-y-1/2">
            {p.assignedAgent.image ? (
              <img src={p.assignedAgent.image} alt={p.assignedAgent.name} loading="lazy" className="h-16 w-16 rounded-full border-2 border-white object-cover shadow-md" />
            ) : (
              <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-primary text-lg font-medium text-primary-foreground shadow-md">
                {([...(p.assignedAgent.name ?? "A")][0] ?? "A").toUpperCase()}
              </span>
            )}
          </div>
        )}
        <span className="absolute bottom-4 right-4 flex h-12 w-12 translate-y-3 scale-75 items-center justify-center rounded-full bg-background text-foreground opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
          <ArrowUpRight className="h-5 w-5" />
        </span>
      </div>
      {p.assignedAgent && (
        <div className="relative z-0 flex h-16 items-center rounded-b-[1.5rem] bg-background pt-8 pl-3 pr-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1 truncate text-sm font-semibold text-primary">
              <span className="truncate">{p.assignedAgent.name}</span>
              {p.assignedAgent.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified agent" />}
            </p>
            <p className="truncate text-xs text-muted-foreground">{p.assignedAgent.role || "Property Advisor"}</p>
          </div>
        </div>
      )}
      <div className={`px-1 ${p.assignedAgent ? "pt-2" : "pt-5"}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-2xl font-medium tracking-tight text-primary">{formatSAR(p.price)}</p>
          <span className="shrink-0 text-sm text-muted-foreground">{p.type}</span>
        </div>
        <h3 className="mt-1 line-clamp-2 text-lg font-medium leading-snug tracking-tight">{p.title}</h3>
        {showPaymentSummary ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <BanknoteArrowDown className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Down payment: {downPaymentPercent}%</span>
            <span>Remaining: {remainingPercent}%</span>
          </div>
        ) : (
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{p.district}, {p.city}</p>
        )}
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.short}</p>
        <div className="mt-4 flex items-center gap-5 whitespace-nowrap text-sm">
          {p.beds > 0 && <span className="flex items-center gap-1.5"><BedDouble className="h-4 w-4 text-primary" />{p.beds} Beds</span>}
          <span className="flex items-center gap-1.5"><Maximize className="h-4 w-4 text-primary" />{p.area} m²</span>
          <span className="flex items-center gap-1.5"><Bath className="h-4 w-4 text-primary" />{p.baths} Baths</span>
        </div>
      </div>
    </PropertyCardLink>
  );
}

