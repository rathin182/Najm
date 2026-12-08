"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  Check,
  ChevronDown,
  Globe2,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/admin/AdminShell";
import { SavingOverlay } from "@/components/admin/EditorParts";
import { Switch } from "@/components/ui/switch";
import { useAdmin } from "@/lib/admin-store";
import { currencies } from "countries-list/currencies";
import { getCountryDataList, getEmojiFlag, type TCurrencyCode } from "countries-list";

type CountryOption = {
  code: string;
  code3: string;
  name: string;
  currencyCode: string;
  currencyName: string;
  currencySymbol: string;
  flag: string;
};
type Country = {
  id: string;
  name: string;
  countryCode: string;
  currencyCode: string;
  image: string | null;
  featured: boolean;
  _count?: { cities: number };
};
type Draft = Omit<Country, "id" | "_count"> & { id?: string };
const blank = (): Draft => ({
  name: "",
  countryCode: "",
  currencyCode: "",
  image: null,
  featured: false,
});

const countryOptions: CountryOption[] = getCountryDataList()
  .map((country) => {
    const currencyCode = country.currency[0] ?? "XXX";
    const currency = currencies[currencyCode as TCurrencyCode];
    return {
      code: country.iso2,
      code3: country.iso3,
      name: country.name,
      currencyCode,
      currencyName: currency?.name ?? "No currency listed",
      currencySymbol: currency?.symbol ?? currencyCode,
      flag: getEmojiFlag(country.iso2),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

export default function CountriesAdminPage() {
  const { can } = useAdmin();
  const [items, setItems] = useState<Country[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [countryQuery, setCountryQuery] = useState("");
  const [countryOpen, setCountryOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const filteredCountries = useMemo(() => {
    const search = countryQuery.trim().toLowerCase();
    if (!search) return countryOptions;
    return countryOptions.filter((country) =>
      `${country.name} ${country.code} ${country.code3} ${country.currencyCode} ${country.currencyName} ${country.currencySymbol}`
        .toLowerCase()
        .includes(search),
    );
  }, [countryQuery]);
  const selectedCountry = countryOptions.find((country) => country.code === draft?.countryCode);

  const load = async () => {
    try {
      const response = await fetch("/api/admin/countries", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setItems(body);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load countries.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/admin/uploads", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const result = await response.json();
      if (!response.ok || result.kind !== "image" || !result.url)
        throw new Error(result.error ?? "Could not upload image.");
      setDraft((value) => (value ? { ...value, image: result.url } : value));
      toast.success("Country image uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!draft?.countryCode || !selectedCountry) {
      toast.error("Select a country from the list.");
      return;
    }
    if (!draft.id && items.some((item) => item.countryCode === selectedCountry.code)) {
      toast.error(`${selectedCountry.name} is already available.`);
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin/countries", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          name: draft.name.trim(),
          countryCode: draft.countryCode.trim().toUpperCase(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setItems((rows) =>
        [...rows.filter((row) => row.id !== result.id), result].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
      setDraft(null);
      toast.success(draft.id ? "Country updated" : "Country created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save country.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Country) {
    if (!confirm(`Delete ${item.name}? This also deletes its ${item._count?.cities ?? 0} cities.`))
      return;
    try {
      const response = await fetch(`/api/admin/countries?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error);
      }
      setItems((rows) => rows.filter((row) => row.id !== item.id));
      toast.success("Country deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete country.");
    }
  }

  if (!can.edit)
    return (
      <p className="p-8 text-muted-foreground">You do not have permission to manage countries.</p>
    );
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Countries"
        sub="Create countries, choose their currency, and manage optional country images."
        action={
          <button
            type="button"
            onClick={() => setDraft(blank())}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            Add country
          </button>
        }
      />
      {draft && (
        <Panel className="relative space-y-5">
          {(saving || uploading) && (
            <SavingOverlay label={uploading ? "Uploading country image…" : "Saving country…"} />
          )}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-medium">
                {draft.id ? "Edit country" : "Create country"}
              </h2>
              <p className="text-sm text-muted-foreground">
                Select a country to automatically fill its ISO country code and currency.
              </p>
            </div>
            <button
              onClick={() => setDraft(null)}
              disabled={saving || uploading}
              aria-label="Close"
              className="rounded-full p-2 hover:bg-cream"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="relative">
              <label className="text-sm text-muted-foreground">Country name</label>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={countryOpen}
                onClick={() => {
                  setCountryOpen((open) => !open);
                  setCountryQuery("");
                }}
                className="mt-1 flex h-12 w-full items-center gap-3 rounded-full border border-border bg-cream px-4 text-left transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <span className="text-xl" aria-hidden="true">
                  {selectedCountry?.flag ?? <Globe2 className="h-5 w-5" />}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {selectedCountry?.name ?? "Select a country"}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-muted-foreground transition-transform ${countryOpen ? "rotate-180" : ""}`}
                />
              </button>
              {countryOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close country list"
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setCountryOpen(false)}
                  />
                  <div className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-border bg-background shadow-xl ring-1 ring-black/5">
                    <div className="border-b border-border p-3">
                      <div className="flex h-10 items-center gap-2 rounded-xl bg-cream px-3">
                        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <input
                          autoFocus
                          value={countryQuery}
                          onChange={(event) => setCountryQuery(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Escape") setCountryOpen(false);
                            if (event.key === "Enter" && filteredCountries[0]) {
                              const country = filteredCountries[0];
                              setDraft((value) =>
                                value
                                  ? {
                                      ...value,
                                      name: country.name,
                                      countryCode: country.code,
                                      currencyCode: country.currencyCode,
                                    }
                                  : value,
                              );
                              setCountryOpen(false);
                              setCountryQuery("");
                            }
                          }}
                          placeholder="Search country or code…"
                          aria-label="Search countries"
                          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                        />
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {filteredCountries.length}
                        </span>
                      </div>
                    </div>
                    <div
                      role="listbox"
                      aria-label="Countries"
                      className="max-h-64 overflow-y-auto p-1.5"
                    >
                      {filteredCountries.length ? (
                        filteredCountries.map((country) => (
                          <button
                            key={country.code}
                            type="button"
                            role="option"
                            aria-selected={draft.countryCode === country.code}
                            onClick={() => {
                              setDraft((value) =>
                                value
                                  ? {
                                      ...value,
                                      name: country.name,
                                      countryCode: country.code,
                                      currencyCode: country.currencyCode,
                                    }
                                  : value,
                              );
                              setCountryOpen(false);
                              setCountryQuery("");
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-cream ${draft.countryCode === country.code ? "bg-primary/5" : ""}`}
                          >
                            <span className="text-xl" aria-hidden="true">
                              {country.flag}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-foreground">
                                {country.name}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {country.code} · {country.currencyCode} · {country.currencySymbol}{" "}
                                {country.currencyName}
                              </span>
                            </span>
                            {draft.countryCode === country.code && (
                              <Check className="h-4 w-4 shrink-0 text-primary" />
                            )}
                          </button>
                        ))
                      ) : (
                        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                          No countries match “{countryQuery}”.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
              <p className="mt-1.5 text-xs text-muted-foreground">
                Country code and currency are filled automatically.
              </p>
            </div>
            <label className="text-sm text-muted-foreground">
              Country code
              <input
                className="field mt-1 bg-cream/60 uppercase"
                value={draft.countryCode}
                readOnly
                placeholder="Auto-filled"
              />
              <span className="text-xs">ISO 3166-1 alpha-2 code</span>
            </label>
            <label className="text-sm text-muted-foreground">
              Currency code and symbol
              <input
                className="field mt-1 bg-cream/60"
                value={
                  selectedCountry
                    ? `${selectedCountry.currencyCode} · ${selectedCountry.currencySymbol} · ${selectedCountry.currencyName}`
                    : ""
                }
                readOnly
                placeholder="Auto-filled from country"
              />
              <span className="text-xs">ISO 4217 currency for the selected country</span>
            </label>
            <div className="flex items-center justify-between rounded-2xl bg-cream p-4">
              <span>
                <span className="block font-medium">Featured country</span>
                <span className="text-sm text-muted-foreground">
                  Highlight this country in admin records.
                </span>
              </span>
              <Switch
                checked={draft.featured}
                onCheckedChange={(featured) => setDraft({ ...draft, featured })}
              />
            </div>
            <div className="md:col-span-2">
              <p className="mb-2 text-sm text-muted-foreground">Country image (optional)</p>
              {draft.image ? (
                <div className="relative aspect-[16/7] max-w-2xl overflow-hidden rounded-2xl bg-cream">
                  <img
                    src={draft.image}
                    alt={draft.name || "Country preview"}
                    className="h-full w-full object-cover"
                  />
                  <button
                    onClick={() => setDraft({ ...draft, image: null })}
                    aria-label="Remove image"
                    className="absolute right-3 top-3 rounded-full bg-background p-2 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex aspect-[16/7] max-w-2xl cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl bg-cream text-muted-foreground">
                  <ImagePlus className="h-8 w-8" />
                  <span>Upload country image</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={uploadImage}
                  />
                </label>
              )}
              {draft.image && (
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm">
                  <Upload className="h-4 w-4" />
                  Replace image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={uploadImage}
                  />
                </label>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setDraft(null)}
              disabled={saving || uploading}
              className="rounded-full bg-cream px-5 py-3"
            >
              Cancel
            </button>
            <button
              onClick={() => void save()}
              disabled={saving || uploading}
              className="rounded-full bg-primary px-5 py-3 text-primary-foreground"
            >
              {saving ? "Saving…" : "Save country"}
            </button>
          </div>
        </Panel>
      )}
      {loading ? (
        <Panel>Loading countries…</Panel>
      ) : items.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 py-12 text-center">
          <Globe2 className="h-8 w-8 text-primary" />
          <p>No countries yet. Add a country to get started.</p>
        </Panel>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Panel key={item.id} className="!p-3">
              <div className="relative aspect-[16/9] overflow-hidden rounded-[1.25rem] bg-cream">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Globe2 className="h-8 w-8" />
                  </div>
                )}
                {item.featured && (
                  <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background text-primary">
                    <Star className="h-4 w-4 fill-current" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-medium">
                    {item.name} <span className="text-muted-foreground">({item.countryCode})</span>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {item.currencyCode} ·{" "}
                    {countryOptions.find((country) => country.currencyCode === item.currencyCode)
                      ?.currencySymbol ?? item.currencyCode}{" "}
                    · {item._count?.cities ?? 0} cities
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCountryQuery("");
                    setDraft(item);
                  }}
                  aria-label={`Edit ${item.name}`}
                  className="rounded-full bg-cream p-2.5"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {can.delete && (
                  <button
                    onClick={() => void remove(item)}
                    aria-label={`Delete ${item.name}`}
                    className="rounded-full bg-cream p-2.5 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}
    </main>
  );
}
