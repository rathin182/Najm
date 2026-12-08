"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { ImagePlus, MapPin, Pencil, Plus, Star, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/admin/AdminShell";
import { SavingOverlay } from "@/components/admin/EditorParts";
import { Switch } from "@/components/ui/switch";
import { useAdmin } from "@/lib/admin-store";

type Country = { id: string; name: string; countryCode: string };
type City = {
  id: string;
  name: string;
  countryId: string;
  image: string | null;
  featured: boolean;
  country: Country;
};
type Draft = Omit<City, "id" | "country"> & { id?: string };
const blank = (countryId = ""): Draft => ({
  name: "",
  countryId,
  image: null,
  featured: false,
});

export default function CitiesAdminPage() {
  const { can } = useAdmin();
  const [items, setItems] = useState<City[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const load = async () => {
    try {
      const [citiesResponse, countriesResponse] = await Promise.all([
        fetch("/api/admin/cities", { cache: "no-store" }),
        fetch("/api/admin/countries", { cache: "no-store" }),
      ]);
      const [cityBody, countryBody] = await Promise.all([
        citiesResponse.json(),
        countriesResponse.json(),
      ]);
      if (!citiesResponse.ok) throw new Error(cityBody.error);
      if (!countriesResponse.ok) throw new Error(countryBody.error);
      setItems(cityBody);
      setCountries(countryBody);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load cities.");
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
      toast.success("City image uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!draft?.name.trim() || !draft.countryId) {
      toast.error("Enter a city name and select a country.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin/cities", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, name: draft.name.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setItems((rows) =>
        [...rows.filter((row) => row.id !== result.id), result].sort(
          (a, b) => a.country.name.localeCompare(b.country.name) || a.name.localeCompare(b.name),
        ),
      );
      setDraft(null);
      toast.success(draft.id ? "City updated" : "City created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save city.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: City) {
    if (!confirm(`Delete ${item.name}, ${item.country.name}?`)) return;
    try {
      const response = await fetch(`/api/admin/cities?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error);
      }
      setItems((rows) => rows.filter((row) => row.id !== item.id));
      toast.success("City deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete city.");
    }
  }

  if (!can.edit)
    return (
      <p className="p-8 text-muted-foreground">You do not have permission to manage cities.</p>
    );
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Cities"
        sub="Add cities under a country with optional images and featured status."
        action={
          <button
            type="button"
            disabled={countries.length === 0}
            onClick={() => setDraft(blank(countries[0]?.id))}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-primary-foreground disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add city
          </button>
        }
      />
      {countries.length === 0 && !loading && (
        <Panel>No countries exist yet. Create a country before adding a city.</Panel>
      )}
      {draft && (
        <Panel className="relative space-y-5">
          {(saving || uploading) && (
            <SavingOverlay label={uploading ? "Uploading city image…" : "Saving city…"} />
          )}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-medium">{draft.id ? "Edit city" : "Create city"}</h2>
              <p className="text-sm text-muted-foreground">
                Choose a country, enter a city name, and optionally add an image.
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
            <label className="text-sm text-muted-foreground">
              City name
              <input
                className="field mt-1"
                maxLength={120}
                autoFocus
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Toronto"
              />
            </label>
            <label className="text-sm text-muted-foreground">
              Country
              <select
                className="field mt-1"
                value={draft.countryId}
                onChange={(e) => setDraft({ ...draft, countryId: e.target.value })}
              >
                {countries.map((country) => (
                  <option key={country.id} value={country.id}>
                    {country.name} ({country.countryCode})
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center justify-between rounded-2xl bg-cream p-4">
              <span>
                <span className="block font-medium">Featured city</span>
                <span className="text-sm text-muted-foreground">
                  Highlight this city in admin records.
                </span>
              </span>
              <Switch
                checked={draft.featured}
                onCheckedChange={(featured) => setDraft({ ...draft, featured })}
              />
            </div>
            <div className="md:col-span-2">
              <p className="mb-2 text-sm text-muted-foreground">City image (optional)</p>
              {draft.image ? (
                <div className="relative aspect-[16/7] max-w-2xl overflow-hidden rounded-2xl bg-cream">
                  <img
                    src={draft.image}
                    alt={draft.name || "City preview"}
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
                  <span>Upload city image</span>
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
              {saving ? "Saving…" : "Save city"}
            </button>
          </div>
        </Panel>
      )}
      {loading ? (
        <Panel>Loading cities…</Panel>
      ) : items.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 py-12 text-center">
          <MapPin className="h-8 w-8 text-primary" />
          <p>No cities yet. Add a city under one of your countries.</p>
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
                    <MapPin className="h-8 w-8" />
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
                  <h2 className="truncate font-medium">{item.name}</h2>
                  <p className="truncate text-sm text-muted-foreground">{item.country.name}</p>
                </div>
                <button
                  onClick={() => setDraft(item)}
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
