import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { sendContactEnquiryEmail } from "@/lib/email";
import { toContactSettings } from "@/lib/contact-settings";

export const dynamic = "force-dynamic";

const enquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  phone: z.string().trim().min(5).max(40),
  message: z.string().trim().max(2000).optional(),
  investorType: z.string().trim().max(80).optional(),
  propertySlug: z.string().trim().min(1).max(200),
  propertyTitle: z.string().trim().max(200).optional(),
  source: z.enum(["property-page", "home-modal", "contact-page"]).default("property-page"),
  interest: z.string().trim().max(100).optional(),
  preferredContact: z.enum(["WhatsApp", "Call", "Online Meeting"]).optional(),
  consent: z.boolean().optional(),
  website: z.string().max(200).optional(),
});

// Public endpoint: guests can request a private dossier / tour for a property.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Please check the form and try again." }, { status: 400 });
  }
  const data = parsed.data;

  if (data.website?.trim()) {
    return Response.json({ error: "Please check the form and try again." }, { status: 400 });
  }
  if (
    data.source === "contact-page" &&
    (!data.consent || !data.interest || !data.preferredContact)
  ) {
    return Response.json(
      { error: "Please complete the required contact details." },
      { status: 400 },
    );
  }

  // Link to the real listing when it exists; sample properties are stored by slug/title only.
  const [listing, session] = await Promise.all([
    prisma.listing.findUnique({
      where: { slug: data.propertySlug },
      select: { id: true, title: true },
    }),
    auth().catch(() => null),
  ]);

  if (data.source === "contact-page") {
    const contactSettings = await prisma.contactSettings
      .findUnique({
        where: { id: "main" },
        select: { email: true },
      })
      .catch(() => null);
    const recipient =
      toContactSettings(contactSettings).email.trim() || process.env["CONTACT_ENQUIRY_EMAIL"] || "";
    if (!recipient) {
      return Response.json(
        { error: "Enquiry email is not configured. Please contact us directly." },
        { status: 503 },
      );
    }
    try {
      await sendContactEnquiryEmail(recipient, {
        name: data.name,
        phone: data.phone,
        ...(data.email ? { emailAddress: data.email } : {}),
        interest: data.interest!,
        preferredContact: data.preferredContact!,
        ...(data.message ? { message: data.message } : {}),
      });
    } catch (cause) {
      console.error("Contact enquiry email delivery failed", cause);
      return Response.json(
        { error: "We could not send your enquiry right now. Please try a direct contact option." },
        { status: 503 },
      );
    }
  }

  const enquiry = await prisma.enquiry.create({
    data: {
      listingId: listing?.id ?? null,
      senderId: session?.user?.id ?? null,
      name: data.name,
      email: (data.email || session?.user?.email || "not-provided@guest.local").toLowerCase(),
      phone: data.phone,
      message:
        data.source === "contact-page"
          ? [
              `Interest: ${data.interest}`,
              `Preferred contact: ${data.preferredContact}`,
              data.message ? `Additional requirements: ${data.message}` : "",
            ]
              .filter(Boolean)
              .join("\n")
          : data.message ||
            `Private ${data.source === "home-modal" ? "tour & floorplans" : "dossier"} request`,
      investorType: data.investorType || null,
      propertySlug: data.propertySlug,
      propertyTitle: listing?.title ?? data.propertyTitle ?? null,
      source: data.source,
    },
    select: { id: true },
  });

  return Response.json({ ok: true, id: enquiry.id }, { status: 201 });
}
