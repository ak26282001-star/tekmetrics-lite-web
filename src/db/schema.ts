import { boolean, doublePrecision, index, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core"

import type { Customer, InspectionItem, InvoiceJob, LineItem, MenuPart } from "@/lib/shop/types"

// Timestamps are stored as ISO-8601 text so they round-trip unchanged between server and browser.
//
// Every table enables row level security with no policies: Supabase exposes the `public` schema
// through its Data API, and this keeps customer data unreadable with the anon/public key. The app's
// server connection (the `postgres` role) bypasses RLS.

export const vehicles = pgTable(
  "vehicles",
  {
    id: text("id").primaryKey(),
    plate: text("plate").notNull().default(""),
    plateState: text("plate_state").notNull().default(""),
    vin: text("vin").notNull().default(""),
    year: text("year").notNull().default(""),
    make: text("make").notNull(),
    model: text("model").notNull(),
    trim: text("trim").notNull().default(""),
    drivetrain: text("drivetrain").notNull().default(""),
    vehicleClass: text("vehicle_class").notNull().default(""),
    color: text("color").notNull().default(""),
    mileage: integer("mileage"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull().default(""),
    customerEmail: text("customer_email").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("vehicles_plate_idx").on(t.plate), index("vehicles_vin_idx").on(t.vin)],
).enableRLS()

export const jobs = pgTable(
  "jobs",
  {
    id: text("id").primaryKey(),
    vehicleId: text("vehicle_id")
      .notNull()
      .references(() => vehicles.id),
    title: text("title").notNull(),
    notes: text("notes").notNull().default(""),
    technician: text("technician").notNull().default(""),
    mileage: integer("mileage"),
    status: text("status", { enum: ["in_progress", "completed"] }).notNull(),
    items: jsonb("items").$type<LineItem[]>().notNull(),
    createdAt: text("created_at").notNull(),
    completedAt: text("completed_at"),
    invoiceId: text("invoice_id"),
    /** Parts workflow: null = no parts needed / not tracked */
    partsStatus: text("parts_status", { enum: ["needed", "ordered", "received"] }),
    partsVendorId: text("parts_vendor_id"),
    /** Free text such as the vendor's order number or ETA */
    partsNote: text("parts_note").notNull().default(""),
    partsUpdatedAt: text("parts_updated_at"),
    /** Customer decision from the public approval link; null = never sent/decided */
    approvalStatus: text("approval_status", { enum: ["pending", "approved", "declined"] }),
    approvalName: text("approval_name").notNull().default(""),
    approvalAt: text("approval_at"),
    /** DVI-lite checklist: [{key, status: pass|attention|fail, note}] */
    inspection: jsonb("inspection").$type<InspectionItem[]>().notNull().default([]),
  },
  (t) => [
    index("jobs_vehicle_idx").on(t.vehicleId),
    index("jobs_invoice_idx").on(t.invoiceId),
    index("jobs_parts_status_idx").on(t.partsStatus),
  ],
).enableRLS()

/** Invoices snapshot the customer, vehicle and jobs so later edits never change them. */
export const invoices = pgTable(
  "invoices",
  {
    id: text("id").primaryKey(),
    number: integer("number").notNull().unique(),
    vehicleId: text("vehicle_id")
      .notNull()
      .references(() => vehicles.id),
    customer: jsonb("customer").$type<Customer>().notNull(),
    vehicleLabel: text("vehicle_label").notNull(),
    plate: text("plate").notNull().default(""),
    vin: text("vin").notNull().default(""),
    mileage: integer("mileage"),
    jobs: jsonb("jobs").$type<InvoiceJob[]>().notNull(),
    taxRate: doublePrecision("tax_rate").notNull(),
    status: text("status", { enum: ["unpaid", "paid"] }).notNull(),
    createdAt: text("created_at").notNull(),
    paidAt: text("paid_at"),
  },
  (t) => [index("invoices_vehicle_idx").on(t.vehicleId)],
).enableRLS()

/** Parts dealers the shop orders from */
export const vendors = pgTable("vendors", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  website: text("website").notNull(),
  /** Optional search link with placeholders such as {q} (see vendor-links.ts) */
  searchUrl: text("search_url").notNull().default(""),
  accountNumber: text("account_number").notNull().default(""),
  phone: text("phone").notNull().default(""),
  contactName: text("contact_name").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
}).enableRLS()

/** Public, tokenized estimate-approval links sent to customers (WhatsApp/text).
 *  Only the SHA-256 hash of the token is stored; the raw token is shown once. */
export const estimateLinks = pgTable(
  "estimate_links",
  {
    id: text("id").primaryKey(),
    tokenHash: text("token_hash").notNull().unique(),
    vehicleId: text("vehicle_id")
      .notNull()
      .references(() => vehicles.id),
    jobIds: jsonb("job_ids").$type<string[]>().notNull(),
    createdAt: text("created_at").notNull(),
    expiresAt: text("expires_at").notNull(),
    revokedAt: text("revoked_at"),
  },
  (t) => [index("estimate_links_vehicle_idx").on(t.vehicleId)],
).enableRLS()

/** Job photos for DVI-lite. Stored as compressed JPEG data URLs in Postgres
 *  (client resizes to max 1200px; server caps size) so no storage bucket setup is needed. */
export const jobPhotos = pgTable(
  "job_photos",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id")
      .notNull()
      .references(() => jobs.id),
    dataUrl: text("data_url").notNull(),
    caption: text("caption").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("job_photos_job_idx").on(t.jobId)],
).enableRLS()

/** Shop-editable menu (canned) jobs with the shop's own standard times. */
export const menuJobs = pgTable("menu_jobs", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  category: text("category").notNull().default("General"),
  baseHours: doublePrecision("base_hours").notNull(),
  suvAddHours: doublePrecision("suv_add_hours").notNull().default(0),
  truckAddHours: doublePrecision("truck_add_hours").notNull().default(0),
  awdAddHours: doublePrecision("awd_add_hours").notNull().default(0),
  /** Jobs sharing a group overlap (shared teardown): later ones bill overlapHours instead */
  overlapGroup: text("overlap_group").notNull().default(""),
  overlapHours: doublePrecision("overlap_hours"),
  parts: jsonb("parts").$type<MenuPart[]>().notNull().default([]),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
}).enableRLS()
