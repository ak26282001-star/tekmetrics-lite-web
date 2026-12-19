import type { Vendor } from "./types"

/** Only http(s) links are ever stored or rendered (blocks javascript: and similar). */
export function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

/** Accepts "napaonline.com" and turns it into "https://napaonline.com". */
export function normalizeUrl(value: string) {
  const v = value.trim()
  if (!v) return ""
  return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`
}

/**
 * Placeholders a vendor search link can use. {q} is the vehicle + part together
 * ("2019 Honda CR-V brake pads"), which works with most dealers' plain search boxes.
 */
export const PLACEHOLDERS = ["{q}", "{part}", "{year}", "{make}", "{model}", "{vin}"] as const

/** The word staff search for when teaching the app a vendor's search link. */
export const SAMPLE_SEARCH_WORD = "brakepads"

export function hasPlaceholder(template: string) {
  return PLACEHOLDERS.some((p) => template.includes(p))
}

/**
 * Turns a pasted search-results link into a template: the sample word becomes {q}.
 * Links that already contain placeholders are left alone.
 */
export function toSearchTemplate(link: string) {
  const url = normalizeUrl(link)
  if (!url || hasPlaceholder(url)) return url
  return url.replace(new RegExp(SAMPLE_SEARCH_WORD, "gi"), "{q}")
}

export type OrderContext = {
  part?: string
  vehicle?: { year: string; make: string; model: string; vin: string }
}

/**
 * Where to send the user to order: the vendor's search filled in with the vehicle and part
 * when the vendor has a search link, otherwise its website. Returns null for unsafe links.
 */
export function vendorOrderUrl(vendor: Pick<Vendor, "website" | "searchUrl">, ctx: OrderContext = {}) {
  const part = ctx.part?.trim() ?? ""
  const v = ctx.vehicle
  const values: Record<(typeof PLACEHOLDERS)[number], string> = {
    "{q}": [v?.year, v?.make, v?.model, part].filter(Boolean).join(" "),
    "{part}": part,
    "{year}": v?.year ?? "",
    "{make}": v?.make ?? "",
    "{model}": v?.model ?? "",
    "{vin}": v?.vin ?? "",
  }
  // Use the search link only if every placeholder it needs has a value
  const template = vendor.searchUrl
  const usable = template && PLACEHOLDERS.every((p) => !template.includes(p) || values[p])
  const url = usable
    ? PLACEHOLDERS.reduce((acc, p) => acc.replaceAll(p, encodeURIComponent(values[p])), template)
    : vendor.website
  return isHttpUrl(url) ? url : null
}

export function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, "")
  } catch {
    return url
  }
}

/**
 * Common US parts dealers with their public search links pre-filled, so ordering opens the
 * vehicle + part search directly instead of the home page. Shops can edit or clear these.
 * WorldPac ordering needs a speedDIAL account login, so it stays website-only.
 * RockAuto's public search is by part number/keyword, so it gets the part only.
 */
export const COMMON_VENDORS = [
  {
    name: "NAPA Auto Parts",
    website: "https://www.napaonline.com",
    searchUrl: "https://www.napaonline.com/en/search?text={q}",
  },
  {
    name: "AutoZone",
    website: "https://www.autozone.com",
    searchUrl: "https://www.autozone.com/searchresult?searchText={q}",
  },
  {
    name: "O'Reilly Auto Parts",
    website: "https://www.oreillyauto.com",
    searchUrl: "https://www.oreillyauto.com/search?q={q}",
  },
  {
    name: "Advance Auto Parts",
    website: "https://shop.advanceautoparts.com",
    searchUrl: "https://shop.advanceautoparts.com/web/SearchResults?searchTerm={q}",
  },
  {
    name: "RockAuto",
    website: "https://www.rockauto.com",
    searchUrl: "https://www.rockauto.com/en/partsearch/?partnum={part}",
  },
  { name: "WorldPac", website: "https://www.worldpac.com", searchUrl: "" },
]

/**
 * Fills in the known search link for a common vendor that doesn't have one yet.
 * Never overwrites a link the shop set (or cleared on purpose after editing the name/website
 * away from the common vendor). Matching is by website host, then by name.
 */
export function withKnownSearchUrl<T extends Pick<Vendor, "name" | "website" | "searchUrl">>(vendor: T): T {
  if (vendor.searchUrl.trim()) return vendor
  const known =
    COMMON_VENDORS.find((v) => v.searchUrl && hostOf(v.website) === hostOf(vendor.website)) ??
    COMMON_VENDORS.find((v) => v.searchUrl && v.name.toLowerCase() === vendor.name.trim().toLowerCase())
  return known ? { ...vendor, searchUrl: known.searchUrl } : vendor
}
