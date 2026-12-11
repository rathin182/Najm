import { z } from "zod";
import { Prisma, type ListingType, type PropertyCategory } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { guard } from "@/lib/admin-guard";
import { listingToProperty } from "@/lib/listing-property";
import { encodeAmenity } from "@/lib/property-amenities";

const pair = z.tuple([z.string(), z.string()]);
const featureGroup = z.object({
  heading: z.string().trim().max(120),
  items: z
    .array(z.object({ label: z.string().trim().max(120), value: z.string().trim().max(300) }))
    .max(100),
});
const floorPlan = z.object({
  floor: z.number().int().positive(),
  image: z.string().max(2000),
  rooms: z.array(pair).max(100),
  bathrooms: z.array(pair).max(100),
});
const propertySchema = z
  .object({
    id: z.string().min(1).max(200),
    title: z.string().trim().min(1).max(200),
    city: z.string().trim().min(1).max(100),
    district: z.string().trim().max(150),
    countryId: z.string().min(1),
    cityId: z.string().min(1),
    locationId: z.string().min(1).nullable().optional(),
    destinationId: z.string().min(1).max(200).nullable().optional(),
    projectId: z.string().min(1).max(200).nullable().optional(),
    agentId: z.string().min(1).max(200).nullable().optional(),
    type: z.string().trim().min(1).max(100),
    price: z.number().int().positive(),
    area: z.number().positive(),
    beds: z.number().int().nonnegative(),
    baths: z.number().int().nonnegative(),
    short: z.string().max(500),
    description: z.string().max(20000),
    images: z
      .array(z.string().url().or(z.string().startsWith("/")))
      .min(1)
      .max(50),
    featured: z.boolean().optional(),
    featuredPlacement: z.enum(["PROPERTIES", "PROJECTS"]).default("PROPERTIES"),
    investment: z
      .object({ yield: z.number().nonnegative(), label: z.string().max(120) })
      .optional(),
    status: z.enum(["Ready", "Off-plan"]),
    year: z.number().int().min(1800).max(2200),
    years: z.number().int().positive().optional(),
    amenities: z
      .array(
        z.union([
          z.string().max(100),
          z.object({ name: z.string().trim().min(1).max(100), icon: z.string().min(1).max(100) }),
        ]),
      )
      .max(100),
    views: z.number().int().nonnegative().optional(),
    published: z.boolean(),
    details: z
      .object({
        plot: z.number().nonnegative(),
        floors: z.string().max(100),
        totalFloors: z.union([z.number().int().positive(), z.literal("")]).optional(),
        parking: z.number().nonnegative(),
        furnishing: z.string().max(80),
        facing: z.string().max(80),
        developer: z.string().max(200),
        deed: z.string().max(200),
        lat: z.number(),
        lng: z.number(),
        serviceCharge: z.number().nonnegative(),
        handover: z.string().max(50),
        video: z.string().max(2000),
        state: z.enum(["Sale", "Rent"]),
        rooms: z.array(pair),
        nearby: z.array(pair),
        plan: z.array(pair).max(20),
        floorPlans: z.array(floorPlan).max(100).optional(),
        features: z.array(featureGroup).max(100),
        agentName: z.string().max(200),
        agentPhone: z.string().max(80),
        seoTitle: z.string().max(200),
        seoDescription: z.string().max(500),
        annualRent: z.number().nonnegative().optional(),
        priceGrowth5yr: z.number().min(-100).max(1000).optional(),
      })
      .optional(),
  })
  .superRefine((property, context) => {
    if (property.investment) {
      if (!(property.investment.yield > 0))
        context.addIssue({
          code: "custom",
          path: ["investment", "yield"],
          message: "Gross yield is required for investment listings.",
        });
      if (!((property.details?.annualRent ?? 0) > 0))
        context.addIssue({
          code: "custom",
          path: ["details", "annualRent"],
          message: "Estimated annual rent is required for investment listings.",
        });
    }
    for (const image of property.images) {
      if (image.startsWith("/") && !image.startsWith("/properties/uploads/"))
        context.addIssue({
          code: "custom",
          path: ["images"],
          message: "Property photos must use the property uploads directory.",
        });
    }
    if (
      property.details?.video.startsWith("/") &&
      !property.details.video.startsWith("/properties/uploads/")
    )
      context.addIssue({
        code: "custom",
        path: ["details", "video"],
        message: "Uploaded video must use the property uploads directory.",
      });
  });

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 150);

