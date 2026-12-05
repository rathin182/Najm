"use client";
import { useEffect, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AboutSectionEditor } from "@/components/admin/AboutSectionEditor";
import TeamManager from "@/components/admin/TeamManager";
import { PageHeader, Panel } from "@/components/admin/AdminShell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ADDABLE_ABOUT_SECTION_TYPES,
  ABOUT_SECTION_TYPES,
  DEFAULT_ABOUT_SECTIONS,
  type AboutSection,
  type AboutSectionDraft,
  type AboutSectionType,
} from "@/lib/about-sections";
import { useAdmin } from "@/lib/admin-store";

type ApiError = {
  error?: string;
  issues?: { fieldErrors?: Record<string, string[] | undefined>; formErrors?: string[] };
};

export default function AboutSectionManager() {
  const { can } = useAdmin();
  const [sections, setSections] = useState<AboutSection[]>([]);
  const [editing, setEditing] = useState<AboutSectionDraft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AboutSection | null>(null);
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  const load = async () => {
    try {
      const response = await fetch("/api/admin/about/sections", {
        credentials: "include",
        cache: "no-store",
      });
      const result = (await response.json()) as AboutSection[] | ApiError;
      if (!response.ok || !Array.isArray(result))
        throw new Error(!Array.isArray(result) ? result.error : "Could not load About sections.");
      let current = result;
      if (can.edit && current.length === 0) {
        for (const section of DEFAULT_ABOUT_SECTIONS) {
          const seeded = await fetch("/api/admin/about/sections", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(section),
          });
          if (!seeded.ok) throw new Error("Could not initialize the document-led About sections.");
        }
        const refreshed = await fetch("/api/admin/about/sections", {
          credentials: "include",
          cache: "no-store",
        });
        const updated = (await refreshed.json()) as AboutSection[] | ApiError;
        if (!refreshed.ok || !Array.isArray(updated))
          throw new Error("Could not reload About sections.");
        current = updated;
      } else if (can.edit) {
        const legacyTypes = new Set([
          "HERO_IMAGE",
          "VALUE_CARDS",
          "JOURNEY_TIMELINE",
          "CTA_BANNER",
        ]);
        const shouldUpgradeLegacy = current.some((section) => legacyTypes.has(section.type));
        for (const defaults of DEFAULT_ABOUT_SECTIONS) {
          const legacyType = (
            {
              INTRO: "HERO_IMAGE",
              VALUES: "VALUE_CARDS",
              CLOSING: "CTA_BANNER",
            } as Record<string, string>
          )[defaults.type];
          const existing = current.find(
            (item) => item.type === defaults.type || item.type === legacyType,
          );
          if (!existing) {
            if (!shouldUpgradeLegacy) continue;
            const seeded = await fetch("/api/admin/about/sections", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(defaults),
            });
            if (!seeded.ok) throw new Error("Could not add the new About page sections.");
          } else if (
            existing.type !== defaults.type ||
            (existing.type === "TEAM" && !existing.description.trim()) ||
            existing.order !== defaults.order
          ) {
            const updatedSection =
              existing.type !== defaults.type ||
              (existing.type === "TEAM" && !existing.description.trim())
                ? { ...defaults, id: existing.id, order: defaults.order }
                : { ...existing, order: defaults.order };
            const seeded = await fetch("/api/admin/about/sections", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(updatedSection),
            });
            if (!seeded.ok) throw new Error("Could not update About section layouts.");
          }
        }
        const refreshed = await fetch("/api/admin/about/sections", {
          credentials: "include",
          cache: "no-store",
        });
        const updated = (await refreshed.json()) as AboutSection[] | ApiError;
        if (!refreshed.ok || !Array.isArray(updated))
          throw new Error("Could not reload About sections.");
        current = updated;
      }
      setSections(current);
      setLoadError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load About sections.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setReady(true);
    }
  };

  useEffect(() => {
    void load();
    // load is intentionally invoked once when the admin screen mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (section: AboutSectionDraft) => {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/about/sections", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(section),
      });
      const result = (await response.json()) as AboutSection | ApiError;
      if (!response.ok || !("id" in result)) {
        const apiError = result as ApiError;
        const fieldErrors = Object.entries(apiError.issues?.fieldErrors ?? {}).flatMap(
          ([field, messages]) => (messages ?? []).map((message) => `${field}: ${message}`),
        );
        throw new Error(
          [...(apiError.issues?.formErrors ?? []), ...fieldErrors].join(" ") ||
            apiError.error ||
            "Could not save this section.",
        );
      }
      await load();
      setEditing(null);
      toast.success(section.id ? "About section updated" : "About section added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this section.");
    } finally {
      setBusy(false);
    }
  };

  const createSection = (type: AboutSectionType) => {
    const order = Math.max(0, ...sections.map((section) => section.order)) + 1;
    setEditing({
      type,
      title: "",
      description: "",
      image: "",
      imageAlt: "",
      buttonLabel: type === "CLOSING" ? "Speak to an Advisor" : "",
      buttonDestination: type === "CLOSING" ? "/contact" : "",
      items: [],
      order,
    });
    setTypePickerOpen(false);
  };

  const remove = async (section: AboutSection) => {
    try {
      const response = await fetch(`/api/admin/about/sections/${encodeURIComponent(section.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const result = (await response.json()) as ApiError;
        throw new Error(result.error ?? "Could not delete this section.");
      }
      setSections((current) => current.filter((item) => item.id !== section.id));
      setPendingDelete(null);
      toast.success("About section removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove this section.");
    }
  };

  return (
    <div>
      <PageHeader title="About" sub="Manage the content shown on the About page." />

      <section aria-labelledby="about-sections-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="about-sections-heading" className="text-2xl font-medium">
              Sections
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Edit each document-led section below. Upload approved photography in its section
              editor.
            </p>
          </div>
          {can.edit && (
            <button
              type="button"
              onClick={() => setTypePickerOpen(true)}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-primary-foreground hover:bg-ink"
            >
              <Plus className="h-4 w-4" /> Create section
            </button>
          )}
        </div>

        {!ready ? (
          <Panel>Loading About sections…</Panel>
        ) : loadError ? (
          <Panel>
            {loadError}
            <button
              type="button"
              onClick={() => void load()}
              className="ml-3 text-primary underline"
            >
              Retry
            </button>
          </Panel>
        ) : sections.length === 0 ? (
          <Panel>No About sections yet.</Panel>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[...sections]
              .sort((a, b) => a.order - b.order)
              .map((section) => (
                <Panel key={section.id} className="!p-3">
                  <div className="relative aspect-[16/8] overflow-hidden rounded-[1.25rem] bg-cream">
                    {section.image ? (
                      <img
                        src={section.image}
                        alt={section.imageAlt || section.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : section.type === "TEAM" ? (
                      <div className="flex h-full flex-col items-center justify-center bg-cream text-muted-foreground">
                        <p className="text-lg font-medium">Team profiles</p>
                        <p className="text-sm">Managed below</p>
                      </div>
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <ImagePlus className="h-8 w-8" />
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-background px-3 py-1 text-xs font-medium">
                      {String(section.order).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="text-xs text-primary">
                      {ABOUT_SECTION_TYPES.find((type) => type.value === section.type)?.label ??
                        "Hero image section"}
                    </p>
                    <h3 className="mt-1 truncate text-lg font-medium">
                      {section.title ||
                        ABOUT_SECTION_TYPES.find((type) => type.value === section.type)?.label}
                    </h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                      {section.type === "TEAM"
                        ? "Team profiles are managed in the Team section below."
                        : section.items.length > 0
                          ? `${section.items.length} content items`
                          : section.description}
                    </p>
                    <div className="mt-4 flex justify-end gap-2 border-t border-cream pt-3">
                      {can.edit && (
                        <button
                          type="button"
                          onClick={() => setEditing(section)}
                          aria-label={`Edit ${section.type} section`}
                          className="rounded-full bg-cream p-2.5 hover:bg-primary hover:text-primary-foreground"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {can.delete && (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(section)}
                          aria-label={`Delete ${section.title || "About"} section`}
                          className="rounded-full bg-cream p-2.5 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </Panel>
              ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <TeamManager embedded />
      </section>

      {editing && (
        <AboutSectionEditor
          key={editing.id ?? "new-about-section"}
          section={editing}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}

      <Dialog open={typePickerOpen} onOpenChange={setTypePickerOpen}>
        <DialogContent className="max-w-2xl rounded-[1.5rem]">
          <DialogHeader>
            <DialogTitle className="text-2xl">Create an About section</DialogTitle>
            <DialogDescription>Choose a designed layout, then add its content.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {ADDABLE_ABOUT_SECTION_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => createSection(type.value)}
                className="rounded-xl border border-border bg-cream/60 p-4 text-left transition-colors hover:border-primary hover:bg-primary/5"
              >
                <span className="block font-medium">{type.label}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-[1.25rem]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this About section?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.title
                ? `“${pendingDelete.title}” will be removed from the About page.`
                : "This section will be removed from the About page."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) void remove(pendingDelete);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete section
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
