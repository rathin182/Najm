"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { BadgeCheck, ImagePlus, Pencil, Plus, Trash2, Upload, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/admin/AdminShell";
import { SavingOverlay } from "@/components/admin/EditorParts";
import { useAdmin } from "@/lib/admin-store";

type Agent = {
  id: string;
  name: string;
  role: string;
  age: number;
  experienceYears: number;
  review: number | null;
  verified: boolean;
  phone: string;
  whatsapp: string | null;
  email: string;
  address: string;
  languages: string[];
  specialization: string;
  markets: string[];
  qualifications: string[];
  description: string | null;
  image: string | null;
  isLeadership: boolean;
  sortOrder: number;
  listingCount?: number;
};
type Draft = Omit<Agent, "id" | "listingCount"> & { id?: string };
type TokenField = "languages" | "markets" | "qualifications";

const blank = (sortOrder: number): Draft => ({
  name: "",
  role: "Property Advisor",
  age: 18,
  experienceYears: 0,
  review: null,
  verified: false,
  phone: "",
  whatsapp: null,
  email: "",
  address: "",
  languages: [],
  specialization: "",
  markets: [],
  qualifications: [],
  description: "",
  image: null,
  isLeadership: false,
  sortOrder,
});

async function responseBody<T>(response: Response, label: string): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `${label} (HTTP ${response.status}).`);
  if (body === null) throw new Error(`${label}: invalid server response.`);
  return body as T;
}

const parseTokens = (value: string) => [
  ...new Set(
    value
      .split(/[,;\n]+/)
      .map((item) => item.trim())
      .filter(Boolean),
  ),
];

