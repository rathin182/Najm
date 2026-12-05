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
  const [rows, locations, inventory] = await Promise.all([
    prisma.homeSearchOption.findMany({
      where: { enabled: true },
      orderBy: [{ group: "asc" }, { position: "asc" }],
    }),
    prisma.location.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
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
  for (const listing of inventory) {
    const country = listing.state.trim() || "Saudi Arabia";
    const cities = (citiesByCountry[country] ??= []);
    if (
      listing.city.trim() &&
      !cities.some((city) => city.value.toLowerCase() === listing.city.trim().toLowerCase())
    ) {
      cities.push({ value: listing.city.trim(), label: listing.city.trim() });
    }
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
  const currencies: Record<string, string> = {
    "saudi arabia": "SAR",
    "united arab emirates": "AED",
    qatar: "QAR",
    kuwait: "KWD",
    bahrain: "BHD",
    oman: "OMR",
    "united states": "USD",
    "united kingdom": "GBP",
    india: "INR",
    canada: "CAD",
    australia: "AUD",
    singapore: "SGD",
  };
  options.quickFilters = {
    countries: Object.keys(citiesByCountry)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value })),
    citiesByCountry,
    propertyTypes,
    budgetCurrencyByCountry: Object.fromEntries(
      Object.keys(citiesByCountry).map((country) => [
        country,
        currencies[country.toLowerCase()] ?? "",
      ]),
    ),
  };
  return NextResponse.json(options, {
    headers: { "Cache-Control": "no-store" },
  });
}
