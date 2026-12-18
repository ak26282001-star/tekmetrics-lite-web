"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { and, asc, desc, eq, inArray, isNull, lt, max, ne, or, sql } from "drizzle-orm"
import { z } from "zod"

import { getDb, schema } from "@/db"
import { isValidSessionToken, SESSION_COOKIE } from "@/lib/shop/auth"
import { SHOP } from "@/lib/shop/settings"
import { vehicleLabel } from "@/lib/shop/format"
import type { Invoice, Vehicle, Vendor } from "@/lib/shop/types"
import {
  COMMON_VENDORS,
  PLACEHOLDERS,
  hasPlaceholder,
  isHttpUrl,
  normalizeUrl,
  toSearchTemplate,
} from "@/lib/shop/vendor-links"
import { isVinFormatValid, normalizePlate, normalizeVin } from "@/lib/shop/vin"

// Server Actions are public POST endpoints: validate every input here, not just in the UI,
// and require the shop login (see src/lib/shop/auth.ts). Proxy also gates /app pages,
// but each action checks again so a direct POST can't skip the login.

async function isShopAuthenticated() {
  const cookieStore = await cookies()
  return isValidSessionToken(cookieStore.get(SESSION_COOKIE)?.value)
}

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string }

const fail = (error: string) => ({ ok: false, error }) as const
const ok = <T>(data: T) => ({ ok: true, data }) as const

function done() {
  revalidatePath("/app", "layout")
}

function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Invalid input"
}

const now = () => new Date().toISOString()

// ---------------------------------------------------------------- vehicles

const vehicleInput = z.object({
  plate: z.string().max(12).transform(normalizePlate),
  plateState: z
    .string()
    .max(3)
    .transform((s) => s.trim().toUpperCase()),
  vin: z
    .string()
    .max(20)
    .transform(normalizeVin)
    .refine((v) => v === "" || isVinFormatValid(v), "VINs are 17 characters and never contain I, O or Q"),
  year: z.string().trim().max(4),
  make: z.string().trim().min(1, "Make is required").max(40),
  model: z.string().trim().min(1, "Model is required").max(60),
  trim: z.string().trim().max(40),
  color: z.string().trim().max(30),
  mileage: z.number().int().min(0).max(5_000_000).nullable(),
  customer: z.object({
    name: z.string().trim().min(1, "Customer name is required").max(100),
    phone: z.string().trim().max(30),
    email: z.string().trim().max(120),
  }),
})

export type VehicleInput = z.input<typeof vehicleInput>

async function findDuplicate(input: z.output<typeof vehicleInput>, excludeId?: string) {
  const d = await getDb()
  const matches = []
  if (input.vin) matches.push(eq(schema.vehicles.vin, input.vin))
  if (input.plate)
    matches.push(
      and(eq(schema.vehicles.plate, input.plate), eq(schema.vehicles.plateState, input.plateState)),
    )
  if (matches.length === 0) return null
  const [dup] = await d
    .select({ vin: schema.vehicles.vin, plate: schema.vehicles.plate })
    .from(schema.vehicles)
    .where(and(or(...matches), excludeId ? ne(schema.vehicles.id, excludeId) : undefined))
    .limit(1)
  if (!dup) return null
  return input.vin && dup.vin === input.vin
    ? "A vehicle with this VIN already exists"
    : "A vehicle with this plate already exists"
}

function vehicleColumns(v: z.output<typeof vehicleInput>) {
  const { customer, ...rest } = v
  return {
    ...rest,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerEmail: customer.email,
  }
}

export async function addVehicle(raw: VehicleInput): Promise<ActionResult<{
  id: string }>> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const parsed = vehicleInput.safeParse(raw)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const v = parsed.data
  if (!v.plate && !v.vin) return fail("Enter a license plate or a VIN")
  const dup = await findDuplicate(v)
  if (dup) return fail(dup)

  const id = crypto.randomUUID()
  const d = await getDb()
  await d.insert(schema.vehicles).values({ id, ...vehicleColumns(v), createdAt: now() })
  done()
  return ok({ id })
}

export async function updateVehicle(id: string, raw: VehicleInput): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const parsed = vehicleInput.safeParse(raw)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const v = parsed.data
  if (!v.plate && !v.vin) return fail("Enter a license plate or a VIN")
  const dup = await findDuplicate(v, id)
  if (dup) return fail(dup)

  const d = await getDb()
  await d.update(schema.vehicles).set(vehicleColumns(v)).where(eq(schema.vehicles.id, id))
  done()
  return ok(null)
}

