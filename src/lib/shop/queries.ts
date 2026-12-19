import "server-only"

import { connection } from "next/server"
import { asc, desc, eq, inArray, isNull } from "drizzle-orm"

import { getDb, schema } from "@/db"
import type { Invoice, Job, JobPhoto, MenuJob, PendingJob, Vehicle, VehicleSummary, Vendor } from "./types"
import { withKnownSearchUrl } from "./vendor-links"
import { MENU_SEED } from "./menu-jobs"

type VehicleRow = typeof schema.vehicles.$inferSelect

export function toVehicle({ customerName, customerPhone, customerEmail, ...v }: VehicleRow): Vehicle {
  return { ...v, customer: { name: customerName, phone: customerPhone, email: customerEmail } }
}

/** All reads go through here: always render with fresh data, never at build time. */
async function db() {
  await connection()
  return getDb()
}

/** Vehicles for the finder, with pending-job counts. */
export async function listVehicles(): Promise<VehicleSummary[]> {
  const d = await db()
  const [vehicleRows, jobRows] = await Promise.all([
    d.select().from(schema.vehicles),
    d
      .select({
        vehicleId: schema.jobs.vehicleId,
        status: schema.jobs.status,
        invoiceId: schema.jobs.invoiceId,
        createdAt: schema.jobs.createdAt,
      })
      .from(schema.jobs),
  ])
  return vehicleRows.map((row) => {
    const jobs = jobRows.filter((j) => j.vehicleId === row.id)
    return {
      ...toVehicle(row),
      inProgress: jobs.filter((j) => j.status === "in_progress").length,
      toInvoice: jobs.filter((j) => j.status === "completed" && !j.invoiceId).length,
      lastActivity: jobs.reduce((latest, j) => (j.createdAt > latest ? j.createdAt : latest), row.createdAt),
    }
  })
}

export async function getVehicleDetail(id: string) {
  const d = await db()
  // One round trip instead of three: fetch everything at once, then check the vehicle exists
  const [[vehicleRow], jobs, invoices]: [VehicleRow[], Job[], Invoice[]] = await Promise.all([
    d.select().from(schema.vehicles).where(eq(schema.vehicles.id, id)),
    d.select().from(schema.jobs).where(eq(schema.jobs.vehicleId, id)).orderBy(desc(schema.jobs.createdAt)),
    d.select().from(schema.invoices).where(eq(schema.invoices.vehicleId, id)),
  ])
  if (!vehicleRow) return null

  return { vehicle: toVehicle(vehicleRow), jobs, invoices }
}

export async function listInvoices(): Promise<Invoice[]> {
  const d = await db()
  return d.select().from(schema.invoices).orderBy(desc(schema.invoices.number))
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const d = await db()
  const [row] = await d.select().from(schema.invoices).where(eq(schema.invoices.id, id))
  return row ?? null
}

/** Every job not yet invoiced, across all vehicles, oldest first. */
export async function listPendingJobs(): Promise<PendingJob[]> {
  const d = await db()
  const rows = await d
    .select()
    .from(schema.jobs)
    .innerJoin(schema.vehicles, eq(schema.jobs.vehicleId, schema.vehicles.id))
    .where(isNull(schema.jobs.invoiceId))
    .orderBy(schema.jobs.createdAt)
  return rows.map((r) => ({ ...r.jobs, vehicle: toVehicle(r.vehicles) }))
}

export async function getUnpaidInvoiceTotals() {
  const d = await db()
  return d
    .select({ jobs: schema.invoices.jobs, taxRate: schema.invoices.taxRate })
    .from(schema.invoices)
    .where(eq(schema.invoices.status, "unpaid"))
}

export async function listVendors(): Promise<Vendor[]> {
  const d = await db()
  const rows = await d.select().from(schema.vendors).orderBy(asc(schema.vendors.name))
  // One-time backfill: common vendors seeded before search links existed get theirs filled in.
  // Only empty links are touched, so a shop's own link is never overwritten; once saved this
  // is a no-op. A failed write still returns the filled-in rows for this request.
  const filled = rows.map(withKnownSearchUrl)
  const changed = filled.filter((v, i) => v.searchUrl !== rows[i].searchUrl)
  if (changed.length) {
    try {
      await Promise.all(
        changed.map((v) =>
          d.update(schema.vendors).set({ searchUrl: v.searchUrl }).where(eq(schema.vendors.id, v.id)),
        ),
      )
    } catch {
      // Read path must not fail over a cosmetic backfill; it retries on the next load.
    }
  }
  return filled
}

/** Menu (canned) jobs; seeds the shop's standard menu the first time the table is empty. */
export async function listMenuJobs(): Promise<MenuJob[]> {
  const d = await db()
  let rows = await d.select().from(schema.menuJobs).orderBy(asc(schema.menuJobs.sortOrder), asc(schema.menuJobs.title))
  if (rows.length === 0) {
    const createdAt = new Date().toISOString()
    await d
      .insert(schema.menuJobs)
      .values(MENU_SEED.map((m) => ({ ...m, id: crypto.randomUUID(), createdAt })))
      .onConflictDoNothing()
    rows = await d.select().from(schema.menuJobs).orderBy(asc(schema.menuJobs.sortOrder), asc(schema.menuJobs.title))
  }
  return rows
}

export async function listJobPhotos(jobIds: string[]): Promise<JobPhoto[]> {
  if (jobIds.length === 0) return []
  const d = await db()
  return d
    .select()
    .from(schema.jobPhotos)
    .where(inArray(schema.jobPhotos.jobId, jobIds))
    .orderBy(asc(schema.jobPhotos.createdAt))
}

/** Everything the public approval page may show for one token — nothing beyond that estimate. */
export async function getApprovalByTokenHash(tokenHash: string) {
  const d = await db()
  const [link] = await d
    .select()
    .from(schema.estimateLinks)
    .where(eq(schema.estimateLinks.tokenHash, tokenHash))
    .limit(1)
  if (!link || link.revokedAt || link.expiresAt < new Date().toISOString()) return null
  const [[vehicleRow], jobs] = await Promise.all([
    d.select().from(schema.vehicles).where(eq(schema.vehicles.id, link.vehicleId)).limit(1),
    d.select().from(schema.jobs).where(inArray(schema.jobs.id, link.jobIds)),
  ])
  if (!vehicleRow) return null
  const ordered = link.jobIds
    .map((id) => jobs.find((j) => j.id === id))
    .filter((j): j is Job => Boolean(j) && !j!.invoiceId)
  const photos = await listJobPhotos(ordered.map((j) => j.id))
  return { link, vehicle: toVehicle(vehicleRow), jobs: ordered, photos }
}
