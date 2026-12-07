"use client";

import type { Property } from "@/data/properties";
import { PropertyCard } from "@/components/site/PropertyCard";

export function ProjectPropertyGrid({ properties }: { properties: Property[] }) {
  return (
    <div className="mt-8 grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
      {properties.map((property) => (
        <PropertyCard key={property.id} p={property} locationBadge />
      ))}
    </div>
  );
}
