export function slugify(value: string, fallback = "item") {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || fallback;
}

export async function uniqueSlug(
  value: string,
  exists: (candidate: string) => Promise<boolean>,
  currentSlug?: string | null,
  fallback = "item",
) {
  const base = slugify(value, fallback);
  if (base === currentSlug) return base;
  let candidate = base;
  let suffix = 2;
  while (await exists(candidate)) candidate = `${base}-${suffix++}`;
  return candidate;
}