export type VehicleOption = {
  id: string
  label: string
  plate: string
  plateState: string
  vin: string
  customerName: string
  mileage: number | null
}

export type OrderContext = {
  vehicle: Pick<Vehicle, "year" | "make" | "model" | "trim" | "vin" | "plate" | "plateState">
  vendors: Vendor[]
}

/** What the order-parts dialog needs for a vehicle, for screens that only know the vehicle id. */
export async function getOrderContext(vehicleId: string): Promise<OrderContext | null> {
  if (!(await isShopAuthenticated())) return null
  const d = await getDb()
  const [v] = await d.select().from(schema.vehicles).where(eq(schema.vehicles.id, String(vehicleId))).limit(1)
  if (!v) return null
  const vendors = await d.select().from(schema.vendors).orderBy(asc(schema.vendors.name))
  return {
    vehicle: {
      year: v.year,
      make: v.make,
      model: v.model,
      trim: v.trim,
      vin: v.vin,
      plate: v.plate,
      plateState: v.plateState,
    },
    vendors,
  }
}

/** Search vehicles by plate, VIN or customer name (most recent first when the query is empty). */
export async function findVehicles(query: string): Promise<VehicleOption[]> {
  if (!(await isShopAuthenticated())) return []
  const q = String(query ?? "")
    .trim()
    .slice(0, 40)
  const compact = normalizePlate(q) // plates and VINs are stored uppercase without spaces
  const d = await getDb()
  const v = schema.vehicles
  const rows = await d
    .select()
    .from(v)
    .where(
      q
        ? or(
            compact ? sql`strpos(${v.plate}, ${compact}) > 0` : undefined,
            compact ? sql`strpos(${v.vin}, ${compact}) > 0` : undefined,
            sql`strpos(lower(${v.customerName}), ${q.toLowerCase()}) > 0`,
          )
        : undefined,
    )
    .orderBy(desc(v.createdAt))
    .limit(8)
  return rows.map((r) => ({
    id: r.id,
    label: vehicleLabel(r),
    plate: r.plate,
    plateState: r.plateState,
    vin: r.vin,
    customerName: r.customerName,
    mileage: r.mileage,
  }))
}

// -------------------------------------------------------------------- jobs

const jobInput = z.object({
  id: z.string().optional(),
  vehicleId: z.string().min(1),
  title: z.string().trim().min(1, "Give the job a title").max(120),
  notes: z.string().trim().max(2000),
  technician: z.string().trim().max(60),
  mileage: z.number().int().min(0).max(5_000_000).nullable(),
  status: z.enum(["in_progress", "completed"]),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        type: z.enum(["labor", "part"]),
        description: z.string().trim().min(1, "Every line item needs a description").max(200),
        quantity: z.number().positive("Quantities must be above zero").max(10_000),
        unitPrice: z.number().min(0, "Prices can't be negative").max(1_000_000),
      }),
    )
    .max(100),
})

export type JobInput = z.input<typeof jobInput>

export async function saveJob(raw: JobInput): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const parsed = jobInput.safeParse(raw)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const { id, ...job } = parsed.data
  const d = await getDb()

  const [vehicle] = await d
    .select({ id: schema.vehicles.id })
    .from(schema.vehicles)
    .where(eq(schema.vehicles.id, job.vehicleId))
  if (!vehicle) return fail("Vehicle not found")

  if (id) {
    const [existing] = await d.select().from(schema.jobs).where(eq(schema.jobs.id, id))
    if (!existing || existing.vehicleId !== job.vehicleId) return fail("Job not found")
    if (existing.invoiceId) return fail("This job is already invoiced and can't be changed")
    await d
      .update(schema.jobs)
      .set({
        ...job,
        completedAt: job.status === "completed" ? (existing.completedAt ?? now()) : null,
      })
      .where(and(eq(schema.jobs.id, id), isNull(schema.jobs.invoiceId)))
  } else {
    await d.insert(schema.jobs).values({
      ...job,
      id: crypto.randomUUID(),
      createdAt: now(),
      completedAt: job.status === "completed" ? now() : null,
      invoiceId: null,
    })
  }

  // Keep the vehicle's odometer at the highest reading we've seen
  if (job.mileage !== null) {
    await d
      .update(schema.vehicles)
      .set({ mileage: job.mileage })
      .where(
        and(
          eq(schema.vehicles.id, job.vehicleId),
          or(isNull(schema.vehicles.mileage), lt(schema.vehicles.mileage, job.mileage)),
        ),
      )
  }

  done()
  return ok(null)
}

