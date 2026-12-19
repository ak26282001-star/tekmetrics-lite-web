import type { MenuJob } from "./types"

/**
 * Menu (canned) jobs with the shop's OWN standard times — not a Mitchell/MOTOR
 * guide. Base hours are for a typical sedan; SUV/truck/AWD add time, rust adds
 * a percentage, and overlapping jobs (shared teardown, e.g. pads + rotors)
 * bill the reduced overlap time when combined. Everything is shop-editable
 * on the Menu page; these seeds only fill an empty menu table.
 */
export type VehicleClass = "car" | "suv" | "truck"

export type MenuSeed = Omit<MenuJob, "id" | "createdAt">

const part = (description: string, unitPrice: number, quantity = 1) => ({ description, quantity, unitPrice })

export const MENU_SEED: MenuSeed[] = [
  // Brakes
  { slug: "front-brake-pads", title: "Front brake pads", category: "Brakes", baseHours: 1.2, suvAddHours: 0.2, truckAddHours: 0.4, awdAddHours: 0, overlapGroup: "front-brakes", overlapHours: 0.7, parts: [part("Ceramic brake pads (front)", 89)], active: true, sortOrder: 10 },
  { slug: "rear-brake-pads", title: "Rear brake pads", category: "Brakes", baseHours: 1.2, suvAddHours: 0.2, truckAddHours: 0.4, awdAddHours: 0, overlapGroup: "rear-brakes", overlapHours: 0.7, parts: [part("Ceramic brake pads (rear)", 79)], active: true, sortOrder: 11 },
  { slug: "front-rotors", title: "Front brake rotors (pair)", category: "Brakes", baseHours: 1.0, suvAddHours: 0.2, truckAddHours: 0.3, awdAddHours: 0, overlapGroup: "front-brakes", overlapHours: 0.4, parts: [part("Brake rotor (front)", 75, 2)], active: true, sortOrder: 12 },
  { slug: "rear-rotors", title: "Rear brake rotors (pair)", category: "Brakes", baseHours: 1.0, suvAddHours: 0.2, truckAddHours: 0.3, awdAddHours: 0, overlapGroup: "rear-brakes", overlapHours: 0.4, parts: [part("Brake rotor (rear)", 65, 2)], active: true, sortOrder: 13 },
  // Exhaust
  { slug: "muffler", title: "Muffler replacement", category: "Exhaust", baseHours: 1.0, suvAddHours: 0.2, truckAddHours: 0.3, awdAddHours: 0.2, overlapGroup: "exhaust", overlapHours: 0.6, parts: [part("Muffler", 180), part("Clamps & hangers", 25)], active: true, sortOrder: 20 },
  { slug: "exhaust-pipe", title: "Exhaust pipe / flex pipe", category: "Exhaust", baseHours: 1.2, suvAddHours: 0.2, truckAddHours: 0.3, awdAddHours: 0.2, overlapGroup: "exhaust", overlapHours: 0.7, parts: [part("Exhaust / flex pipe", 140)], active: true, sortOrder: 21 },
  { slug: "catalytic-converter", title: "Catalytic converter", category: "Exhaust", baseHours: 1.5, suvAddHours: 0.3, truckAddHours: 0.4, awdAddHours: 0.3, overlapGroup: "exhaust", overlapHours: 0.9, parts: [part("Catalytic converter (CARB/NY compliant)", 650), part("Gaskets & hardware", 35)], active: true, sortOrder: 22 },
  // Tires
  { slug: "tire-mount-balance", title: "Tire mount & balance (each)", category: "Tires", baseHours: 0.3, suvAddHours: 0.1, truckAddHours: 0.1, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [part("Valve stem & weights", 6)], active: true, sortOrder: 30 },
  { slug: "flat-repair", title: "Flat tire repair (plug & patch)", category: "Tires", baseHours: 0.5, suvAddHours: 0.1, truckAddHours: 0.1, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [part("Plug & patch kit", 8)], active: true, sortOrder: 31 },
  { slug: "tire-rotation", title: "Tire rotation", category: "Tires", baseHours: 0.3, suvAddHours: 0.1, truckAddHours: 0.1, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [], active: true, sortOrder: 32 },
  { slug: "alignment", title: "Wheel alignment (4-wheel)", category: "Tires", baseHours: 1.0, suvAddHours: 0.2, truckAddHours: 0.3, awdAddHours: 0.2, overlapGroup: "", overlapHours: null, parts: [], active: true, sortOrder: 33 },
  // Maintenance & electrical
  { slug: "oil-change", title: "Oil change (synthetic)", category: "Maintenance", baseHours: 0.5, suvAddHours: 0.1, truckAddHours: 0.1, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [part("Synthetic oil (qt)", 9.5, 5), part("Oil filter", 12.99)], active: true, sortOrder: 40 },
  { slug: "battery", title: "Battery replacement", category: "Electrical", baseHours: 0.5, suvAddHours: 0.1, truckAddHours: 0.1, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [part("Battery", 189)], active: true, sortOrder: 41 },
  { slug: "alternator", title: "Alternator replacement", category: "Electrical", baseHours: 1.8, suvAddHours: 0.3, truckAddHours: 0.4, awdAddHours: 0.2, overlapGroup: "belt-drive", overlapHours: 1.2, parts: [part("Alternator (reman)", 289)], active: true, sortOrder: 42 },
  { slug: "starter", title: "Starter replacement", category: "Electrical", baseHours: 1.6, suvAddHours: 0.3, truckAddHours: 0.3, awdAddHours: 0.3, overlapGroup: "", overlapHours: null, parts: [part("Starter (reman)", 249)], active: true, sortOrder: 43 },
  { slug: "ac-recharge", title: "A/C recharge & leak check", category: "Maintenance", baseHours: 0.8, suvAddHours: 0.1, truckAddHours: 0.1, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [part("Refrigerant & dye", 65)], active: true, sortOrder: 44 },
  { slug: "diagnostic", title: "Diagnostic (check engine / electrical)", category: "Maintenance", baseHours: 1.0, suvAddHours: 0, truckAddHours: 0, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [], active: true, sortOrder: 45 },
  { slug: "ny-inspection", title: "NY State inspection", category: "Maintenance", baseHours: 0.4, suvAddHours: 0, truckAddHours: 0, awdAddHours: 0, overlapGroup: "", overlapHours: null, parts: [part("Inspection sticker / fee", 10)], active: true, sortOrder: 46 },
]

