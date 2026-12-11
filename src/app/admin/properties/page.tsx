"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Eye, LoaderCircle, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { TYPES, formatCurrency } from "@/data/properties";
import { useAdmin } from "@/lib/admin-store";
import { PageHeader, Panel } from "@/components/admin/AdminShell";

function PropertiesAdmin() {
  const { properties, replaceProperties, deleteProperty, can } = useAdmin();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [cityOptions, setCityOptions] = useState<string[]>([]);
  const [type, setType] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/listings", { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load listings.");
        return response.json();
      })
      .then((listings) => {
        if (!cancelled && Array.isArray(listings)) replaceProperties(listings);
      })
      .catch(() => toast.error("Could not load saved listings."))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/locations", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load locations.");
        return response.json() as Promise<Array<{ name: string }>>;
      })
      .then((locations) => {
        if (!cancelled) setCityOptions(locations.map((location) => location.name));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const list = useMemo(
    () =>
      properties.filter(
        (p) =>
          (!city || p.city === city) &&
          (!type || p.type === type) &&
          `${p.title} ${p.district} ${p.type}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [properties, q, city, type],
  );

  return (
    <div>
      <PageHeader
        title="Properties"
        sub={`${properties.length} listings · ${properties.filter((p) => p.published).length} live on the site`}
        action={
          can.edit && (
            <Link
              href="/admin/properties/new"
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-primary-foreground hover:bg-ink"
            >
              <Plus className="h-4 w-4" />
              Add property
            </Link>
          )
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative w-full sm:w-80">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search listings"
            className="field !bg-background pl-10"
          />
        </label>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="field !w-auto !bg-background"
        >
          <option value="">All locations</option>
          {cityOptions.map((location) => (
            <option key={location}>{location}</option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="field !w-auto !bg-background"
        >
          <option value="">All types</option>
          {TYPES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {!loading && list.map((p) => (
          <Panel key={p.id} className="!p-3">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem]">
              <img
                src={p.images[0]}
                alt={p.title}
                className={`h-full w-full object-cover ${p.published ? "" : "opacity-40 grayscale"}`}
              />
              {p.featured && (
                <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background text-primary">
                  <Star className="h-4 w-4 fill-current" />
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="text-xl font-medium">{formatCurrency(p.price, p.currencyCode)}</p>
              <p className="mt-1 truncate font-medium">{p.title}</p>
              <p className="text-sm text-muted-foreground">
                {p.district}, {p.city} · {p.type} · {p.status}
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Eye className="h-4 w-4" />
                  {p.views.toLocaleString("en")}
                </span>
                <label className="ml-auto flex items-center gap-2 text-sm">
                  {p.published ? "Live" : "Hidden"}
                  <Switch
                    checked={p.published}
                    disabled={!can.edit}
                    onCheckedChange={async (v) => {
                      try {
                        const response = await fetch(
                          `/api/admin/listings/${encodeURIComponent(p.id)}`,
                          {
                            method: "PATCH",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ published: v }),
                          },
                        );
                        const result = await response.json();
                        if (!response.ok) throw new Error(result.error ?? "Update failed.");
                        saveProperty(result);
                      } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Update failed.");
                      }
                    }}
                  />
                </label>
                {can.edit && (
                  <Link
                    href={`/admin/properties/${p.id}`}
                    aria-label="Edit"
                    className="rounded-full bg-cream p-2.5 hover:bg-primary hover:text-primary-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                )}
                {can.delete && (
                  <button
                    aria-label="Delete"
                    onClick={async () => {
                      if (!confirm(`Delete "${p.title}"?`)) return;
                      try {
                        const response = await fetch(
                          `/api/admin/listings/${encodeURIComponent(p.id)}`,
                          { method: "DELETE", credentials: "include" },
                        );
                        if (!response.ok) throw new Error("Could not delete property.");
                        deleteProperty(p.id);
                        toast.success("Property deleted");
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : "Could not delete property.",
                        );
                      }
                    }}
                    className="rounded-full bg-cream p-2.5 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </Panel>
        ))}
      </div>
      {loading ? (
        <Panel className="!p-10">
          <div className="flex items-center justify-center gap-3 text-muted-foreground" role="status" aria-live="polite">
            <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
            <span>Loading properties…</span>
          </div>
        </Panel>
      ) : list.length === 0 ? (
        <Panel>{properties.length === 0 ? "No properties have been added yet." : "No properties match."}</Panel>
      ) : null}
    </div>
  );
}

export default PropertiesAdmin;
