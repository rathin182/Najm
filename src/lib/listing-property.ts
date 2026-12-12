import type { Agent, Listing, ListingMedia } from "@/generated/prisma/client";
import type { Property } from "@/data/properties";
import type { AdminProperty, PropertyExtra } from "@/lib/admin-store";
import { normalizeAmenity } from "@/lib/property-amenities";

type ListingWithMedia = Listing & {
  media: ListingMedia[];
  agent?: Agent | null;
  project?: { name: string } | null;
  location?: {
    id: string;
    name: string;
    countryId: string | null;
    cityId: string | null;
    country?: { name: string } | null;
  } | null;
};

export function listingToProperty(listing: ListingWithMedia): AdminProperty {
  const details = (
    listing.details && typeof listing.details === "object" ? listing.details : {}
  ) as Partial<PropertyExtra>;
  const images = listing.media
    .filter((media) => media.kind === "IMAGE" && media.status === "READY")
    .map((media) => media.externalUrl ?? media.storageKey ?? "")
    .filter(Boolean);
  const property: AdminProperty = {
    id: listing.slug,
    title: listing.title,
    city: listing.city,
    ...(listing.location?.country?.name ? { country: listing.location.country.name } : {}),
    ...(listing.location?.name ? { locationName: listing.location.name } : {}),
    currencyCode: listing.currencyCode || "SAR",
    ...(listing.locationId ? { locationId: listing.locationId } : {}),
    ...(listing.location?.countryId ? { countryId: listing.location.countryId } : {}),
    ...(listing.location?.cityId ? { cityId: listing.location.cityId } : {}),
    ...(listing.destinationId ? { destinationId: listing.destinationId } : {}),
    ...(listing.agentId ? { agentId: listing.agentId } : {}),
    ...(listing.projectId ? { projectId: listing.projectId } : {}),
    district: listing.locality ?? "",
    type: (listing.propertyType ??
      (listing.category === "COMMERCIAL" ? "Commercial" : "Villa")) as Property["type"],
    totalFloors: listing.totalFloors,
    price: Number(listing.price),
    area: listing.areaSqm ?? (listing.areaSqft ? Math.round(listing.areaSqft * 0.092903) : 0),
    beds: listing.bedrooms ?? 0,
    baths: listing.bathrooms ?? 0,
    short: listing.badge ?? "",
    description: listing.description,
    images,
    featured: listing.featured,
    featuredPlacement: listing.featuredPlacement,
    status: listing.isOffPlan ? "Off-plan" : "Ready",
    year: listing.yearBuilt ?? new Date(listing.createdAt).getFullYear(),
    ...(listing.years != null ? { years: listing.years } : {}),
    amenities: listing.amenities.map(normalizeAmenity),
    views: listing.viewCount,
    published: listing.status === "LIVE",
    details: {
      ...details,
      projectName: listing.project?.name ?? details.projectName ?? details.developer,
      state: listing.listingType === "RENT" ? "Rent" : "Sale",
      video:
        listing.media.find((media) => media.kind === "VIDEO_LINK" || media.kind === "VIDEO_UPLOAD")
          ?.externalUrl ??
        details.video ??
        "",
    } as PropertyExtra,
    ...(listing.agent
      ? {
          assignedAgent: {
            id: listing.agent.id,
            name: listing.agent.name,
            role: listing.agent.role,
            age: listing.agent.age,
            experienceYears: listing.agent.experienceYears,
            review: listing.agent.review,
            verified: listing.agent.verified,
            phone: listing.agent.phone,
            whatsapp: listing.agent.whatsapp,
            email: listing.agent.email,
            languages: listing.agent.languages ?? [],
            description: listing.agent.description,
            image: listing.agent.image,
          },
        }
      : {}),
  };
  if (listing.projectedYield)
    property.investment = {
      yield: Number.parseFloat(listing.projectedYield),
      label: listing.tier ?? "Investment ready",
    };
  return property;
}