export type MenuAdjustments = {
  vehicleClass: VehicleClass
  awd: boolean
  /** Rust / seized hardware: +15% labor */
  rust: boolean
  /** Overlap groups already added to this job (shared teardown already billed) */
  overlapGroupsPresent: ReadonlySet<string>
}

export const RUST_PERCENT = 0.15

const roundTenth = (h: number) => Math.max(0.1, Math.round(h * 10) / 10)

/** Menu standard hours for one menu job on this vehicle, with a plain-English breakdown. */
export function menuHours(
  menu: Pick<MenuJob, "baseHours" | "suvAddHours" | "truckAddHours" | "awdAddHours" | "overlapGroup" | "overlapHours">,
  adj: MenuAdjustments,
): { hours: number; breakdown: string } {
  const overlap =
    menu.overlapGroup !== "" && menu.overlapHours !== null && adj.overlapGroupsPresent.has(menu.overlapGroup)
  let hours = overlap ? (menu.overlapHours as number) : menu.baseHours
  const notes: string[] = [overlap ? `overlap time ${hours}h (shared teardown)` : `menu time ${hours}h`]
  if (!overlap) {
    if (adj.vehicleClass === "suv" && menu.suvAddHours) { hours += menu.suvAddHours; notes.push(`SUV +${menu.suvAddHours}h`) }
    if (adj.vehicleClass === "truck" && menu.truckAddHours) { hours += menu.truckAddHours; notes.push(`truck +${menu.truckAddHours}h`) }
    if (adj.awd && menu.awdAddHours) { hours += menu.awdAddHours; notes.push(`AWD +${menu.awdAddHours}h`) }
  }
  if (adj.rust) { hours *= 1 + RUST_PERCENT; notes.push(`rust/seized +${RUST_PERCENT * 100}%`) }
  return { hours: roundTenth(hours), breakdown: notes.join(" · ") }
}

/** Rough vehicle-class guess from make/model so the menu starts close; staff can change it. */
export function guessVehicleClass(make: string, model: string): VehicleClass {
  const text = `${make} ${model}`.toLowerCase()
  if (/(f-?150|f-?250|silverado|sierra|ram|tacoma|tundra|colorado|canyon|frontier|titan|ridgeline|gladiator|pickup)/.test(text)) return "truck"
  if (/(rav4|cr-?v|pilot|highlander|4runner|explorer|escape|equinox|traverse|tahoe|suburban|yukon|wrangler|grand cherokee|cherokee|rogue|murano|pathfinder|armada|tucson|santa fe|sorento|telluride|palisade|outback|forester|crosstrek|ascent|cx-?5|cx-?9|cx-?50|q5|q7|x3|x5|glc|gle|rx|nx|mdx|rdx|escalade|durango|atlas|tiguan|model y|model x)/.test(text)) return "suv"
  return "car"
}
