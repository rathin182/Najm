/** Build a same-site detail URL that remembers the page it was opened from. */
export function withReturnTo(href: string, returnTo: string) {
  const hashIndex = href.indexOf("#");
  const path = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : href.slice(hashIndex + 1);
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}from=${encodeURIComponent(returnTo)}${hash ? `#${hash}` : ""}`;
}

/** Accept only local paths so a return link cannot redirect off-site. */
export function safeReturnTo(value: string | string[] | undefined, fallback: string) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return fallback;
  try {
    const url = new URL(value, "https://najm.invalid");
    if (url.origin !== "https://najm.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