export async function setJobStatus(
  jobId: string,
  status: "in_progress" | "completed",
): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  if (status !== "in_progress" && status !== "completed") return fail("Invalid status")
  const d = await getDb()
  const result = await d
    .update(schema.jobs)
    .set({ status, completedAt: status === "completed" ? now() : null })
    .where(and(eq(schema.jobs.id, jobId), isNull(schema.jobs.invoiceId)))
    .returning({ id: schema.jobs.id })
  if (result.length === 0) return fail("Job not found or already invoiced")
  done()
  return ok(null)
}

export async function deleteJob(jobId: string): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const d = await getDb()
  const result = await d
    .delete(schema.jobs)
    .where(and(eq(schema.jobs.id, jobId), isNull(schema.jobs.invoiceId)))
    .returning({ id: schema.jobs.id })
  if (result.length === 0) return fail("Job not found or already invoiced")
  done()
  return ok(null)
}

// ---------------------------------------------------------------- invoices

const FIRST_INVOICE_NUMBER = 1001

/** Creates an invoice from completed, uninvoiced jobs on one vehicle. */
export async function createInvoice(
  vehicleId: string,
  jobIds: string[],
): Promise<ActionResult<{
  id: string }>> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  if (!Array.isArray(jobIds) || jobIds.length === 0 || jobIds.length > 100)
    return fail("Select jobs to invoice")
  const d = await getDb()

  for (let attempt = 1; ; attempt++) {
    try {
      const id = await d.transaction(async (tx) => {
        const [vehicleRow] = await tx.select().from(schema.vehicles).where(eq(schema.vehicles.id, vehicleId))
        if (!vehicleRow) throw new InvoiceError("Vehicle not found")

        const jobs = await tx
          .select()
          .from(schema.jobs)
          .where(
            and(
              eq(schema.jobs.vehicleId, vehicleId),
              inArray(schema.jobs.id, jobIds),
              eq(schema.jobs.status, "completed"),
              isNull(schema.jobs.invoiceId),
            ),
          )
        if (jobs.length !== new Set(jobIds).size)
          throw new InvoiceError("Some jobs are no longer ready to invoice — refresh and try again")

        const [{ last }] = await tx.select({ last: max(schema.invoices.number) }).from(schema.invoices)
        const mileages = jobs.map((j) => j.mileage).filter((m): m is number => m !== null)
        const invoice: Invoice = {
          id: crypto.randomUUID(),
          number: (last ?? FIRST_INVOICE_NUMBER - 1) + 1,
          vehicleId,
          customer: {
            name: vehicleRow.customerName,
            phone: vehicleRow.customerPhone,
            email: vehicleRow.customerEmail,
          },
          vehicleLabel: vehicleLabel(vehicleRow),
          plate: [vehicleRow.plateState, vehicleRow.plate].filter(Boolean).join(" "),
          vin: vehicleRow.vin,
          mileage: mileages.length ? Math.max(...mileages) : vehicleRow.mileage,
          jobs: jobs.map((j) => ({
            jobId: j.id,
            title: j.title,
            notes: j.notes,
            technician: j.technician,
            items: j.items,
          })),
          taxRate: SHOP.partsTaxRate,
          status: "unpaid",
          createdAt: now(),
          paidAt: null,
        }
        await tx.insert(schema.invoices).values(invoice)
        // Re-check "not yet invoiced" while claiming the jobs, so two people invoicing the same job
        // at once can't both succeed (the second update sees the first one's claim and matches nothing)
        const claimed = await tx
          .update(schema.jobs)
          .set({ invoiceId: invoice.id })
          .where(
            and(
              inArray(
                schema.jobs.id,
                jobs.map((j) => j.id),
              ),
              isNull(schema.jobs.invoiceId),
            ),
          )
          .returning({ id: schema.jobs.id })
        if (claimed.length !== jobs.length)
          throw new InvoiceError("These jobs were just invoiced by someone else — refresh to see it")
        return invoice.id
      })
      done()
      return ok({ id })
    } catch (err) {
      if (err instanceof InvoiceError) return fail(err.message)
      // Two invoices created at the same moment can pick the same number; try again with the next one
      if (isUniqueViolation(err) && attempt < 3) continue
      throw err
    }
  }
}

class InvoiceError extends Error {}

/** Postgres unique_violation (23505), unwrapping Drizzle's query error if present */
function isUniqueViolation(err: unknown): boolean {
  for (let e = err; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    if ((e as { code?: unknown }).code === "23505") return true
  }
  return false
}

