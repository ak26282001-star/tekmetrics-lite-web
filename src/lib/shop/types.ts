export type Customer = {
  name: string
  phone: string
  email: string
}

export type Vehicle = {
  id: string
  plate: string
  plateState: string
  vin: string
  year: string
  make: string
  model: string
  trim: string
  /** FWD / AWD / 4WD / RWD, "" if not recorded */
  drivetrain: string
  /** car / suv / truck for menu times, "" if not recorded */
  vehicleClass: string
  color: string
  mileage: number | null
  customer: Customer
  createdAt: string
}

export type LineItemType = "labor" | "part"

export type LineItem = {
  id: string
  type: LineItemType
  description: string
  /** Hours for labor, quantity for parts */
  quantity: number
  /** Hourly rate for labor, unit price for parts */
  unitPrice: number
}

export type JobStatus = "in_progress" | "completed"
export type ApprovalStatus = "pending" | "approved" | "declined"
export type InspectionStatus = "pass" | "attention" | "fail"
export type InspectionItem = { key: string; status: InspectionStatus; note: string }
export type JobPhoto = { id: string; jobId: string; dataUrl: string; caption: string; createdAt: string }
export type MenuPart = { description: string; quantity: number; unitPrice: number }
export type MenuJob = {
  id: string; slug: string; title: string; category: string; baseHours: number
  suvAddHours: number; truckAddHours: number; awdAddHours: number
  overlapGroup: string; overlapHours: number | null; parts: MenuPart[]
  active: boolean; sortOrder: number; createdAt: string
}

export type PartsStatus = "needed" | "ordered" | "received"

export type Job = {
  id: string
  vehicleId: string
  title: string
  notes: string
  technician: string
  mileage: number | null
  status: JobStatus
  items: LineItem[]
  createdAt: string
  completedAt: string | null
  invoiceId: string | null
  partsStatus: PartsStatus | null
  partsVendorId: string | null
  partsNote: string
  partsUpdatedAt: string | null
  approvalStatus: ApprovalStatus | null
  approvalName: string
  approvalAt: string | null
  inspection: InspectionItem[]
}

export type InvoiceStatus = "unpaid" | "paid"

/** Jobs are copied into the invoice so later edits never change an issued invoice. */
export type InvoiceJob = {
  jobId: string
  title: string
  notes: string
  technician: string
  items: LineItem[]
}

export type Invoice = {
  id: string
  number: number
  vehicleId: string
  customer: Customer
  vehicleLabel: string
  plate: string
  vin: string
  mileage: number | null
  jobs: InvoiceJob[]
  taxRate: number
  status: InvoiceStatus
  createdAt: string
  paidAt: string | null
}

export type Vendor = {
  id: string
  name: string
  website: string
  /** Search link with a {q} placeholder for the part name; empty if the vendor has none */
  searchUrl: string
  accountNumber: string
  phone: string
  contactName: string
  notes: string
  createdAt: string
}

export type ShopData = {
  vehicles: Vehicle[]
  jobs: Job[]
  invoices: Invoice[]
  vendors: Vendor[]
}

/** A vehicle with its pending-job counts, for the finder */
export type VehicleSummary = Vehicle & {
  inProgress: number
  toInvoice: number
  lastActivity: string
}

/** A job that hasn't been invoiced yet, with its vehicle */
export type PendingJob = Job & { vehicle: Vehicle }
