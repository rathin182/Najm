import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { groupHomeSearchOptions } from "@/lib/home-search-options";

export const dynamic = "force-dynamic";

export async function GET() {
  // const rows = await prisma.homeSearchOption.findMany({
  //   where: { enabled: true },
  //   orderBy: [{ group: "asc" }, { position: "asc" }],
  // });
  // return NextResponse.json(groupHomeSearchOptions(rows), {
  //   headers: { "Cache-Control": "no-store" },
  // });
  const [rows, locations, countries, cities, inventory] = await Promise.all([
    prisma.homeSearchOption.findMany({
      where: { enabled: true },
      orderBy: [{ group: "asc" }, { position: "asc" }],
    }),
    prisma.location.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.country.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, currencyCode: true },
    }),
    prisma.city.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, countryId: true },
    }),
    prisma.listing.findMany({
      where: { status: "LIVE" },
      select: { state: true, city: true, propertyType: true, category: true },
      orderBy: [{ state: "asc" }, { city: "asc" }],
    }),
  ]);
  const options = groupHomeSearchOptions(rows);
  options.locations = locations.map(({ id, name, featured, image, sortOrder }) => ({
    id,
    value: name,
    label: name,
    featured,
    image,
    sortOrder,
  }));
  const citiesByCountry: Record<string, { value: string; label: string }[]> = {};
  for (const country of countries) {
    citiesByCountry[country.name] = cities
      .filter((city) => city.countryId === country.id)
      .map((city) => ({ value: city.name, label: city.name }));
  }
  const propertyTypes = [
    ...new Set(
      inventory
        .map((listing) => listing.propertyType?.trim())
        .filter((value): value is string => !!value),
    ),
  ]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({ value, label: value }));
  options.quickFilters = {
    countries: countries.map(({ name }) => ({ value: name, label: name })),
    citiesByCountry,
    propertyTypes,
    budgetCurrencyByCountry: Object.fromEntries(
      countries.map((country) => [country.name, country.currencyCode]),
    ),
  };
  return NextResponse.json(options, {
    headers: { "Cache-Control": "no-store" },
  });
}