export async function setInvoiceStatus(invoiceId: string, status: "unpaid" | "paid"): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  if (status !== "unpaid" && status !== "paid") return fail("Invalid status")
  const d = await getDb()
  const result = await d
    .update(schema.invoices)
    .set({ status, paidAt: status === "paid" ? now() : null })
    .where(eq(schema.invoices.id, invoiceId))
    .returning({ id: schema.invoices.id })
  if (result.length === 0) return fail("Invoice not found")
  done()
  return ok(null)
}

// ----------------------------------------------------------------- vendors

const vendorInput = z.object({
  name: z.string().trim().min(1, "Vendor name is required").max(80),
  website: z
    .string()
    .max(500)
    .transform(normalizeUrl)
    .refine((v) => v !== "", "Website is required")
    .refine(isHttpUrl, "Enter a valid website, e.g. napaonline.com"),
  searchUrl: z
    .string()
    .max(500)
    .transform(toSearchTemplate)
    .refine((v) => v === "" || isHttpUrl(v), "Search link must be a web address")
    .refine(
      (v) => v === "" || hasPlaceholder(v),
      `Search link must contain the word you searched for, or a placeholder like ${PLACEHOLDERS.join(", ")}`,
    ),
  accountNumber: z.string().trim().max(60),
  phone: z.string().trim().max(30),
  contactName: z.string().trim().max(80),
  notes: z.string().trim().max(1000),
})

export type VendorInput = z.input<typeof vendorInput>

export async function saveVendor(id: string | null, raw: VendorInput): Promise<ActionResult<{
  id: string }>> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const parsed = vendorInput.safeParse(raw)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const d = await getDb()

  if (id) {
    const result = await d
      .update(schema.vendors)
      .set(parsed.data)
      .where(eq(schema.vendors.id, id))
      .returning({ id: schema.vendors.id })
    if (result.length === 0) return fail("Vendor not found")
    done()
    return ok({ id })
  }

  const newId = crypto.randomUUID()
  await d.insert(schema.vendors).values({ id: newId, ...parsed.data, createdAt: now() })
  done()
  return ok({ id: newId })
}

export async function deleteVendor(id: string): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const d = await getDb()
  const result = await d
    .delete(schema.vendors)
    .where(eq(schema.vendors.id, id))
    .returning({ id: schema.vendors.id })
  if (result.length === 0) return fail("Vendor not found")
  await d.update(schema.jobs).set({ partsVendorId: null }).where(eq(schema.jobs.partsVendorId, id))
  done()
  return ok(null)
}

/** Adds any of the common dealers the shop doesn't have yet (matched by website). */
export async function addCommonVendors(): Promise<ActionResult<{
  added: number }>> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const d = await getDb()
  const existing = new Set(
    (await d.select({ website: schema.vendors.website }).from(schema.vendors)).map((v) => v.website),
  )
  const toAdd = COMMON_VENDORS.filter((v) => !existing.has(v.website))
  if (toAdd.length) {
    await d
      .insert(schema.vendors)
      .values(toAdd.map((v) => ({ id: crypto.randomUUID(), ...v, createdAt: now() })))
  }
  done()
  return ok({ added: toAdd.length })
}

// ------------------------------------------------------------ parts status

const partsStatusInput = z.object({
  status: z.enum(["needed", "ordered", "received"]).nullable(),
  vendorId: z.string().max(100).nullable(),
  note: z.string().trim().max(300),
})

export type PartsStatusInput = z.input<typeof partsStatusInput>

/** Updates a job's parts status (needs parts → ordered → received). */
export async function setPartsStatus(jobId: string, raw: PartsStatusInput): Promise<ActionResult> {
  if (!(await isShopAuthenticated())) return fail("Please log in to the shop first")
  const parsed = partsStatusInput.safeParse(raw)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const { status, vendorId, note } = parsed.data
  const d = await getDb()

  if (vendorId) {
    const [vendor] = await d
      .select({ id: schema.vendors.id })
      .from(schema.vendors)
      .where(eq(schema.vendors.id, vendorId))
    if (!vendor) return fail("Vendor not found")
  }

  const result = await d
    .update(schema.jobs)
    .set({
      partsStatus: status,
      partsVendorId: status ? vendorId : null,
      partsNote: status ? note : "",
      partsUpdatedAt: status ? now() : null,
    })
    .where(and(eq(schema.jobs.id, jobId), isNull(schema.jobs.invoiceId)))
    .returning({ id: schema.jobs.id })
  if (result.length === 0) return fail("Job not found or already invoiced")
  done()
  return ok(null)
}
