import { guessVehicleClass, type VehicleClass } from "./menu-jobs"

/**
 * Curated year/make/model lists for the vehicle form dropdowns — common US
 * makes and the models a small shop actually sees, so staff tap instead of
 * type (and spelling stays consistent for search/parts). Not exhaustive:
 * every dropdown has an "Other" choice that keeps free text, and VIN decode
 * values that aren't listed land in Other with the text preserved.
 */

export type CatalogModel = { name: string; vehicleClass: VehicleClass }

const car = (name: string): CatalogModel => ({ name, vehicleClass: "car" })
const suv = (name: string): CatalogModel => ({ name, vehicleClass: "suv" })
const truck = (name: string): CatalogModel => ({ name, vehicleClass: "truck" })

export const VEHICLE_CATALOG: Record<string, CatalogModel[]> = {
  Toyota: [car("Camry"), car("Corolla"), car("Prius"), car("Avalon"), car("86"), suv("RAV4"), suv("Highlander"), suv("4Runner"), suv("Sequoia"), suv("Land Cruiser"), suv("Venza"), suv("C-HR"), truck("Tacoma"), truck("Tundra"), suv("Sienna")],
  Honda: [car("Accord"), car("Civic"), car("Insight"), suv("CR-V"), suv("HR-V"), suv("Pilot"), suv("Passport"), suv("Odyssey"), truck("Ridgeline")],
  Nissan: [car("Altima"), car("Sentra"), car("Maxima"), car("Versa"), car("370Z"), suv("Rogue"), suv("Murano"), suv("Pathfinder"), suv("Armada"), suv("Kicks"), truck("Titan"), truck("Frontier"), suv("Quest")],
  Ford: [truck("F-150"), truck("F-250"), truck("F-350"), truck("Ranger"), truck("Maverick"), suv("Escape"), suv("Explorer"), suv("Edge"), suv("Expedition"), suv("Bronco"), suv("Bronco Sport"), suv("EcoSport"), car("Mustang"), car("Fusion"), car("Focus"), car("Fiesta"), suv("Transit"), suv("Transit Connect"), suv("E-Series")],
  Chevrolet: [truck("Silverado 1500"), truck("Silverado 2500"), truck("Colorado"), suv("Equinox"), suv("Traverse"), suv("Tahoe"), suv("Suburban"), suv("Blazer"), suv("Trailblazer"), car("Malibu"), car("Cruze"), car("Impala"), car("Camaro"), car("Corvette"), car("Spark"), car("Sonic"), car("Volt"), car("Bolt EV"), suv("Express")],
  Jeep: [suv("Wrangler"), suv("Grand Cherokee"), suv("Cherokee"), suv("Compass"), suv("Renegade"), suv("Wagoneer"), truck("Gladiator")],
  Dodge: [car("Charger"), car("Challenger"), suv("Durango"), suv("Journey"), suv("Hornet"), car("Dart"), suv("Grand Caravan")],
  Ram: [truck("1500"), truck("2500"), truck("3500"), suv("ProMaster"), suv("ProMaster City")],
  GMC: [truck("Sierra 1500"), truck("Sierra 2500"), truck("Canyon"), suv("Acadia"), suv("Terrain"), suv("Yukon"), suv("Yukon XL"), suv("Savana")],
  Hyundai: [car("Elantra"), car("Sonata"), car("Accent"), car("Veloster"), suv("Tucson"), suv("Santa Fe"), suv("Palisade"), suv("Kona"), suv("Venue"), suv("Ioniq 5"), truck("Santa Cruz")],
  Kia: [car("Forte"), car("K5"), car("Rio"), car("Stinger"), suv("Sorento"), suv("Telluride"), suv("Sportage"), suv("Seltos"), suv("Soul"), suv("Carnival"), suv("EV6")],
  Subaru: [suv("Outback"), suv("Forester"), suv("Crosstrek"), suv("Ascent"), car("Impreza"), car("Legacy"), car("WRX"), car("BRZ")],
  Mazda: [car("Mazda3"), car("Mazda6"), suv("CX-3"), suv("CX-30"), suv("CX-5"), suv("CX-50"), suv("CX-9"), suv("CX-90"), car("MX-5 Miata")],
  Volkswagen: [car("Jetta"), car("Passat"), car("Golf"), car("GTI"), car("Beetle"), suv("Tiguan"), suv("Atlas"), suv("Taos"), suv("ID.4")],
  BMW: [car("3 Series"), car("5 Series"), car("7 Series"), car("2 Series"), car("4 Series"), suv("X1"), suv("X3"), suv("X5"), suv("X7"), car("Z4"), car("i4")],
  "Mercedes-Benz": [car("C-Class"), car("E-Class"), car("S-Class"), car("A-Class"), car("CLA"), suv("GLA"), suv("GLB"), suv("GLC"), suv("GLE"), suv("GLS"), suv("G-Class"), suv("Sprinter"), suv("Metris")],
  Audi: [car("A3"), car("A4"), car("A5"), car("A6"), car("A7"), car("A8"), suv("Q3"), suv("Q5"), suv("Q7"), suv("Q8"), car("TT")],
  Lexus: [car("ES"), car("IS"), car("LS"), suv("RX"), suv("NX"), suv("UX"), suv("GX"), suv("LX")],
  Acura: [car("TLX"), car("ILX"), car("Integra"), suv("MDX"), suv("RDX")],
  Infiniti: [car("Q50"), car("Q60"), suv("QX50"), suv("QX55"), suv("QX60"), suv("QX80")],
  Cadillac: [car("CT4"), car("CT5"), suv("XT4"), suv("XT5"), suv("XT6"), suv("Escalade")],
  Tesla: [car("Model 3"), car("Model S"), suv("Model Y"), suv("Model X"), truck("Cybertruck")],
  Chrysler: [car("300"), suv("Pacifica"), suv("Voyager")],
  Buick: [suv("Encore"), suv("Envision"), suv("Enclave"), car("LaCrosse"), car("Regal")],
  Lincoln: [suv("Navigator"), suv("Aviator"), suv("Corsair"), suv("Nautilus"), car("MKZ"), car("Continental")],
  Mitsubishi: [suv("Outlander"), suv("Eclipse Cross"), car("Mirage"), suv("Outlander Sport")],
  Volvo: [suv("XC40"), suv("XC60"), suv("XC90"), car("S60"), car("S90"), suv("V60")],
  "Land Rover": [suv("Range Rover"), suv("Range Rover Sport"), suv("Discovery"), suv("Defender"), suv("Evoque")],
  Porsche: [car("911"), car("Cayman"), car("Boxster"), car("Panamera"), car("Taycan"), suv("Cayenne"), suv("Macan")],
  Mini: [car("Cooper"), suv("Countryman"), car("Clubman")],
  Fiat: [car("500"), suv("500X")],
  Genesis: [car("G70"), car("G80"), car("G90"), suv("GV70"), suv("GV80")],
  Scion: [car("tC"), car("xB"), car("FR-S")],
  Pontiac: [car("G6"), suv("Vibe"), car("Grand Prix")],
  Saturn: [car("Ion"), car("Aura"), suv("Vue"), suv("Outlook")],
  Mercury: [car("Milan"), suv("Mariner"), car("Grand Marquis")],
  Saab: [car("9-3"), car("9-5")],
}

