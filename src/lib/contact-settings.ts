export type ContactOffice = { city: string; address: string };

export type ContactSettingsData = {
  heading: string;
  headingAccent: string;
  subheading: string;
  phone: string;
  whatsapp: string;
  email: string;
  hours: string;
  instagramUrl: string;
  linkedinUrl: string;
  xUrl: string;
  offices: ContactOffice[];
  mapTitle: string;
  mapLatitude: number | null;
  mapLongitude: number | null;
  mapAddress: string;
  mapZoom: number;
};

export const DEFAULT_CONTACT_SETTINGS: ContactSettingsData = {
  heading: "Talk",
  headingAccent: "to us",
  subheading: "A private advisor will reply within 24 hours — or call us directly.",
  phone: "",
  whatsapp: "",
  email: "",
  hours: "",
  instagramUrl: "",
  linkedinUrl: "",
  xUrl: "",
  offices: [],
  mapTitle: "Najm Estates office map",
  mapLatitude: null,
  mapLongitude: null,
  mapAddress: "",
  mapZoom: 13,
};

export function getMapQuery(
  s: Pick<ContactSettingsData, "mapLatitude" | "mapLongitude" | "mapAddress">,
) {
  if (s.mapLatitude != null && s.mapLongitude != null) return `${s.mapLatitude},${s.mapLongitude}`;
  return s.mapAddress.trim();
}

export function getMapUrl(s: ContactSettingsData) {
  const q = getMapQuery(s);
  if (!q) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${s.mapZoom}&output=embed`;
}

export function getMapLink(s: ContactSettingsData) {
  const q = getMapQuery(s);
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

export function toContactSettings(
  row: Partial<Record<keyof ContactSettingsData, unknown>> | null,
): ContactSettingsData {
  const d = DEFAULT_CONTACT_SETTINGS;
  if (!row) return d;
  const offices = Array.isArray(row.offices)
    ? (row.offices as unknown[])
        .filter((o): o is ContactOffice => !!o && typeof (o as ContactOffice).city === "string")
        .map((o) => ({ city: o.city, address: typeof o.address === "string" ? o.address : "" }))
        .filter(
          (office) =>
            ![
              "Riyadh (HQ)|King Fahd Rd, Al Olaya",
              "Jeddah|Corniche Rd, Al Shati",
              "Dammam|Prince Turki St, Corniche",
            ].includes(`${office.city}|${office.address}`),
        )
    : d.offices;
  const str = (v: unknown, fb: string) => (typeof v === "string" ? v : fb);
  const confirmed = (value: unknown, fallback: string, placeholders: string[]) => {
    const text = str(value, fallback);
    return placeholders.includes(text) ? "" : text;
  };
  const hasExampleCoordinates = row.mapLatitude === 24.694 && row.mapLongitude === 46.685;
  return {
    heading: str(row.heading, d.heading),
    headingAccent: str(row.headingAccent, d.headingAccent),
    subheading: str(row.subheading, d.subheading),
    phone: confirmed(row.phone, d.phone, ["+966 11 000 0000"]),
    whatsapp: str(row.whatsapp, d.whatsapp),
    email: confirmed(row.email, d.email, ["hello@najmestate.sa"]),
    hours: confirmed(row.hours, d.hours, ["Sun–Thu 9:00–21:00 · Fri–Sat by appointment"]),
    instagramUrl: str(row.instagramUrl, d.instagramUrl),
    linkedinUrl: str(row.linkedinUrl, d.linkedinUrl),
    xUrl: str(row.xUrl, d.xUrl),
    offices,
    mapTitle: str(row.mapTitle, d.mapTitle),
    mapLatitude:
      typeof row.mapLatitude === "number" && !hasExampleCoordinates ? row.mapLatitude : null,
    mapLongitude:
      typeof row.mapLongitude === "number" && !hasExampleCoordinates ? row.mapLongitude : null,
    mapAddress: str(row.mapAddress, d.mapAddress),
    mapZoom: typeof row.mapZoom === "number" ? row.mapZoom : d.mapZoom,
  };
}
