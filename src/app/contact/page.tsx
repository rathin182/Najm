"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Clock3, Mail, MapPin, MessageCircle, Phone, Video } from "lucide-react";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import {
  DEFAULT_CONTACT_SETTINGS,
  getMapLink,
  getMapUrl,
  type ContactSettingsData,
} from "@/lib/contact-settings";

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const whatsappHref = (phone: string, message = "") => {
  const number = phone.replace(/\D/g, "");
  return number
    ? `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`
    : "";
};

function Contact() {
  const [settings, setSettings] = useState<ContactSettingsData>(DEFAULT_CONTACT_SETTINGS);

  useEffect(() => {
    fetch("/api/contact-settings", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: ContactSettingsData | null) => data && setSettings(data))
      .catch(() => {});
  }, []);

  const mapUrl = getMapUrl(settings);
  const mapLink = getMapLink(settings);
  const phone = settings.phone.trim();
  const whatsapp = settings.whatsapp.trim();
  const email = settings.email.trim();
  const socials = [
    { label: "Instagram", href: settings.instagramUrl },
    { label: "LinkedIn", href: settings.linkedinUrl },
    { label: "X", href: settings.xUrl },
  ].filter((item) => item.href && /^https:\/\//i.test(item.href));

  return (
    <main className="px-4 pb-20 pt-28 md:px-6 md:pt-32">
      <div className="mx-auto max-w-[1100px]">
        <header className="overflow-hidden rounded-[1.75rem] bg-[#18523f] px-6 py-9 text-center text-white sm:px-10 sm:py-11">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/65">
            Najm Estates
          </p>
          <h1 className="mt-3 text-3xl font-medium sm:text-4xl">Let’s Talk Real Estate.</h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Wherever you are in the world, your next property journey begins with a conversation.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {whatsapp && (
              <a
                href={whatsappHref(whatsapp)}
                target="_blank"
                rel="noreferrer"
                className="group rounded-2xl bg-[#f6f1e7] px-5 py-4 text-ink transition-transform hover:-translate-y-0.5"
              >
                <MessageCircle className="mx-auto h-5 w-5 text-primary" />
                <span className="mt-2 block font-semibold">WhatsApp</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Chat with an advisor
                </span>
              </a>
            )}
            {phone && (
              <a
                href={telHref(phone)}
                className="group rounded-2xl bg-[#f6f1e7] px-5 py-4 text-ink transition-transform hover:-translate-y-0.5"
              >
                <Phone className="mx-auto h-5 w-5 text-primary" />
                <span className="mt-2 block font-semibold">Call Us</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">Speak directly</span>
              </a>
            )}
            {whatsapp && (
              <a
                href={whatsappHref(
                  whatsapp,
                  "Hello, I would like to arrange an online meeting with a Najm Estates advisor.",
                )}
                target="_blank"
                rel="noreferrer"
                className="group rounded-2xl bg-[#f6f1e7] px-5 py-4 text-ink transition-transform hover:-translate-y-0.5"
              >
                <Video className="mx-auto h-5 w-5 text-primary" />
                <span className="mt-2 block font-semibold">Online Meeting</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Personal consultation
                </span>
              </a>
            )}
          </div>
        </header>

        <section
          className="mt-10 rounded-[1.75rem] bg-background p-5 shadow-soft sm:mt-12 sm:p-8 lg:p-10"
          aria-labelledby="contact-form-title"
        >
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Client enquiry
            </p>
            <h2 id="contact-form-title" className="mt-2 text-2xl font-medium sm:text-3xl">
              Tell us how we can help.
            </h2>
          </div>
          <EnquiryForm contactMode cta="Submit Enquiry" />
        </section>

        {(phone || email || settings.hours) && (
          <section className="mt-10 sm:mt-12" aria-labelledby="company-contact-title">
            <h2 id="company-contact-title" className="text-xl font-medium sm:text-2xl">
              Company contact details
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {phone && (
                <a
                  href={telHref(phone)}
                  className="flex items-center gap-4 rounded-2xl bg-cream p-5"
                >
                  <Phone className="h-5 w-5 shrink-0 text-primary" />
                  <span>
                    <span className="block text-sm text-muted-foreground">Telephone</span>
                    <span className="font-medium">{phone}</span>
                  </span>
                </a>
              )}
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="flex min-w-0 items-center gap-4 rounded-2xl bg-cream p-5"
                >
                  <Mail className="h-5 w-5 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block text-sm text-muted-foreground">Email</span>
                    <span className="break-all font-medium">{email}</span>
                  </span>
                </a>
              )}
              {settings.hours && (
                <div className="flex items-center gap-4 rounded-2xl bg-cream p-5">
                  <Clock3 className="h-5 w-5 shrink-0 text-primary" />
                  <span>
                    <span className="block text-sm text-muted-foreground">
                      Business hours · Saudi time
                    </span>
                    <span className="font-medium">{settings.hours}</span>
                  </span>
                </div>
              )}
            </div>
          </section>
        )}

        {(settings.offices.length > 0 || mapUrl) && (
          <section className="mt-10 sm:mt-12" aria-labelledby="office-title">
            <h2 id="office-title" className="text-xl font-medium sm:text-2xl">
              Office location
            </h2>
            {settings.offices.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {settings.offices.map((office, index) => (
                  <article key={`${office.city}-${index}`} className="rounded-2xl bg-cream p-5">
                    <MapPin className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 font-medium">{office.city}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{office.address}</p>
                  </article>
                ))}
              </div>
            )}
            {mapUrl && (
              <div className="mt-4 h-[320px] overflow-hidden rounded-[1.5rem] bg-cream sm:h-[400px]">
                <iframe
                  title={settings.mapTitle}
                  src={mapUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            )}
            {mapLink && (
              <a
                href={mapLink}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary"
              >
                Open location in Google Maps <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </section>
        )}

        {socials.length > 0 && (
          <section className="mt-10 sm:mt-12" aria-labelledby="social-title">
            <h2 id="social-title" className="text-xl font-medium sm:text-2xl">
              Social media
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-cream px-5 py-3 text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {social.label}
                  <ArrowUpRight className="ml-2 inline h-4 w-4" />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default Contact;