export const MAKES = Object.keys(VEHICLE_CATALOG)

/** Model years offered in the dropdown, newest first. Older = "Other" free text. */
export const YEARS: string[] = Array.from({ length: 2027 - 1990 + 1 }, (_, i) => String(2027 - i))

export const DRIVETRAINS = ["FWD", "AWD", "4WD", "RWD"] as const
export type Drivetrain = (typeof DRIVETRAINS)[number]

export const VEHICLE_CLASSES: { value: VehicleClass; label: string }[] = [
  { value: "car", label: "Car" },
  { value: "suv", label: "SUV / van" },
  { value: "truck", label: "Truck" },
]

const MAKE_ALIASES: Record<string, string> = {
  chevy: "Chevrolet",
  "mercedes benz": "Mercedes-Benz",
  mercedes: "Mercedes-Benz",
  vw: "Volkswagen",
  "landrover": "Land Rover",
  "range rover": "Land Rover",
  mini: "Mini",
}

const norm = (s: string) => s.trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ")

/** Canonical catalog make for a typed/decoded value, or null if not listed. */
export function canonicalMake(value: string): string | null {
  const n = norm(value)
  if (!n) return null
  if (MAKE_ALIASES[n]) return MAKE_ALIASES[n]
  return MAKES.find((m) => norm(m) === n) ?? null
}

export function modelsForMake(make: string): CatalogModel[] {
  const canonical = canonicalMake(make)
  return canonical ? VEHICLE_CATALOG[canonical] : []
}

/**
 * Canonical catalog model for a typed/decoded value under a make, or null.
 * VIN decode often returns e.g. "Camry" cleanly, but sometimes "RAV4 Hybrid"
 * or "F150" — a listed model that prefixes the value (or vice versa) matches,
 * and the caller keeps the original text in trim/Other when it doesn't.
 */
export function canonicalModel(make: string, value: string): CatalogModel | null {
  const models = modelsForMake(make)
  const n = norm(value).replace(/\s/g, "")
  if (!n) return null
  const exact = models.find((m) => norm(m.name).replace(/\s/g, "") === n)
  if (exact) return exact
  // Longest listed model that the decoded value starts with, e.g. "Silverado 1500 LT"
  const prefix = models
    .filter((m) => n.startsWith(norm(m.name).replace(/\s/g, "")))
    .sort((a, b) => b.name.length - a.name.length)[0]
  return prefix ?? null
}

/** Car/SUV/truck for menu times: catalog first, keyword guess as fallback. */
export function suggestVehicleClass(make: string, model: string): VehicleClass {
  return canonicalModel(make, model)?.vehicleClass ?? guessVehicleClass(make, model)
}
