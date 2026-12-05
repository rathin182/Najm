"use client";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { COUNTRIES, DEFAULT_COUNTRY, flagEmoji, joinPhone } from "@/lib/country-codes";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z
    .union([z.string().trim().email("Enter a valid email").max(255), z.literal("")])
    .optional(),
  // Local number only (country code is chosen separately and joined on submit).
  phone: z
    .string()
    .trim()
    .min(5, "Enter a valid phone")
    .max(15, "Enter a valid phone")
    .regex(/^[\d\s\-()]+$/, "Enter a valid phone"),
  message: z.string().trim().max(1000).optional(),
  interest: z.string().optional(),
  preferredContact: z.string().optional(),
  consent: z.string().optional(),
  website: z.string().optional(),
});

const INTERESTS = [
  "Property purchase",
  "Investment",
  "Makkah & Madinah",
  "International properties",
  "Premium Residency",
  "General enquiry",
] as const;
const CONTACT_METHODS = ["WhatsApp", "Call", "Online Meeting"] as const;

export function EnquiryForm({
  cta = "Send enquiry",
  defaultMessage = "",
  propertyId,
  propertyTitle,
  onSuccess,
  contactMode = false,
}: {
  cta?: string;
  defaultMessage?: string;
  /** Slug/id of the property this enquiry is for. Omit for general contact forms. */
  propertyId?: string;
  propertyTitle?: string;
  onSuccess?: () => void;
  contactMode?: boolean;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (submitting) return;
        const form = e.currentTarget;
        const fd = new FormData(form);
        const r = schema.safeParse(Object.fromEntries(fd));
        if (!r.success) {
          const errs: Record<string, string> = {};
          r.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
          setErrors(errs);
          return;
        }
        if (contactMode) {
          const missing: Record<string, string> = {};
          if (!INTERESTS.includes(r.data["interest"] as (typeof INTERESTS)[number]))
            missing["interest"] = "Choose what you are interested in";
          if (
            !CONTACT_METHODS.includes(
              r.data["preferredContact"] as (typeof CONTACT_METHODS)[number],
            )
          )
            missing["preferredContact"] = "Choose a preferred contact method";
          if (r.data["consent"] !== "yes") missing["consent"] = "Please consent to being contacted";
          if (Object.keys(missing).length) {
            setErrors(missing);
            return;
          }
        }
        setErrors({});
        setSubmitting(true);
        try {
          const phoneCountry = String(fd.get("phoneCountry") ?? DEFAULT_COUNTRY);
          // Strip a leading trunk 0 (e.g. 05x -> 5x) before attaching the dial code.
          const localNumber = r.data.phone.replace(/^0(?!0)/, "");
          const fullPhone = joinPhone(phoneCountry, localNumber);
          const res = await fetch("/api/enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...r.data,
              phone: fullPhone,
              message: r.data.message || undefined,
              // The API requires a property reference; general forms are tagged "general-enquiry".
              propertySlug: propertyId ?? "general-enquiry",
              propertyTitle: propertyTitle ?? (propertyId ? undefined : "General enquiry"),
              source: "property-page",
              ...(contactMode
                ? {
                    source: "contact-page",
                    interest: r.data.interest,
                    preferredContact: r.data.preferredContact,
                    consent: r.data.consent === "yes",
                    website: r.data.website,
                  }
                : {}),
            }),
          });
          if (!res.ok) {
            const body = await res.json().catch(() => null);
            throw new Error(body?.error ?? "Something went wrong. Please try again.");
          }
          form.reset();
          toast.success(
            contactMode
              ? "Thank you — your enquiry has been sent."
              : "Thank you — an advisor will contact you within 24 hours.",
          );
          onSuccess?.();
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : "Something went wrong. Please try again.",
          );
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <div>
        <label
          className="mb-1.5 block px-3 text-sm font-medium"
          htmlFor={contactMode ? "contact-name" : undefined}
        >
          Full name *
        </label>
        <input
          id={contactMode ? "contact-name" : undefined}
          name="name"
          type="text"
          autoComplete="name"
          required
          placeholder="Full name"
          className="field"
        />
        {errors["name"] && <p className="mt-2 px-4 text-sm text-destructive">{errors["name"]}</p>}
      </div>
      <div>
        {contactMode && (
          <label className="mb-1.5 block px-3 text-sm font-medium" htmlFor="contact-email">
            Email address (optional)
          </label>
        )}
        <input
          id={contactMode ? "contact-email" : undefined}
          name="email"
          type="email"
          autoComplete="email"
          required={!contactMode}
          placeholder="Email address"
          className="field"
        />
        {errors["email"] && <p className="mt-2 px-4 text-sm text-destructive">{errors["email"]}</p>}
      </div>
      <div>
        {contactMode && (
          <label className="mb-1.5 block px-3 text-sm font-medium">WhatsApp / mobile *</label>
        )}
        <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-2">
          <div className="relative">
            <select
              name="phoneCountry"
              aria-label="Country code"
              defaultValue={DEFAULT_COUNTRY}
              className="field truncate !pr-10"
            >
              {COUNTRIES.map((c) => (
                <option key={c.iso} value={c.iso}>
                  {flagEmoji(c.iso)} {c.dial} {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </div>
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            aria-label="Phone number"
            placeholder="Phone number"
            className="field"
          />
        </div>
        {errors["phone"] && <p className="mt-2 px-4 text-sm text-destructive">{errors["phone"]}</p>}
      </div>
      {contactMode && (
        <div>
          <label className="mb-1.5 block px-3 text-sm font-medium" htmlFor="contact-interest">
            I’m interested in *
          </label>
          <select id="contact-interest" name="interest" defaultValue="" required className="field">
            <option value="" disabled>
              Select an interest
            </option>
            {INTERESTS.map((interest) => (
              <option key={interest} value={interest}>
                {interest}
              </option>
            ))}
          </select>
          {errors["interest"] && (
            <p className="mt-2 px-4 text-sm text-destructive">{errors["interest"]}</p>
          )}
        </div>
      )}
      {contactMode && (
        <div>
          <label className="mb-1.5 block px-3 text-sm font-medium" htmlFor="contact-method">
            Preferred contact method *
          </label>
          <select
            id="contact-method"
            name="preferredContact"
            defaultValue=""
            required
            className="field"
          >
            <option value="" disabled>
              Select a contact method
            </option>
            {CONTACT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
          {errors["preferredContact"] && (
            <p className="mt-2 px-4 text-sm text-destructive">{errors["preferredContact"]}</p>
          )}
        </div>
      )}
      <div>
        {contactMode && (
          <label className="mb-1.5 block px-3 text-sm font-medium" htmlFor="contact-message">
            Additional requirements (optional)
          </label>
        )}
        <textarea
          id={contactMode ? "contact-message" : undefined}
          name="message"
          rows={contactMode ? 3 : 4}
          defaultValue={defaultMessage}
          placeholder="Additional requirements"
          className="field resize-y rounded-[1.75rem]"
        />
      </div>
      {contactMode && (
        <>
          <div
            aria-hidden="true"
            className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
          >
            <label htmlFor="contact-website">Leave this field empty</label>
            <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <label className="flex items-start gap-3 px-3 text-sm leading-relaxed text-muted-foreground">
            <input
              name="consent"
              type="checkbox"
              value="yes"
              required
              className="mt-1 h-4 w-4 accent-primary"
            />
            <span>
              I consent to Najm Estates contacting me about this enquiry. Read our{" "}
              <a href="/privacy-policy" className="text-primary underline">
                Privacy Policy
              </a>
              .
            </span>
          </label>
          {errors["consent"] && (
            <p className="-mt-3 px-4 text-sm text-destructive">{errors["consent"]}</p>
          )}
        </>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="mt-2 flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-lg text-primary-foreground transition-colors hover:bg-ink disabled:opacity-60"
      >
        {submitting ? "Sending…" : contactMode ? "Submit Enquiry" : cta}{" "}
        <ArrowUpRight className="h-5 w-5" />
      </button>
    </form>
  );
}
