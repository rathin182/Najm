"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  CheckCircle2,
  GripVertical,
  Home,
  ImagePlus,
  MapPin,
  Maximize,
  Plus,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { formatCurrency, propertyDetails, type Property } from "@/data/properties";
import {
  newId,
  useAdmin,
  type AdminProperty,
  type FeatureGroup,
  type Pair,
  type PropertyExtra,
  type PropertyFloorPlan,
} from "@/lib/admin-store";
import { CATEGORY_TYPES } from "@/lib/property-categories";
import type { HomeSearchOptions } from "@/lib/home-search-options";
import { CATEGORY_GROUPS } from "@/lib/home-search-options";
import { SavingOverlay } from "@/components/admin/EditorParts";
import { PropertyAmenitiesEditor } from "@/components/admin/PropertyAmenitiesEditor";
import { normalizeAmenity } from "@/lib/property-amenities";

type DestinationOption = {
  id: string;
  name: string;
  countryId: string | null;
  cityId: string | null;
  country: { id: string; name: string } | null;
  city: { id: string; name: string } | null;
};
type ProjectOption = { id: string; name: string; city: string; published: boolean };
type AgentOption = { id: string; name: string; verified: boolean };
type CountryOption = { id: string; name: string; countryCode: string; currencyCode: string };
type CityOption = { id: string; name: string; countryId: string };
type LocationOption = {
  id: string;
  name: string;
  countryId: string | null;
  cityId: string | null;
  country: CountryOption | null;
  city: CityOption | null;
};

export function blankProperty(): AdminProperty {
  return {
    id: newId(),
    title: "",
    city: "",
    district: "",
    type: "Villa",
    price: 0,
    area: 0,
    beds: 0,
    baths: 0,
    short: "",
    description: "",
    images: [],
    status: "Ready",
    year: new Date().getFullYear(),
    amenities: [],
    featuredPlacement: "PROPERTIES",
    views: 0,
    published: true,
  };
}

function extraFor(p: AdminProperty): PropertyExtra {
  const d = propertyDetails(p);
  const empty = !p.title;
  const base: PropertyExtra = {
    plot: empty ? 0 : d.plot,
    floors: empty ? "" : d.floors,
    totalFloors: empty ? "" : (p as AdminProperty & { totalFloors?: number | null }).totalFloors ?? "",
    parking: empty ? 0 : d.parking,
    furnishing: empty ? "Unfurnished" : d.furnishing,
    facing: empty ? "North" : d.facing,
    developer: empty ? "" : d.developer,
    deed: empty ? "" : d.deed,
    lat: d.lat,
    lng: d.lng,
    serviceCharge: 0,
    handover: "",
    video: "",
    state: "Sale",
    rooms: (empty ? [["", ""]] : d.rooms) as Pair[],
    nearby: (empty ? [["", ""]] : d.nearby) as Pair[],
    plan: (empty ? [] : d.plan) as Pair[],
    features: [],
    agentName: "",
    agentPhone: "",
    seoTitle: "",
    seoDescription: "",
  };
  if (!p.details) return base;
  // Saved listings can miss fields (older records, null values). Fill every gap from the defaults
  // so the editor never reads `undefined.map(...)` / `undefined.startsWith(...)` and crashes.
  const saved = Object.fromEntries(
    Object.entries(p.details).filter(([, v]) => v !== null && v !== undefined),
  ) as Partial<PropertyExtra>;
  const merged = { ...base, ...saved } as PropertyExtra;
  if (merged.state !== "Sale" && merged.state !== "Rent") merged.state = "Sale";
  for (const k of ["rooms", "nearby", "plan"] as const) {
    if (!Array.isArray(merged[k])) (merged as Record<string, unknown>)[k] = base[k];
  }
  // Before grouped features, this field was a flat list of tags. Preserve those
  // values when an older listing is opened and saved in the new editor.
  const savedFeatures = (p.details as { features?: unknown } | undefined)?.features;
  if (
    Array.isArray(savedFeatures) &&
    savedFeatures.every((feature) => typeof feature === "string")
  ) {
    merged.features = savedFeatures.length
      ? [
          {
            heading: "Features & finishes",
            items: savedFeatures.map((value, index) => ({ label: `Feature ${index + 1}`, value })),
          },
        ]
      : [];
  } else if (!Array.isArray(merged.features)) {
    merged.features = base.features;
  } else {
    merged.features = merged.features.filter((group): group is FeatureGroup =>
      Boolean(group && typeof group.heading === "string" && Array.isArray(group.items)),
    );
  }
  if (typeof merged.video !== "string") merged.video = "";
  if (typeof merged.handover !== "string") merged.handover = "";
  return merged;
}

const SECTIONS = [
  "Photos",
  "Basics",
  "Price & size",
  "Description",
  "Specifications",
  "Rooms",
  "Amenities",
  "Payment plan",
  "Location",
  "Agent & SEO",
  "Investment",
  "Visibility",
] as const;
const PAYMENT_STAGES = ["Down payment", "During Construction", "On handover"] as const;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-");
const EDITOR_CATEGORY_TYPES = {
  Commercial: CATEGORY_TYPES.commercial,
  Residential: CATEGORY_TYPES.residential,
} as const;