export async function GET() {
  const { error } = await guard(["ADMIN"]);
  if (error) return error;
  const listings = await prisma.listing.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      media: { orderBy: { position: "asc" } },
      project: { select: { name: true } },
      location: true,
    },
  });
  return Response.json(listings.map(listingToProperty));
}

export async function POST(request: Request) {
  const { error, session } = await guard(["ADMIN"]);
  if (error) return error;
  const parsed = propertySchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid property data.",
        issues: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }
  const p = parsed.data;
  const [configuredLocation, configuredCity, configuredCountry] = await Promise.all([
    p.locationId
      ? prisma.location.findUnique({
          where: { id: p.locationId },
          include: {
            city: { select: { id: true, name: true, countryId: true } },
            country: { select: { id: true, name: true, currencyCode: true } },
          },
        })
      : null,
    prisma.city.findUnique({ where: { id: p.cityId }, select: { id: true, name: true, countryId: true } }),
    prisma.country.findUnique({ where: { id: p.countryId }, select: { id: true, name: true, currencyCode: true } }),
  ]);
  if (
    !configuredCity ||
    !configuredCountry ||
    configuredCity.countryId !== p.countryId ||
    (p.locationId &&
      (!configuredLocation ||
        configuredLocation.countryId !== p.countryId ||
        configuredLocation.cityId !== p.cityId ||
        configuredLocation.city?.countryId !== p.countryId ||
        configuredLocation.country?.id !== p.countryId))
  ) {
    return Response.json(
      { error: "Choose a location that belongs to the selected city and country." },
      { status: 400 },
    );
  }
  if (p.destinationId) {
    const destination = await prisma.destination.findUnique({
      where: { id: p.destinationId },
      select: { id: true, countryId: true, cityId: true },
    });
    if (!destination || destination.countryId !== p.countryId || destination.cityId !== p.cityId) {
      return Response.json(
        {
          error: "Choose a destination that belongs to the selected city and country, or clear it.",
        },
        { status: 400 },
      );
    }
  }
  if (
    p.projectId &&
    !(await prisma.project.findUnique({ where: { id: p.projectId }, select: { id: true } }))
  ) {
    return Response.json(
      { error: "Choose a valid project or clear the optional project field." },
      { status: 400 },
    );
  }
  if (
    p.agentId &&
    !(await prisma.agent.findUnique({ where: { id: p.agentId }, select: { id: true } }))
  ) {
    return Response.json(
      { error: "Choose a valid agent or clear the optional agent field." },
      { status: 400 },
    );
  }
  // const category: PropertyCategory = p.type.toLowerCase().includes("commercial") || ["office", "shop", "showroom", "warehouse", "industrial building", "business center", "restaurant / cafe", "co-working space"].includes(p.type.toLowerCase()) ? "COMMERCIAL" : p.type.toLowerCase().includes("land") || p.type.toLowerCase().includes("plot") ? "LAND" : "RESIDENTIAL";
  const configuredCommercial = (
    await prisma.homeSearchOption.findMany({
      where: { enabled: true, group: "commercialTypes" },
      select: { value: true },
    })
  ).map((row) => row.value.trim().toLowerCase());
  const typeKey = p.type.trim().toLowerCase();
  const category: PropertyCategory =
    configuredCommercial.includes(typeKey) ||
    typeKey.includes("commercial") ||
    [
      "office",
      "shop",
      "showroom",
      "warehouse",
      "industrial building",
      "business center",
      "restaurant / cafe",
      "co-working space",
    ].includes(typeKey)
      ? "COMMERCIAL"
      : typeKey.includes("land") || typeKey.includes("plot")
        ? "LAND"
        : "RESIDENTIAL";
  const listingType: ListingType = p.details?.state === "Rent" ? "RENT" : "SALE";
  const requestedSlug = slugify(p.id || p.title) || `property-${Date.now()}`;
  const slug = await prisma.listing
    .findFirst({
      where: { slug: requestedSlug, ownerId: { not: session!.user.id } },
      select: { id: true },
    })
    .then((conflict) =>
      conflict ? `${requestedSlug}-${slugify(p.title).slice(0, 24) || "listing"}` : requestedSlug,
    );
  const media = [
    ...p.images.map((url, position) => ({
      kind: "IMAGE" as const,
      externalUrl: url,
      position,
      isCover: position === 0,
      status: "READY" as const,
    })),
    ...(p.details?.video
      ? [
          {
            kind: p.details.video.startsWith("/")
              ? ("VIDEO_UPLOAD" as const)
              : ("VIDEO_LINK" as const),
            externalUrl: p.details.video,
            position: p.images.length,
            isCover: false,
            status: "READY" as const,
          },
        ]
      : []),
  ];
  const details = {
    ...(p.details ?? {}),
    short: p.short,
    serviceCharge: p.details?.serviceCharge ?? 0,
    paymentPlan: p.details?.plan ?? [],
    state: p.details?.state ?? "Sale",
  };
  const data = {
    ownerId: session!.user.id,
    slug,
    title: p.title,
    description: p.description || p.short,
    listingType,
    category,
    propertyType: p.type,
    price: BigInt(p.price),
    featured: !!p.featured,
    featuredPlacement: p.featuredPlacement,
    bedrooms: p.beds,
    bathrooms: p.baths,
    furnished: p.details?.furnishing.toLowerCase().includes("furnished") ?? false,
    floors: Number.parseInt(p.details?.floors ?? "", 10) || null,
    totalFloors: p.details?.totalFloors ? Number(p.details.totalFloors) : null,
    yearBuilt: p.year,
    years: p.years ?? null,
    areaSqm: Math.round(p.area),
    locality: p.district || null,
    city: configuredCity.name,
    locationId: configuredLocation?.id ?? null,
    currencyCode: configuredCountry.currencyCode,
    destinationId: p.destinationId || null,
    projectId: p.projectId || null,
    agentId: p.agentId || null,
    state: configuredCountry.name,
    latitude: p.details?.lat ?? null,
    longitude: p.details?.lng ?? null,
    isOffPlan: p.status === "Off-plan",
    amenities: p.amenities.map(encodeAmenity),
    keyFeatures: (p.details?.features ?? []).flatMap((group) =>
      group.items
        .filter((item) => item.label.trim() || item.value.trim())
        .map((item) => [group.heading, item.label, item.value].filter(Boolean).join(": ")),
    ),
    projectedYield: p.investment ? String(p.investment.yield) : null,
    tier: p.investment?.label ?? null,
    badge: p.short || null,
    details,
    status: p.published ? ("LIVE" as const) : ("DRAFT" as const),
    publishedAt: p.published ? new Date() : null,
  };
  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.listing.findUnique({ where: { slug }, select: { id: true } });
      const listingData = { ...data, details: data.details as Prisma.InputJsonValue };
      const listing = existing
        ? await tx.listing.update({ where: { slug }, data: listingData })
        : await tx.listing.create({ data: listingData });
      await tx.listingMedia.deleteMany({ where: { listingId: listing.id } });
      if (media.length)
        await tx.listingMedia.createMany({
          data: media.map((item) => ({ ...item, listingId: listing.id })),
        });
      return tx.listing.findUniqueOrThrow({
        where: { id: listing.id },
        include: {
          media: { orderBy: { position: "asc" } },
          agent: true,
          project: { select: { name: true } },
          location: true,
        },
      });
    });
    return Response.json(listingToProperty(result));
  } catch (cause) {
    console.error("Admin listing save failed", cause);
    return Response.json({ error: "Could not save this property." }, { status: 500 });
  }
}
