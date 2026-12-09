"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel } from "@/components/admin/AdminShell";
import { useAdmin } from "@/lib/admin-store";

type Project = {
  id: string;
  slug: string;
  name: string;
  description: string;
  city: string;
  countryId: string | null;
  cityId: string | null;
  locationId: string | null;
  image: string | null;
  published: boolean;
  featured: boolean;
  sortOrder: number;
  _count?: { listings: number };
};

type ProjectForm = Omit<Project, "id" | "slug" | "_count" | "countryId" | "cityId" | "locationId"> & {
  id?: string;
  countryId: string;
  cityId: string;
  locationId: string;
};
type CountryOption = { id: string; name: string };
type CityOption = { id: string; name: string; countryId: string };
type LocationOption = { id: string; name: string; countryId: string | null; cityId: string | null };
const blankProject = (): ProjectForm => ({
  name: "",
  description: "",
  city: "",
  countryId: "",
  cityId: "",
  locationId: "",
  image: "",
  published: false,
  featured: false,
  sortOrder: 0,
});

export default function ProjectsAdmin() {
  const { can } = useAdmin();
  const [projects, setProjects] = useState<Project[]>([]);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ProjectForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const response = await fetch("/api/admin/projects", {
      credentials: "include",
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok || !Array.isArray(result))
      throw new Error(result.error ?? "Could not load projects.");
    setProjects(result as Project[]);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/projects", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result))
          throw new Error(result.error ?? "Could not load projects.");
        if (!cancelled) setProjects(result as Project[]);
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : "Could not load projects."),
      )
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/admin/countries", { credentials: "include", cache: "no-store" }),
      fetch("/api/admin/cities", { credentials: "include", cache: "no-store" }),
      fetch("/api/admin/locations", { credentials: "include", cache: "no-store" }),
    ])
      .then(async ([countryResponse, cityResponse, locationResponse]) => {
        if (!countryResponse.ok || !cityResponse.ok || !locationResponse.ok) {
          throw new Error("Could not load project location options.");
        }
        const [countryRows, cityRows, locationRows] = await Promise.all([
          countryResponse.json(), cityResponse.json(), locationResponse.json(),
        ]);
        if (!cancelled) {
          setCountries(countryRows as CountryOption[]);
          setCities(cityRows as CityOption[]);
          setLocations(locationRows as LocationOption[]);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Could not load project location options.");
      });
    return () => { cancelled = true; };
  }, []);

  const visible = projects.filter((project) =>
    `${project.name} ${project.city} ${project.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const formCities = editing ? cities.filter((city) => city.countryId === editing.countryId) : [];
  const formLocations = editing
    ? locations.filter((location) => location.cityId === editing.cityId && location.countryId === editing.countryId)
    : [];

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || !can.edit) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/projects", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const result = (await response.json()) as Project & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save project.");
      await load();
      setEditing(null);
      toast.success(
        projects.some((project) => project.id === result.id)
          ? "Project updated"
          : "Project created",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save project.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (project: Project) => {
    if (
      !can.delete ||
      !window.confirm(
        `Delete “${project.name}”? Linked properties will remain and become unassigned.`,
      )
    )
      return;
    try {
      const response = await fetch(`/api/admin/projects/${encodeURIComponent(project.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? "Could not delete project.");
      }
      setProjects((current) => current.filter((item) => item.id !== project.id));
      toast.success("Project deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete project.");
    }
  };

  const uploadCover = async (file: File) => {
    if (!editing) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("file", file);
      const response = await fetch("/api/admin/uploads", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const result = (await response.json()) as { url?: string; kind?: string; error?: string };
      if (!response.ok || result.kind !== "image" || !result.url) {
        throw new Error(result.error ?? "Could not upload the project image.");
      }
      setEditing((current) => (current ? { ...current, image: result.url! } : current));
      toast.success("Project image uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload the project image.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        sub={`${projects.length} projects · ${projects.filter((project) => project.featured).length} featured`}
        action={
          can.edit && (
            <button
              type="button"
              onClick={() => setEditing(blankProject())}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-primary-foreground hover:bg-ink"
            >
              <Plus className="h-4 w-4" />
              Add project
            </button>
          )
        }
      />
      <p className="-mt-5 mb-6 text-sm text-muted-foreground">
        Manage developments and optionally link property listings to a project.
      </p>
      <label className="relative mb-4 block w-full sm:w-80">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search projects"
          className="field !bg-background pl-10"
        />
      </label>
      {!ready ? (
        <Panel>Loading projects…</Panel>
      ) : visible.length === 0 ? (
        <Panel>No projects found. Add a project to get started.</Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => (
            <Panel key={project.id} className="!p-3">
              <div className="relative aspect-[16/9] overflow-hidden rounded-[1.25rem] bg-cream">
                {project.image ? (
                  <img
                    src={project.image}
                    alt={project.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-sm text-muted-foreground">
                    No project image
                  </div>
                )}
                {project.featured && (
                  <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-background text-primary">
                    <Star className="h-4 w-4 fill-current" />
                  </span>
                )}
                <span
                  className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs ${project.published ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}
                >
                  {project.published ? "Published" : "Draft"}
                </span>
              </div>
              <div className="p-3">
                <h2 className="truncate text-xl font-medium">{project.name}</h2>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {project.city || "Location not set"} · {project._count?.listings ?? 0} linked
                  properties
                </p>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                  {project.description || "No description added."}
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-cream pt-3">
                  <label className="flex items-center gap-2 text-sm">
                    <Star className="h-4 w-4 text-primary" />
                    Featured
                    <Switch
                      checked={project.featured}
                      disabled={!can.edit}
                      onCheckedChange={async (featured) => {
                        try {
                          const response = await fetch("/api/admin/projects", {
                            method: "POST",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ ...project, featured }),
                          });
                          const result = (await response.json()) as Project & { error?: string };
                          if (!response.ok)
                            throw new Error(result.error ?? "Could not update project.");
                          setProjects((current) =>
                            current.map((item) => (item.id === result.id ? result : item)),
                          );
                        } catch (error) {
                          toast.error(
                            error instanceof Error ? error.message : "Could not update project.",
                          );
                        }
                      }}
                    />
                  </label>
                  <div className="flex gap-2">
                    {can.edit && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            id: project.id,
                            name: project.name,
                            description: project.description,
                            city: project.city,
                            countryId: project.countryId ?? "",
                            cityId: project.cityId ?? "",
                            locationId: project.locationId ?? "",
                            image: project.image,
                            published: project.published,
                            featured: project.featured,
                            sortOrder: project.sortOrder,
                          })
                        }
                        aria-label={`Edit ${project.name}`}
                        className="rounded-full bg-cream p-2.5 hover:bg-primary hover:text-primary-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {can.delete && (
                      <button
                        type="button"
                        onClick={() => void remove(project)}
                        aria-label={`Delete ${project.name}`}
                        className="rounded-full bg-cream p-2.5 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !busy && !uploading) setEditing(null);
        }}
      >
        {editing && (
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-[1.5rem]">
            <DialogHeader>
              <DialogTitle>
                {projects.some((project) => project.id === editing.id)
                  ? "Edit project"
                  : "Create project"}
              </DialogTitle>
              <DialogDescription>
                Project details can be linked to property listings.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={save} className="space-y-5">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm text-muted-foreground">Project name</span>
                <input
                  className="field"
                  required
                  maxLength={160}
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm text-muted-foreground">Country</span>
                  <select
                    className="field"
                    required
                    value={editing.countryId}
                    onChange={(event) => setEditing({
                      ...editing,
                      countryId: event.target.value,
                      cityId: "",
                      city: "",
                      locationId: "",
                    })}
                  >
                    <option value="">Select a country</option>
                    {countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm text-muted-foreground">City</span>
                  <select
                    className="field"
                    required
                    disabled={!editing.countryId}
                    value={editing.cityId}
                    onChange={(event) => {
                      const city = formCities.find((item) => item.id === event.target.value);
                      setEditing({ ...editing, cityId: event.target.value, city: city?.name ?? "", locationId: "" });
                    }}
                  >
                    <option value="">{editing.countryId ? "Select a city" : "Select a country first"}</option>
                    {formCities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm text-muted-foreground">Location <span className="text-xs">(optional)</span></span>
                  <select
                    className="field"
                    disabled={!editing.cityId}
                    value={editing.locationId}
                    onChange={(event) => setEditing({ ...editing, locationId: event.target.value })}
                  >
                    <option value="">No specific location</option>
                    {formLocations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm text-muted-foreground">Cover image</span>
                  <input
                    className="field"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading || busy}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void uploadCover(file);
                    }}
                  />
                  <span className="text-xs text-muted-foreground">
                    Upload a JPEG, PNG, or WebP image (up to 10 MB).
                  </span>
                </label>
              </div>
              {editing.image && (
                <div className="relative aspect-[3/1] max-h-48 overflow-hidden rounded-md bg-cream">
                  <img
                    src={editing.image}
                    alt={`${editing.name || "Project"} cover preview`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, image: null })}
                    disabled={uploading || busy}
                    aria-label="Remove cover image"
                    className="absolute right-3 top-3 rounded-full bg-background p-2 text-destructive disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <label className="flex flex-col gap-1.5">
                <span className="text-sm text-muted-foreground">Description</span>
                <textarea
                  className="field min-h-32 resize-y !rounded-md"
                  maxLength={20000}
                  value={editing.description}
                  onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                />
              </label>
              <label className="flex items-center justify-between rounded-2xl bg-cream p-4">
                <span>
                  <span className="block font-medium">Published</span>
                  <span className="text-sm text-muted-foreground">
                    Controls whether this project is active for the site and property selector.
                  </span>
                </span>
                <Switch
                  checked={editing.published}
                  onCheckedChange={(published) => setEditing({ ...editing, published })}
                />
              </label>
              <label className="flex items-center justify-between rounded-2xl bg-cream p-4">
                <span>
                  <span className="block font-medium">Featured project</span>
                  <span className="text-sm text-muted-foreground">
                    Mark this project as featured, similar to featured properties.
                  </span>
                </span>
                <Switch
                  checked={editing.featured}
                  onCheckedChange={(featured) => setEditing({ ...editing, featured })}
                />
              </label>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-full bg-cream px-5 py-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || uploading}
                  className="rounded-full bg-primary px-6 py-3 text-primary-foreground disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <ImagePlus className="mr-2 inline h-4 w-4 animate-pulse" />
                      Uploading…
                    </>
                  ) : busy ? (
                    "Saving…"
                  ) : (
                    "Save project"
                  )}
                </button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