export function PropertyEditor({ initial }: { initial: AdminProperty }) {
  const { properties, saveProperty } = useAdmin();
  const router = useRouter();
  const [loadedFromApi, setLoadedFromApi] = useState(false);
  const isNew = !properties.some((p) => p.id === initial.id) && !loadedFromApi;
  const [p, setP] = useState<AdminProperty>(() => ({
    ...initial,
    amenities: initial.amenities.map(normalizeAmenity),
  }));
  const [category, setCategory] = useState<keyof typeof EDITOR_CATEGORY_TYPES>(
    p.type === "Commercial" ? "Commercial" : "Residential",
  );
  const [categoryTypes, setCategoryTypes] = useState<{
    Commercial: string[];
    Residential: string[];
  }>({
    Commercial: [...EDITOR_CATEGORY_TYPES.Commercial],
    Residential: [...EDITOR_CATEGORY_TYPES.Residential],
  });
  const [multiFloorTypes, setMultiFloorTypes] = useState<{ Commercial: string[]; Residential: string[] }>({ Commercial: [], Residential: [] });
  const [locationOptions, setLocationOptions] = useState<LocationOption[]>([]);
  const [countryOptions, setCountryOptions] = useState<CountryOption[]>([]);
  const [cityOptions, setCityOptions] = useState<CityOption[]>([]);
  const [geoLoading, setGeoLoading] = useState(true);
  const [destinations, setDestinations] = useState<DestinationOption[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [x, setX] = useState<PropertyExtra>(() => extraFor(initial));
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("Saving changes…");
  const currencyCode = p.currencyCode || "SAR";
  const [bathrooms, setBathrooms] = useState<Pair[]>(
    () =>
      (Array.isArray((initial.details as { bathrooms?: Pair[] } | undefined)?.bathrooms)
        ? (initial.details as { bathrooms: Pair[] }).bathrooms
        : null) ?? Array.from({ length: initial.baths || 0 }, () => ["Bathroom", ""] as Pair),
  );
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [floorPlans, setFloorPlans] = useState<PropertyFloorPlan[]>(() => {
    const saved = (initial.details as { floorPlans?: PropertyFloorPlan[] } | undefined)?.floorPlans;
    return Array.isArray(saved) ? saved : [];
  });
  useEffect(() => {
    let cancelled = false;
    fetch("/api/home-search-options", { cache: "no-store" })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<HomeSearchOptions>)
          : Promise.reject(new Error("Could not load property types.")),
      )
      .then((options) => {
        if (cancelled) return;
        setCategoryTypes({
          Residential: options[CATEGORY_GROUPS.residential].map((option) => option.value),
          Commercial: options[CATEGORY_GROUPS.commercial].map((option) => option.value),
        });
        setMultiFloorTypes({
          Residential: options[CATEGORY_GROUPS.residential].filter((option) => option.multiFloor).map((option) => option.value),
          Commercial: options[CATEGORY_GROUPS.commercial].filter((option) => option.multiFloor).map((option) => option.value),
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/admin/countries", { cache: "no-store", credentials: "include" }),
      fetch("/api/admin/cities", { cache: "no-store", credentials: "include" }),
      fetch("/api/admin/locations", { cache: "no-store", credentials: "include" }),
    ])
      .then(async ([countryResponse, cityResponse, locationResponse]) => {
        const [countries, cities, locations] = await Promise.all([
          countryResponse.json(),
          cityResponse.json(),
          locationResponse.json(),
        ]);
        if (!countryResponse.ok || !cityResponse.ok || !locationResponse.ok)
          throw new Error("Could not load country, city, and location options.");
        if (cancelled) return;
        setCountryOptions(countries);
        setCityOptions(cities);
        setLocationOptions(locations);
        // Older listings may have city and country display names without saved
        // geography IDs. Recover the selectors from the managed city records.
        setP((current) => {
          const cityMatch = cities.find(
            (city: CityOption) => city.name.trim().toLowerCase() === current.city.trim().toLowerCase(),
          );
          const countryId = current.countryId ?? cityMatch?.countryId;
          const cityId = current.cityId ?? cityMatch?.id;
          if (!countryId && !cityId) return current;
          return {
            ...current,
            ...(countryId ? { countryId } : {}),
            ...(cityId ? { cityId } : {}),
            currencyCode:
              countries.find((country: CountryOption) => country.id === countryId)?.currencyCode ??
              current.currencyCode ??
              "SAR",
          };
        });
      })
      .catch((error) => {
        if (!cancelled)
          toast.error(error instanceof Error ? error.message : "Could not load location options.");
      })
      .finally(() => {
        if (!cancelled) setGeoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/agents", { cache: "no-store", credentials: "include" })
      .then((response) =>
        response.ok ? (response.json() as Promise<AgentOption[]>) : Promise.reject(),
      )
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) setAgents(rows);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/destinations", { cache: "no-store", credentials: "include" })
      .then((response) =>
        response.ok ? (response.json() as Promise<DestinationOption[]>) : Promise.reject(),
      )
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) setDestinations(rows);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/projects", { cache: "no-store", credentials: "include" })
      .then((response) =>
        response.ok ? (response.json() as Promise<ProjectOption[]>) : Promise.reject(),
      )
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) setProjects(rows);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (properties.some((property) => property.id === initial.id) || !initial.title) return;
    let cancelled = false;
    fetch(`/api/admin/listings/${encodeURIComponent(initial.id)}`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load listing details.");
        return response.json() as Promise<AdminProperty>;
      })
      .then((listing) => {
        if (cancelled) return;
        setP(listing);
        setX(extraFor(listing));
        const savedPlans = (listing.details as { floorPlans?: PropertyFloorPlan[] } | undefined)?.floorPlans;
        setFloorPlans(Array.isArray(savedPlans) ? savedPlans : []);
        setBathrooms(
          Array.isArray((listing.details as { bathrooms?: Pair[] } | undefined)?.bathrooms)
            ? (listing.details as { bathrooms: Pair[] }).bathrooms
            : [],
        );
        setLoadedFromApi(true);
      })
      .catch(() => toast.error("Could not load the saved property."));
    return () => {
      cancelled = true;
    };
  }, [initial.id, initial.title, properties]);
  const set = <K extends keyof AdminProperty>(k: K, v: AdminProperty[K]) =>
    setP((c) => ({ ...c, [k]: v }));
  const setE = <K extends keyof PropertyExtra>(k: K, v: PropertyExtra[K]) =>
    setX((c) => ({ ...c, [k]: v }));
  const multiFloorEnabled = multiFloorTypes[category].some((value) => value.toLowerCase() === p.type.toLowerCase());
  const uploadFloorImage = async (file: File) => {
    setBusyLabel("Uploading floor plan image…");
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", credentials: "include", body: form });
      const result = await response.json();
      if (!response.ok || result.kind !== "image" || typeof result.url !== "string")
        throw new Error(result.error ?? "Could not upload floor plan image.");
      return result.url as string;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload floor plan image.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const selectedLocation = locationOptions.find((location) => location.id === p.locationId);
    const validGeography = Boolean(p.countryId && p.cityId);
    const validLocation =
      !p.locationId ||
      Boolean(
        selectedLocation &&
          selectedLocation.countryId === p.countryId &&
          selectedLocation.cityId === p.cityId,
      );
    const missing = [
      !p.title.trim() && "title",
      (!validGeography || !validLocation) && "country and city, with a matching location if selected",
      !p.district.trim() && "district",
      p.price <= 0 && "price",
      p.area <= 0 && "area",
      p.images.length === 0 && "a photo",
      p.investment && !((p.investment.yield ?? 0) > 0) && "gross yield (investment)",
      p.investment && !((x.annualRent ?? 0) > 0) && "estimated annual rent (investment)",
    ].filter(Boolean);
    if (missing.length) {
      toast.error(`Please add ${missing.join(", ")}`);
      return;
    }
    const clean = (l: Pair[]) => l.filter(([a, b]) => a.trim() || b.trim());
    let navigating = false;
    setBusyLabel(isNew ? "Creating property…" : "Saving changes…");
    setBusy(true);
    try {
      const property = {
        ...p,
        amenities: p.amenities
          .map(normalizeAmenity)
          .filter((amenity) => amenity.name.trim())
          .map((amenity) => ({ ...amenity, name: amenity.name.trim() })),
        description: p.description || p.short,
        details: {
          ...x,
          annualRent: p.investment ? x.annualRent : undefined,
          priceGrowth5yr: p.investment ? x.priceGrowth5yr : undefined,
          rooms: clean(x.rooms),
          nearby: clean(x.nearby),
          plan: clean(x.plan),
          bathrooms: clean(bathrooms),
          floorPlans: multiFloorEnabled ? undefined : floorPlans,
        },
      };
      const response = await fetch("/api/admin/listings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(property),
      });
      const result = await response.json();
      if (!response.ok) {
        const validationDetails = Array.isArray(result.issues)
          ? result.issues
              .map((issue: { field?: unknown; message?: unknown }) => {
                const field = typeof issue.field === "string" ? issue.field : "";
                const message = typeof issue.message === "string" ? issue.message : "";
                return [field, message].filter(Boolean).join(": ");
              })
              .filter(Boolean)
              .join("\n")
          : "";
        if (validationDetails) {
          toast.error(result.error ?? "Could not save property.", {
            description: validationDetails,
            duration: 12000,
          });
        } else {
          toast.error(result.error ?? "Could not save property.");
        }
        return;
      }
      saveProperty(result as AdminProperty);
      toast.success(isNew ? "Property added" : "Changes saved");
      navigating = true;
      router.push("/admin/properties");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save property.");
    } finally {
      if (!navigating) setBusy(false);
    }
  };

  const uploadFiles = async (files: File[], expectedKind: "image" | "video") => {
    setBusyLabel(expectedKind === "image" ? "Uploading photos…" : "Uploading video…");
    setBusy(true);
    try {
      const uploaded = await Promise.all(
        files.map(async (file) => {
          const form = new FormData();
          form.set("file", file);
          const response = await fetch("/api/admin/uploads", {
            method: "POST",
            credentials: "include",
            body: form,
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error ?? `Could not upload ${file.name}.`);
          if (result.kind !== expectedKind || typeof result.url !== "string")
            throw new Error(`Unexpected upload response for ${file.name}.`);
          return result.url as string;
        }),
      );
      if (expectedKind === "image")
        setP((current) => ({ ...current, images: [...current.images, ...uploaded] }));
      else setE("video", uploaded[0] ?? "");
      toast.success(expectedKind === "image" ? "Photos uploaded" : "Video uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {busy && <SavingOverlay label={busyLabel} />}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Link
          href="/admin/properties"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-background hover:bg-cream"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="mr-auto">
          <h1 className="text-4xl font-medium tracking-tight">
            {isNew ? "Add property" : "Edit property"}
          </h1>
          <p className="text-muted-foreground">
            {isNew ? "Fill in every detail buyers see on the listing page." : p.title}
          </p>
        </div>
        <Link href="/admin/properties" className="rounded-full bg-background px-6 py-3">
          Cancel
        </Link>
        <button
          onClick={save}
          disabled={busy}
          className="rounded-full bg-primary px-6 py-3 text-primary-foreground hover:bg-ink disabled:opacity-60"
        >
          {busy ? "Saving…" : isNew ? "Publish property" : "Save changes"}
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[200px_1fr_340px]">
        <nav className="hidden xl:block">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map((s) => (
              <li key={s}>
                <a
                  href={`#${slug(s)}`}
                  className="block rounded-full px-4 py-2 text-sm text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  {s}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          <Section
            title="Photos"
            hint="Upload from your computer. The first photo is the cover; use the arrows to reorder."
          >
            <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-4">
              {p.images.map((src, i) => (
                <div key={i} className="group relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {i === 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-background px-3 py-1 text-xs">
                      Cover
                    </span>
                  )}
                  <div className="absolute inset-x-2 bottom-2 flex justify-between transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => {
                        const a = [...p.images];
                        [a[i - 1], a[i]] = [a[i]!, a[i - 1]!];
                        set("images", a);
                      }}
                      className="rounded-full bg-background p-1.5 disabled:opacity-30"
                      aria-label="Move left"
                    >
                      <GripVertical className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        set(
                          "images",
                          p.images.filter((_, j) => j !== i),
                        )
                      }
                      className="rounded-full bg-background p-1.5 text-destructive"
                      aria-label="Remove photo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl bg-cream text-muted-foreground hover:bg-muted">
                <ImagePlus className="h-7 w-7" />
                <span className="text-sm">Upload photos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    await uploadFiles(files, "image");
                  }}
                />
              </label>
            </div>
          </Section>

          <Section title="Basics">
            <F label="Title" wide>
              <input
                className="field"
                value={p.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Al Noor Signature Villa"
              />
            </F>
            <div className="sm:col-span-2">
              <p className="mb-2 px-1 text-sm text-muted-foreground">Property Category</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["Residential", "Commercial"] as const).map((value) => {
                  const selected = category === value;
                  const CategoryIcon = value === "Residential" ? Home : Building2;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setCategory(value)}
                      aria-pressed={selected}
                      className={`rounded-2xl border p-4 text-left transition-colors ${selected ? "border-primary bg-primary/5" : "border-border bg-cream hover:border-primary/40"}`}
                    >
                      <span className="mb-3 flex items-center justify-between">
                        <CategoryIcon
                          className={`h-5 w-5 ${selected ? "text-primary" : "text-muted-foreground"}`}
                        />
                        {selected && <CheckCircle2 className="h-4 w-4 text-primary" />}
                      </span>
                      <span className="block font-medium">{value}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {value === "Residential"
                          ? "Homes, apartments, villas and plots"
                          : "Offices, shops and business spaces"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="sm:col-span-2">
              <p className="mb-2 px-1 text-sm text-muted-foreground">Property Type</p>
              <div className="rounded-2xl bg-cream p-4">
                <select
                  className="w-full border-0 bg-transparent py-1 outline-none"
                  value={categoryTypes[category].includes(p.type as never) ? p.type : ""}
                  onChange={(e) => set("type", e.target.value as Property["type"])}
                >
                  <option value="" disabled>
                    Select property type
                  </option>
                  {categoryTypes[category].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <div className="mt-3 grid grid-cols-1 gap-x-4 border-t border-border/60 pt-3 sm:grid-cols-2">
                  {categoryTypes[category].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set("type", t as Property["type"])}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${p.type === t ? "font-medium text-primary" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      <span
                        className={`h-3 w-3 rounded-full ${p.type === t ? "bg-primary" : "bg-muted-foreground/50"}`}
                      />
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <F label="Status">
              <select
                className="field"
                value={p.status}
                onChange={(e) => set("status", e.target.value as Property["status"])}
              >
                <option>Ready</option>
                <option>Off-plan</option>
              </select>
            </F>
            <F label="Country">
              <select
                className="field"
                value={p.countryId ?? ""}
                disabled={geoLoading}
                onChange={(e) => {
                  const country = countryOptions.find((option) => option.id === e.target.value);
                  set("countryId", e.target.value || undefined);
                  set("currencyCode", country?.currencyCode || "SAR");
                  set("cityId", undefined);
                  set("locationId", undefined);
                  set("destinationId", undefined);
                  set("city", "");
                }}
              >
                <option value="">Select a country</option>
                {countryOptions.map((country) => (
                  <option key={country.id} value={country.id}>
                    {country.name} ({country.countryCode})
                  </option>
                ))}
              </select>
            </F>
            <F label="City">
              <select
                className="field"
                value={p.cityId ?? ""}
                disabled={!p.countryId || geoLoading}
                onChange={(e) => {
                  const city = cityOptions.find((option) => option.id === e.target.value);
                  set("cityId", city?.id);
                  set("city", city?.name ?? "");
                  set("locationId", undefined);
                  set("destinationId", undefined);
                }}
              >
                <option value="">{p.countryId ? "Select a city" : "Select a country first"}</option>
                {cityOptions
                  .filter((city) => city.countryId === p.countryId)
                  .map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
              </select>
            </F>
            <F label="Location (optional)">
              <select
                className="field"
                value={p.locationId ?? ""}
                disabled={!p.countryId || !p.cityId || geoLoading}
                onChange={(e) => set("locationId", e.target.value || undefined)}
              >
                <option value="">{p.cityId ? "No location selected" : "Select a city first"}</option>
                {locationOptions
                  .filter(
                    (location) =>
                      location.countryId === p.countryId && location.cityId === p.cityId,
                  )
                  .map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
              </select>
              {p.cityId &&
                !locationOptions.some(
                  (location) => location.countryId === p.countryId && location.cityId === p.cityId,
                ) && (
                  <span className="text-xs text-muted-foreground">
                    No locations for this city yet. Add one in Admin → Locations.
                  </span>
                )}
            </F>
            <F label="Destination (optional)">
              <select
                className="field"
                value={p.destinationId ?? ""}
                onChange={(event) => set("destinationId", event.target.value || undefined)}
                disabled={!p.countryId || !p.cityId}
              >
                <option value="">
                  {p.cityId ? "No destination" : "Select a country and city first"}
                </option>
                {destinations
                  .filter(
                    (destination) =>
                      destination.countryId === p.countryId && destination.cityId === p.cityId,
                  )
                  .map((destination) => (
                    <option key={destination.id} value={destination.id}>
                      {destination.name} · {destination.city?.name}, {destination.country?.name}
                    </option>
                  ))}
              </select>
              <span className="text-xs text-muted-foreground">
                Only destinations for this country and city are shown.
              </span>
            </F>
            <F label="Project (optional)">
              <select
                className="field"
                value={p.projectId ?? ""}
                onChange={(event) => set("projectId", event.target.value || undefined)}
              >
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                    {project.city ? ` · ${project.city}` : ""}
                    {project.published ? "" : " · Draft"}
                  </option>
                ))}
              </select>
              <span className="text-xs text-muted-foreground">
                Choose a project managed in Admin → Projects, or leave unassigned.
              </span>
            </F>
            <F label="District">
              <input
                className="field"
                value={p.district}
                onChange={(e) => set("district", e.target.value)}
                placeholder="e.g. Al Malqa"
              />
            </F>
            <F label="Year built / completion">
              <input
                className="field"
                type="number"
                value={p.year}
                onChange={(e) => set("year", Number(e.target.value))}
              />
            </F>
            <F label="Developer">
              <input
                className="field"
                value={x.developer}
                onChange={(e) => setE("developer", e.target.value)}
              />
            </F>
            <F label="Property state">
              <select
                className="field"
                value={x.state}
                onChange={(e) => setE("state", e.target.value as "Sale" | "Rent")}
              >
                <option value="Sale">For sale</option>
                <option value="Rent">For rent</option>
              </select>
            </F>
          </Section>

          <Section title="Price & size">
            <F label={`Price (${currencyCode})`}>
              <input
                className="field"
                type="number"
                min={0}
                value={p.price || ""}
                onChange={(e) => set("price", Number(e.target.value))}
              />
            </F>
            <F label={`Service charge (${currencyCode} / year)`}>
              <input
                className="field"
                type="number"
                min={0}
                value={x.serviceCharge || ""}
                onChange={(e) => setE("serviceCharge", Number(e.target.value))}
              />
            </F>
            <F label="Built-up area (m²)">
              <input
                className="field"
                type="number"
                min={0}
                value={p.area || ""}
                onChange={(e) => set("area", Number(e.target.value))}
              />
            </F>
            <F label="Plot size (m²)">
              <input
                className="field"
                type="number"
                min={0}
                value={x.plot || ""}
                onChange={(e) => setE("plot", Number(e.target.value))}
              />
            </F>
            <F label="Bedrooms">
              <input
                className="field"
                type="number"
                min={0}
                value={p.beds}
                onChange={(e) => set("beds", Number(e.target.value))}
              />
            </F>
            <F label="Bathrooms">
              <input
                className="field"
                type="number"
                min={0}
                value={p.baths}
                onChange={(e) => set("baths", Number(e.target.value))}
              />
            </F>
            <F label="Price per m²">
              <div className="field text-muted-foreground">
                {p.price && p.area
                  ? formatCurrency(Math.round(p.price / p.area), currencyCode)
                  : "Calculated automatically"}
              </div>
            </F>
          </Section>

          <Section title="Description">
            <F label="Short description (shown on cards)" wide>
              <input
                className="field"
                maxLength={140}
                value={p.short}
                onChange={(e) => set("short", e.target.value)}
              />
            </F>
            <F label="Full description" wide>
              <textarea
                className="field resize-none rounded-[1.5rem]"
                rows={7}
                value={p.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </F>
            <F label="Video tour link (optional)" wide>
              <input
                className="field"
                value={x.video.startsWith("/") ? "" : x.video}
                onChange={(e) => setE("video", e.target.value)}
                placeholder="https://youtube.com/…"
              />
              <span className="text-xs text-muted-foreground">
                Or upload an MP4, MOV, WebM or Ogg video (up to 100 MB).
              </span>
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm,video/ogg"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) await uploadFiles([file], "video");
                }}
              />
              <button
                type="button"
                disabled={!x.video.startsWith("/")}
                onClick={() => setE("video", "")}
                className="w-fit text-sm text-destructive disabled:hidden"
              >
                Remove uploaded video
              </button>
            </F>
          </Section>

          <Section title="Specifications">
            <F label="Floors / level">
              <input
                className="field"
                value={x.floors}
                onChange={(e) => setE("floors", e.target.value)}
                placeholder="e.g. 2 levels or Floor 21"
              />
            </F>
            {multiFloorTypes[category].some((value) => value.toLowerCase() === p.type.toLowerCase()) && (
              <F label="Total floors">
                <input
                  className="field"
                  type="number"
                  min={1}
                  step={1}
                  value={x.totalFloors}
                  onChange={(event) => setE("totalFloors", event.target.value === "" ? "" : Number(event.target.value))}
                  placeholder="Enter total floors"
                />
              </F>
            )}
            <F label="Parking spaces">
              <input
                className="field"
                type="number"
                min={0}
                value={x.parking}
                onChange={(e) => setE("parking", Number(e.target.value))}
              />
            </F>
            <F label="Furnishing">
              <select
                className="field"
                value={x.furnishing}
                onChange={(e) => setE("furnishing", e.target.value)}
              >
                {["Unfurnished", "Semi furnished", "Fully furnished"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </F>
            <F label="Facing">
              <select
                className="field"
                value={x.facing}
                onChange={(e) => setE("facing", e.target.value)}
              >
                {[
                  "North",
                  "North-east",
                  "East",
                  "South-east",
                  "South",
                  "South-west",
                  "West",
                  "North-west",
                ].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </F>
            <F label="Title deed number">
              <input
                className="field"
                value={x.deed}
                onChange={(e) => setE("deed", e.target.value)}
              />
            </F>
            <F label="Handover date (off-plan)">
              <input
                className="field"
                type="month"
                value={x.handover}
                onChange={(e) => setE("handover", e.target.value)}
              />
            </F>
          </Section>

          {multiFloorEnabled ? (
            <RoomsLivingSpaces
              list={x.rooms}
              onChange={(v) => setE("rooms", v)}
              bathrooms={bathrooms}
              onBathroomsChange={setBathrooms}
            />
          ) : (
            <PerFloorPlans
              plans={floorPlans}
              setPlans={setFloorPlans}
              selectedFloor={selectedFloor}
              setSelectedFloor={setSelectedFloor}
              floorCount={Math.min(100, Math.max(1, Number.parseInt(x.floors, 10) || 1))}
              uploadImage={uploadFloorImage}
            />
          )}

          <Section title="Amenities" hint="Add a name and choose its Lucide icon.">
            <PropertyAmenitiesEditor values={p.amenities} onChange={(v) => set("amenities", v)} />
            <FeatureGroupsEditor
              groups={x.features}
              onChange={(features) => setE("features", features)}
            />
          </Section>

          <Section title="Payment plan">
            <p className="text-sm text-muted-foreground sm:col-span-2">
              Add the percentages that apply. Leave any stage blank if it does not apply.
            </p>
            {PAYMENT_STAGES.map((stage) => {
              const value = x.plan.find(([label]) => label.trim().toLowerCase() === stage.toLowerCase())?.[1] ?? "";
              return (
                <F key={stage} label={stage}>
                  <div className="relative">
                    <input
                      className="field pr-10"
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      inputMode="decimal"
                      value={value.replace(/\s*%\s*$/, "")}
                      onChange={(e) => {
                        const next = x.plan.filter(([label]) => label.trim().toLowerCase() !== stage.toLowerCase());
                        if (e.target.value.trim()) next.push([stage, `${e.target.value.trim()}%`]);
                        setE("plan", next);
                      }}
                      placeholder="Optional"
                      aria-label={`${stage} percentage (optional)`}
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                  </div>
                </F>
              );
            })}
            <F label="Years (optional)">
              <input
                className="field"
                type="number"
                min={1}
                value={p.years ?? ""}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value) set("years", Number(value));
                  else {
                    const { years: _years, ...property } = p;
                    setP(property);
                  }
                }}
                placeholder="e.g. 5"
              />
            </F>
          </Section>

          <Section title="Location">
            <F label="Latitude">
              <input
                className="field"
                type="number"
                step="0.0001"
                value={x.lat}
                onChange={(e) => setE("lat", Number(e.target.value))}
              />
            </F>
            <F label="Longitude">
              <input
                className="field"
                type="number"
                step="0.0001"
                value={x.lng}
                onChange={(e) => setE("lng", Number(e.target.value))}
              />
            </F>
            <div className="sm:col-span-2 overflow-hidden rounded-2xl">
              <iframe
                title="Map preview"
                className="h-64 w-full"
                loading="lazy"
                src={`https://maps.google.com/maps?q=${x.lat},${x.lng}&z=14&output=embed`}
              />
            </div>
            <div className="sm:col-span-2">
              <p className="mb-2 px-1 text-sm text-muted-foreground">Nearby places</p>
              <Pairs list={x.nearby} onChange={(v) => setE("nearby", v)} a="Place" b="Distance" />
            </div>
          </Section>

          <Section title="Agent & SEO">
            <F label="Assigned agent (optional)" wide>
              <select
                className="field"
                value={p.agentId ?? ""}
                onChange={(event) => set("agentId", event.target.value || undefined)}
              >
                <option value="">No assigned agent</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                    {agent.verified ? " · Verified" : ""}
                  </option>
                ))}
              </select>
              <span className="text-xs text-muted-foreground">
                Choose an agent from Admin → Agents. Leaving this empty is fine.
              </span>
            </F>
            <F label="Search title" wide>
              <input
                className="field"
                value={x.seoTitle}
                onChange={(e) => setE("seoTitle", e.target.value)}
                placeholder={p.title || "Shown in Google results"}
              />
            </F>
            <F label="Search description" wide>
              <textarea
                className="field resize-none rounded-[1.5rem]"
                rows={2}
                value={x.seoDescription}
                onChange={(e) => setE("seoDescription", e.target.value)}
                placeholder={p.short}
              />
            </F>
          </Section>

          <Section title="Investment">
            <label className="flex items-center justify-between gap-4 rounded-2xl bg-cream p-5 sm:col-span-2">
              <span>
                <span className="block font-medium">Investment property</span>
                <span className="text-sm text-muted-foreground">
                  Lists it in the Investment Vault and shows the investment snapshot. Annual rent
                  and gross yield become required.
                </span>
              </span>
              <Switch
                checked={!!p.investment}
                onCheckedChange={(v) =>
                  set(
                    "investment",
                    v
                      ? {
                          yield: p.investment?.yield ?? 0,
                          label: p.investment?.label ?? "Investment ready",
                        }
                      : undefined,
                  )
                }
              />
            </label>
            {p.investment && (
              <>
                <F label={`Est. annual rent (${currencyCode}) *`}>
                  <input
                    className="field"
                    type="number"
                    min={0}
                    required
                    value={x.annualRent || ""}
                    onChange={(e) => setE("annualRent", Number(e.target.value))}
                    placeholder="e.g. 180000"
                  />
                </F>
                <F label="Gross yield (%) *">
                  <input
                    className="field"
                    type="number"
                    step="0.1"
                    min={0}
                    required
                    value={p.investment.yield || ""}
                    onChange={(e) =>
                      set("investment", {
                        yield: Number(e.target.value),
                        label: p.investment?.label ?? "Investment ready",
                      })
                    }
                    placeholder="e.g. 7.2"
                  />
                </F>
                <F label="5-yr price growth (%)">
                  <input
                    className="field"
                    type="number"
                    step="0.1"
                    value={x.priceGrowth5yr ?? ""}
                    onChange={(e) =>
                      setE(
                        "priceGrowth5yr",
                        e.target.value === "" ? undefined : Number(e.target.value),
                      )
                    }
                    placeholder="e.g. 32"
                  />
                  <span className="text-xs text-muted-foreground">
                    Optional. Leave empty to hide it on the property page.
                  </span>
                </F>
              </>
            )}
          </Section>

          <Section title="Visibility">
            <label className="flex items-center justify-between gap-4 rounded-2xl bg-cream p-5 sm:col-span-2">
              <span>
                <span className="block font-medium">Live on website</span>
                <span className="text-sm text-muted-foreground">
                  Hidden listings stay in the admin only.
                </span>
              </span>
              <Switch checked={p.published} onCheckedChange={(v) => set("published", v)} />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-2xl bg-cream p-5 sm:col-span-2">
              <span>
                <span className="block font-medium">Featured on home page</span>
                <span className="text-sm text-muted-foreground">
                  Show this listing in a featured section on the home page.
                </span>
              </span>
              <Switch checked={!!p.featured} onCheckedChange={(v) => set("featured", v)} />
            </label>
            {/* {p.featured && (
              <fieldset className="rounded-2xl bg-cream p-5 sm:col-span-2">
                <legend className="px-1 text-sm text-muted-foreground">
                  Show this featured listing as
                </legend>
                <div className="mt-2 flex flex-wrap gap-6">
                  {(
                    [
                      ["PROPERTIES", "Properties"],
                      ["PROJECTS", "Projects"],
                    ] as const
                  ).map(([value, label]) => (
                    <label key={value} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="featuredPlacement"
                        value={value}
                        checked={p.featuredPlacement === value}
                        onChange={() => set("featuredPlacement", value)}
                        className="accent-primary"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )} */}
          </Section>
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-24 rounded-[1.75rem] bg-background p-3">
            <p className="px-2 pb-3 text-sm text-muted-foreground">Card preview</p>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-cream">
              {p.images[0] ? (
                <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  <ImagePlus className="h-8 w-8" />
                </div>
              )}
              {p.featured && (
                <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background text-primary">
                  <Star className="h-4 w-4 fill-current" />
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="text-2xl font-medium tracking-tight">
                {p.price ? formatCurrency(p.price, currencyCode) : `${currencyCode} —`}
              </p>
              <p className="mt-1 font-medium">{p.title || "Property title"}</p>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                {p.district || "District"}, {p.city}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {p.short || "Short description appears here."}
              </p>
              <div className="mt-4 flex gap-4 text-sm">
                <span className="flex items-center gap-1.5">
                  <Maximize className="h-4 w-4 text-primary" />
                  {p.area || 0} m²
                </span>
                <span className="flex items-center gap-1.5">
                  <BedDouble className="h-4 w-4 text-primary" />
                  {p.beds}
                </span>
                <span className="flex items-center gap-1.5">
                  <Bath className="h-4 w-4 text-primary" />
                  {p.baths}
                </span>
              </div>
            </div>
            <button
              onClick={save}
              className="mt-2 w-full rounded-full bg-primary py-3.5 text-primary-foreground hover:bg-ink"
            >
              {isNew ? "Publish property" : "Save changes"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section id={slug(title)} className="scroll-mt-24 rounded-[1.75rem] bg-background p-6 md:p-8">
      <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function F({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="px-1 text-sm text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function PerFloorPlans({
  plans,
  setPlans,
  selectedFloor,
  setSelectedFloor,
  floorCount,
  uploadImage,
}: {
  plans: PropertyFloorPlan[];
  setPlans: (plans: PropertyFloorPlan[]) => void;
  selectedFloor: number;
  setSelectedFloor: (floor: number) => void;
  floorCount: number;
  uploadImage: (file: File) => Promise<string | null>;
}) {
  useEffect(() => {
    if (selectedFloor > floorCount) setSelectedFloor(floorCount);
  }, [floorCount, selectedFloor, setSelectedFloor]);
  const current = plans.find((plan) => plan.floor === selectedFloor) ?? {
    floor: selectedFloor,
    image: "",
    rooms: [],
    bathrooms: [],
  };
  const updateCurrent = (changes: Partial<PropertyFloorPlan>) => {
    const next = { ...current, ...changes };
    setPlans([...plans.filter((plan) => plan.floor !== selectedFloor), next].sort((a, b) => a.floor - b.floor));
  };
  return (
    <section id="rooms" className="scroll-mt-24 rounded-[1.75rem] bg-background p-5 md:p-6 sm:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium">Floor Plan</h2>
          <p className="text-xs text-muted-foreground">Choose a floor, add its plan image, rooms, and bathrooms.</p>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">{floorCount} floors</span>
      </div>
      <label className="mt-4 block max-w-xs text-sm text-muted-foreground">
        Select floor
        <select className="field mt-1" value={selectedFloor} onChange={(event) => setSelectedFloor(Number(event.target.value))}>
          {Array.from({ length: floorCount }, (_, index) => index + 1).map((floor) => (
            <option key={floor} value={floor}>Floor {floor}</option>
          ))}
        </select>
      </label>
      <div className="mt-4 rounded-2xl border border-border bg-cream p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-medium">Floor {selectedFloor} plan image</p>
            <p className="text-xs text-muted-foreground">Upload a separate image for this floor (optional).</p>
          </div>
          <label className="cursor-pointer rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-ink">
            {current.image ? "Replace image" : "Upload image"}
            <input type="file" accept="image/*" className="sr-only" onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              const url = await uploadImage(file);
              if (url) updateCurrent({ image: url });
            }} />
          </label>
        </div>
        {current.image && (
          <div className="mt-3 flex items-start gap-3">
            <img src={current.image} alt={`Floor ${selectedFloor} floor plan`} className="max-h-64 max-w-full rounded-xl object-contain" />
            <button type="button" onClick={() => updateCurrent({ image: "" })} className="rounded-full bg-background px-3 py-2 text-sm text-destructive">Remove</button>
          </div>
        )}
      </div>
      <div className="mt-4">
        <RoomsLivingSpaces
          list={current.rooms}
          onChange={(rooms) => updateCurrent({ rooms })}
          bathrooms={current.bathrooms}
          onBathroomsChange={(bathrooms) => updateCurrent({ bathrooms })}
        />
      </div>
    </section>
  );
}

function RoomsLivingSpaces({
  list,
  onChange,
  bathrooms,
  onBathroomsChange,
}: {
  list: Pair[];
  onChange: (v: Pair[]) => void;
  bathrooms: Pair[];
  onBathroomsChange: (v: Pair[]) => void;
}) {
  const rooms = list.length ? list : ([["Bedroom", ""]] as Pair[]);
  const roomType = (name: string) => {
    if (/living|lounge|majlis/i.test(name)) return "Living area";
    if (/kitchen|dining/i.test(name)) return "Kitchen";
    return "Bedroom";
  };
  const bedrooms = rooms.filter(([name]) => roomType(name) === "Bedroom").length;
  const living = rooms.filter(([name]) => roomType(name) === "Living area").length;
  const kitchens = rooms.filter(([name]) => roomType(name) === "Kitchen").length;
  const card = "rounded-xl border border-border bg-background p-3";
  const miniField =
    "mt-1 w-full rounded-lg bg-cream px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary";
  const addRoom = () => onChange([...rooms, ["Bedroom", ""]]);
  return (
    <>
      <section
        id="rooms"
        className="scroll-mt-24 rounded-[1.75rem] bg-background p-5 md:p-6 sm:col-span-2"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-medium">Floor Plan</h2>
            <p className="text-xs text-muted-foreground">
              Manage individual rooms and their details
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
            {rooms.length} Rooms
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-b border-border pb-4">
          {[
            [bedrooms, "Bedrooms"],
            [living, "Living areas"],
            [kitchens, "Kitchens"],
          ].map(([n, label]) => (
            <div key={label} className="rounded-lg bg-cream p-2">
              <strong className="block text-sm">{n}</strong>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between text-sm">
          <strong>Room details</strong>
          <span className="text-xs text-muted-foreground">{rooms.length} entries</span>
        </div>
        <div className="mt-2 space-y-2">
          {rooms.map(([name, size], i) => (
            <div key={i} className={card}>
              <div className="mb-2 flex items-center justify-between">
                <strong className="text-sm">{name || `Room ${i + 1}`}</strong>
                <button
                  type="button"
                  aria-label="Remove room"
                  onClick={() => onChange(rooms.filter((_, j) => j !== i))}
                  className="px-2 text-muted-foreground hover:text-destructive"
                >
                  ×
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-xs text-muted-foreground">
                  Room type
                  <select
                    className={miniField}
                    value={roomType(name)}
                    onChange={(e) =>
                      onChange(rooms.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))
                    }
                  >
                    <option>Bedroom</option>
                    <option>Living area</option>
                    <option>Kitchen</option>
                  </select>
                </label>
                <label className="text-xs text-muted-foreground">
                  Size (m²)
                  <input
                    className={miniField}
                    value={size}
                    onChange={(e) =>
                      onChange(rooms.map((r, j) => (j === i ? [r[0], e.target.value] : r)))
                    }
                    placeholder="25"
                  />
                </label>
              </div>
              {roomType(name) === "Bedroom" && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Quantity: 1{" "}
                  <span className="ml-3">
                    Ensuite bathroom:{" "}
                    <select className="rounded bg-cream px-2 py-1 text-foreground">
                      <option>No</option>
                      <option>Yes</option>
                    </select>
                  </span>
                </p>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addRoom}
          className="mt-2 w-full rounded-md border-2 border-primary px-3 py-2.5 text-left text-base font-medium text-primary hover:bg-primary/5"
        >
          ＋ Add another room
        </button>
      </section>
      <section className="rounded-[1.75rem] bg-background p-5 md:p-6 sm:col-span-2">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-medium">Bathrooms</h2>
            <p className="text-xs text-muted-foreground">Configure bathroom details separately</p>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
            {bathrooms.length} Bathrooms
          </span>
        </div>
        <div className="mt-3 space-y-2">
          {bathrooms.map(([type, size], i) => (
            <div key={i} className={card}>
              <div className="mb-2 flex justify-between text-sm font-medium">
                <span>Bathroom {String(i + 1).padStart(2, "0")}</span>
                <button
                  type="button"
                  onClick={() => onBathroomsChange(bathrooms.filter((_, j) => j !== i))}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Remove bathroom"
                >
                  ×
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-xs text-muted-foreground">
                  Bathroom type
                  <input
                    className={miniField}
                    value={type}
                    onChange={(e) =>
                      onBathroomsChange(
                        bathrooms.map((r, j) => (j === i ? [e.target.value, r[1]] : r)),
                      )
                    }
                    placeholder="Ensuite"
                  />
                </label>
                <label className="text-xs text-muted-foreground">
                  Area (m²)
                  <input
                    className={miniField}
                    value={size}
                    onChange={(e) =>
                      onBathroomsChange(
                        bathrooms.map((r, j) => (j === i ? [r[0], e.target.value] : r)),
                      )
                    }
                    placeholder="8"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onBathroomsChange([...bathrooms, ["Common", ""]])}
          className="mt-2 w-full rounded-md border-2 border-primary px-3 py-2.5 text-left text-base font-medium text-primary hover:bg-primary/5"
        >
          ＋ Add another bathroom
        </button>
        <div className="mt-3 rounded-xl bg-cream p-3">
          <strong className="text-sm">Property room summary</strong>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            {[
              [bedrooms, "Bedrooms"],
              [bathrooms.length, "Bathrooms"],
              [living, "Living areas"],
            ].map(([n, label]) => (
              <div key={label} className="rounded-lg bg-background p-2">
                <strong className="block text-sm">{n}</strong>
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function Pairs({
  list,
  onChange,
  a,
  b,
}: {
  list: Pair[];
  onChange: (v: Pair[]) => void;
  a: string;
  b: string;
}) {
  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      {list.map(([k, v], i) => (
        <div key={i} className="flex gap-2">
          <input
            className="field"
            placeholder={a}
            value={k}
            onChange={(e) => onChange(list.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))}
          />
          <input
            className="field !w-28 shrink-0 sm:!w-40"
            placeholder={b}
            value={v}
            onChange={(e) => onChange(list.map((r, j) => (j === i ? [r[0], e.target.value] : r)))}
          />
          <button
            type="button"
            aria-label="Remove row"
            onClick={() => onChange(list.filter((_, j) => j !== i))}
            className="shrink-0 rounded-full bg-cream px-3 text-muted-foreground hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...list, ["", ""]])}
        className="flex w-fit items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm hover:bg-muted"
      >
        <Plus className="h-4 w-4" />
        Add row
      </button>
    </div>
  );
}

function FeatureGroupsEditor({
  groups,
  onChange,
}: {
  groups: FeatureGroup[];
  onChange: (groups: FeatureGroup[]) => void;
}) {
  const updateGroup = (index: number, update: (group: FeatureGroup) => FeatureGroup) =>
    onChange(groups.map((group, i) => (i === index ? update(group) : group)));
  return (
    <div className="sm:col-span-2">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Features &amp; finishes</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Group details under a heading. Each subheading has one value.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange([...groups, { heading: "", items: [{ label: "", value: "" }] }])}
          className="flex shrink-0 items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm hover:bg-muted"
        >
          <Plus className="h-4 w-4" />
          Add heading
        </button>
      </div>
      <div className="space-y-4">
        {groups.map((group, groupIndex) => (
          <div
            key={groupIndex}
            className="rounded-[1.5rem] border border-border/70 bg-cream p-4 sm:p-5"
          >
            <div className="flex items-center gap-2">
              <input
                className="field !bg-background font-medium"
                aria-label={`Main heading ${groupIndex + 1}`}
                placeholder="Main heading (e.g. Kitchen)"
                value={group.heading}
                onChange={(event) =>
                  updateGroup(groupIndex, (current) => ({
                    ...current,
                    heading: event.target.value,
                  }))
                }
              />
              <button
                type="button"
                aria-label={`Remove heading ${group.heading || groupIndex + 1}`}
                onClick={() => onChange(groups.filter((_, index) => index !== groupIndex))}
                className="shrink-0 rounded-full bg-background p-3 text-muted-foreground hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {group.items.map((item, itemIndex) => (
                <div key={itemIndex} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    className="field !bg-background"
                    aria-label={`Subheading ${itemIndex + 1}`}
                    placeholder="Subheading (e.g. Countertop)"
                    value={item.label}
                    onChange={(event) =>
                      updateGroup(groupIndex, (current) => ({
                        ...current,
                        items: current.items.map((row, index) =>
                          index === itemIndex ? { ...row, label: event.target.value } : row,
                        ),
                      }))
                    }
                  />
                  <input
                    className="field !bg-background"
                    aria-label={`Value for ${item.label || `subheading ${itemIndex + 1}`}`}
                    placeholder="One value (e.g. Italian marble)"
                    value={item.value}
                    onChange={(event) =>
                      updateGroup(groupIndex, (current) => ({
                        ...current,
                        items: current.items.map((row, index) =>
                          index === itemIndex ? { ...row, value: event.target.value } : row,
                        ),
                      }))
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Remove subheading ${item.label || itemIndex + 1}`}
                    onClick={() =>
                      updateGroup(groupIndex, (current) => ({
                        ...current,
                        items: current.items.filter((_, index) => index !== itemIndex),
                      }))
                    }
                    className="rounded-full bg-background p-3 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                updateGroup(groupIndex, (current) => ({
                  ...current,
                  items: [...current.items, { label: "", value: "" }],
                }))
              }
              className="mt-3 flex items-center gap-2 rounded-full bg-background px-4 py-2 text-sm hover:bg-muted"
            >
              <Plus className="h-4 w-4" />
              Add subheading
            </button>
          </div>
        ))}
        {groups.length === 0 && (
          <p className="rounded-2xl bg-cream p-4 text-sm text-muted-foreground">
            No feature headings yet. Add a heading to get started.
          </p>
        )}
      </div>
    </div>
  );
}