export default function AgentsAdminPage() {
  const { can } = useAdmin();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/agents", { cache: "no-store", credentials: "include" })
      .then((response) => responseBody<Agent[]>(response, "Could not load team profiles"))
      .then((rows) => {
        if (active)
          setAgents(
            rows.map((agent) => ({
              ...agent,
              languages: agent.languages ?? [],
              markets: agent.markets ?? [],
              qualifications: agent.qualifications ?? [],
            })),
          );
      })
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "Could not load team profiles."),
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openNew() {
    setDraft(blank(Math.max(0, ...agents.map((agent) => agent.sortOrder)) + 1));
  }

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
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
      const result = await responseBody<{ url?: string; kind?: string }>(
        response,
        "Could not upload this portrait",
      );
      if (result.kind !== "image" || !result.url)
        throw new Error("Could not upload this portrait.");
      setDraft((current) => (current ? { ...current, image: result.url! } : current));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload this portrait.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (
      !draft ||
      !draft.name.trim() ||
      !draft.role.trim() ||
      !draft.phone.trim() ||
      !draft.email.trim()
    ) {
      toast.error("Enter the team member’s name, designation, phone and email.");
      return;
    }
    setSaving(true);
    const payload = {
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      phone: draft.phone.trim(),
      whatsapp: draft.whatsapp?.trim() || null,
      email: draft.email.trim(),
      address: draft.address.trim(),
      specialization: draft.specialization.trim(),
      languages: parseTokens(draft.languages.join("\n")),
      markets: parseTokens(draft.markets.join("\n")),
      qualifications: parseTokens(draft.qualifications.join("\n")),
      description: draft.description?.trim() || null,
      image: draft.image || null,
    };
    try {
      const response = await fetch("/api/admin/agents", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await responseBody<Agent>(response, "Could not save this profile");
      setAgents((current) =>
        [
          ...current.filter((agent) => agent.id !== result.id),
          {
            ...result,
            listingCount: draft.id
              ? (agents.find((agent) => agent.id === draft.id)?.listingCount ?? 0)
              : 0,
          },
        ].sort(
          (a, b) =>
            Number(b.isLeadership) - Number(a.isLeadership) ||
            a.sortOrder - b.sortOrder ||
            a.name.localeCompare(b.name),
        ),
      );
      setDraft(null);
      toast.success(draft.id ? "Team profile updated" : "Team profile added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this profile.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(agent: Agent) {
    if (!confirm(`Delete team profile “${agent.name}”?`)) return;
    try {
      const response = await fetch(`/api/admin/agents?id=${encodeURIComponent(agent.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) await responseBody<never>(response, "Could not delete profile");
      setAgents((current) => current.filter((item) => item.id !== agent.id));
      toast.success("Team profile deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this profile.");
    }
  }

  if (!can.edit)
    return (
      <p className="p-8 text-muted-foreground">You do not have permission to manage the team.</p>
    );

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Our Team"
        sub="Manage leadership and advisor profiles shown on the public team page."
        action={
          <button
            type="button"
            onClick={openNew}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            Add team member
          </button>
        }
      />

      {draft && (
        <Panel className="relative space-y-5">
          {(saving || uploading) && (
            <SavingOverlay label={uploading ? "Uploading portrait…" : "Saving profile…"} />
          )}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-medium">
                {draft.id ? "Edit team profile" : "Add team profile"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Use confirmed details and an approved portrait. Assigned properties are managed from
                each property in Admin → Properties.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft(null)}
              disabled={saving || uploading}
              aria-label="Close editor"
              className="rounded-full p-2 hover:bg-cream"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name *">
                <input
                  className="field"
                  maxLength={120}
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </Field>
              <Field label="Designation *">
                <input
                  className="field"
                  maxLength={120}
                  value={draft.role}
                  onChange={(event) => setDraft({ ...draft, role: event.target.value })}
                  placeholder="e.g. Senior Investment Advisor"
                />
              </Field>
              <Field label="Phone *">
                <input
                  className="field"
                  type="tel"
                  maxLength={40}
                  value={draft.phone}
                  onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                />
              </Field>
              <Field label="WhatsApp">
                <input
                  className="field"
                  type="tel"
                  maxLength={40}
                  value={draft.whatsapp ?? ""}
                  onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value || null })}
                />
              </Field>
              <Field label="Email (admin contact)">
                <input
                  className="field"
                  type="email"
                  maxLength={254}
                  value={draft.email}
                  onChange={(event) => setDraft({ ...draft, email: event.target.value })}
                />
              </Field>
              <Field label="Office / service area">
                <input
                  className="field"
                  maxLength={300}
                  value={draft.address}
                  onChange={(event) => setDraft({ ...draft, address: event.target.value })}
                />
              </Field>
              <Field label="Specialization">
                <input
                  className="field"
                  maxLength={200}
                  value={draft.specialization}
                  onChange={(event) => setDraft({ ...draft, specialization: event.target.value })}
                />
              </Field>
              <TokenField
                label="Markets covered"
                values={draft.markets}
                onChange={(markets) => setDraft({ ...draft, markets })}
              />
              <TokenField
                label="Languages spoken"
                values={draft.languages}
                onChange={(languages) => setDraft({ ...draft, languages })}
              />
              <TokenField
                label="Qualifications / verified credentials"
                values={draft.qualifications}
                onChange={(qualifications) => setDraft({ ...draft, qualifications })}
              />
              <Field label="Verified years of experience">
                <input
                  className="field"
                  type="number"
                  min={0}
                  max={80}
                  value={draft.experienceYears}
                  onChange={(event) =>
                    setDraft({ ...draft, experienceYears: Number(event.target.value) })
                  }
                />
              </Field>
              <Field label="Display order">
                <input
                  className="field"
                  type="number"
                  min={0}
                  max={10000}
                  value={draft.sortOrder}
                  onChange={(event) =>
                    setDraft({ ...draft, sortOrder: Number(event.target.value) })
                  }
                />
              </Field>
              <Field label="Biography" wide>
                <textarea
                  className="field min-h-28 resize-y rounded-2xl"
                  maxLength={1000}
                  value={draft.description ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, description: event.target.value || null })
                  }
                />
              </Field>
              <label className="flex items-center gap-3 rounded-2xl bg-cream p-4 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draft.isLeadership}
                  onChange={(event) => setDraft({ ...draft, isLeadership: event.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                <span>
                  <strong className="block text-foreground">Leadership team</strong>
                  <span className="text-muted-foreground">
                    Leadership profiles appear before advisor profiles.
                  </span>
                </span>
              </label>
              <label className="flex items-center gap-3 rounded-2xl bg-cream p-4 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draft.verified}
                  onChange={(event) => setDraft({ ...draft, verified: event.target.checked })}
                  className="h-4 w-4 accent-primary"
                />
                <span>
                  <strong className="block text-foreground">Verified profile</strong>
                  <span className="text-muted-foreground">
                    Mark only after confirming the person’s details and credentials.
                  </span>
                </span>
              </label>
            </div>
            <div>
              <p className="mb-2 text-sm text-muted-foreground">Approved portrait</p>
              {draft.image ? (
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-cream">
                  <img
                    src={draft.image}
                    alt={draft.name || "Portrait preview"}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, image: null })}
                    aria-label="Remove portrait"
                    className="absolute right-3 top-3 rounded-full bg-background p-2 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl bg-cream text-muted-foreground hover:bg-muted">
                  <ImagePlus className="h-8 w-8" />
                  <span className="text-sm">Upload actual portrait</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={uploadPhoto}
                  />
                </label>
              )}
              {draft.image && (
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm hover:bg-muted">
                  <Upload className="h-4 w-4" />
                  Replace portrait
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={uploadPhoto}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDraft(null)}
              disabled={saving || uploading}
              className="rounded-full bg-cream px-5 py-3"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || uploading}
              className="rounded-full bg-primary px-5 py-3 text-primary-foreground disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </Panel>
      )}

      {loading ? (
        <Panel>Loading team profiles…</Panel>
      ) : agents.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 py-12 text-center">
          <UserRound className="h-8 w-8 text-primary" />
          <p>No team profiles yet. Add confirmed team members to publish the Our Team page.</p>
        </Panel>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <Panel key={agent.id} className="!p-3">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-cream">
                {agent.image ? (
                  <img src={agent.image} alt={agent.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <UserRound className="h-10 w-10" />
                  </div>
                )}
                {agent.verified && (
                  <span
                    className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background text-primary"
                    title="Verified profile"
                  >
                    <BadgeCheck className="h-5 w-5" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">
                    {agent.isLeadership ? "Leadership" : "Advisor"}
                  </p>
                  <h2 className="truncate font-medium">{agent.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...agent,
                      languages: agent.languages ?? [],
                      markets: agent.markets ?? [],
                      qualifications: agent.qualifications ?? [],
                    })
                  }
                  aria-label={`Edit ${agent.name}`}
                  className="rounded-full bg-cream p-2.5 hover:bg-primary hover:text-primary-foreground"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {can.delete && (
                  <button
                    type="button"
                    onClick={() => void remove(agent)}
                    aria-label={`Delete ${agent.name}`}
                    className="rounded-full bg-cream p-2.5 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="space-y-1 px-3 pb-3 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{agent.role}</p>
                {agent.specialization && <p>{agent.specialization}</p>}
                <p>
                  {agent.experienceYears} years experience ·{" "}
                  {agent.verified ? "verified" : "unverified"}
                </p>
                <p>
                  {agent.listingCount ?? 0} assigned{" "}
                  {agent.listingCount === 1 ? "property" : "properties"}
                </p>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </main>
  );
}

function Field({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`grid gap-1.5 text-sm text-muted-foreground ${wide ? "sm:col-span-2" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function TokenField({
  label,
  values,
  onChange,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  return (
    <Field label={`${label} (separate entries with commas)`}>
      <textarea
        className="field min-h-24 resize-y rounded-2xl"
        value={values.join(", ")}
        onChange={(event) => onChange(parseTokens(event.target.value))}
        placeholder={`Add confirmed ${label.toLowerCase()}`}
      />
    </Field>
  );
}
