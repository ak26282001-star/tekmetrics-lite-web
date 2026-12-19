"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Gauge,
  Languages,
  ListOrdered,
  PackageSearch,
  ReceiptText,
  Wrench,
} from "lucide-react"

import { createInvoice, setJobStatus } from "@/app/app/actions"
import { Button } from "@/components/ui/button"
import { vehicleLabel } from "@/lib/shop/format"
import { computeTotals, formatDate, formatMoney } from "@/lib/shop/money"
import { SHOP } from "@/lib/shop/settings"
import type { Invoice, PendingJob, Vendor } from "@/lib/shop/types"
import { cn } from "@/lib/utils"
import { PartsBadge, PlateChip, StatusBadge } from "./common"
import { t, type Lang } from "@/lib/shop/i18n"
import { NewJobOrderButton } from "./new-job-order"
import { OrderPartsButton } from "./order-parts-dialog"
import { useServerAction } from "./use-server-action"

const DAY = 86_400_000
type Tab = "bays" | "queue" | "parts" | "invoices"

/** Stage a job is at, derived only from its real status / parts status. */
function stage(job: PendingJob): { label: string; step: number } {
  if (job.status === "completed") return { label: "Ready to invoice", step: 4 }
  if (job.partsStatus === "needed") return { label: "Needs parts", step: 1 }
  if (job.partsStatus === "ordered") return { label: "Waiting on parts", step: 2 }
  if (job.partsStatus === "received") return { label: "Parts in — working", step: 3 }
  return { label: "Working", step: 3 }
}

export function ShopDashboard({
  jobs,
  invoices,
  vendors,
  now,
}: {
  jobs: PendingJob[]
  invoices: Invoice[]
  vendors: Vendor[]
  now: string
}) {
  const router = useRouter()
  const { run, pending, error } = useServerAction()
  const [tab, setTab] = React.useState<Tab>("bays")
  const [lang, setLang] = React.useState<Lang>("en")
  const L = t[lang]
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const nowMs = new Date(now).getTime()
  const rows = jobs.map((job) => ({
    job,
    total: computeTotals(job.items, SHOP.partsTaxRate).total,
    days: Math.floor((nowMs - new Date(job.createdAt).getTime()) / DAY),
  }))
  const inProgress = rows.filter((r) => r.job.status === "in_progress")
  const ready = rows.filter((r) => r.job.status === "completed")
  const waitingParts = inProgress.filter(
    (r) => r.job.partsStatus === "needed" || r.job.partsStatus === "ordered",
  )
  const unpaid = invoices
    .filter((i) => i.status === "unpaid")
    .map((inv) => ({ inv, total: computeTotals(inv.jobs.flatMap((j) => j.items), inv.taxRate).total }))
  const readyTotal = ready.reduce((s, r) => s + r.total, 0)
  const unpaidTotal = unpaid.reduce((s, r) => s + r.total, 0)
  const vendorName = (id: string | null) => vendors.find((v) => v.id === id)?.name

  function act(jobId: string, action: () => ReturnType<typeof setJobStatus>) {
    setBusyId(jobId)
    run(action, () => setBusyId(null))
  }
  function invoice(job: PendingJob) {
    setBusyId(job.id)
    run(
      () => createInvoice(job.vehicleId, [job.id]),
      ({ id }) => router.push(`/app/invoices/${id}`),
    )
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }>; count: number }[] = [
    { id: "bays", label: L.bays, icon: Car, count: inProgress.length },
    { id: "queue", label: L.queue, icon: ListOrdered, count: rows.length },
    { id: "parts", label: L.partsTab, icon: PackageSearch, count: waitingParts.length },
    { id: "invoices", label: L.invoices, icon: ReceiptText, count: ready.length + unpaid.length },
  ]

  return (
    <div className="space-y-5">
      {/* Black control panel, lime metrics — one glance at the whole shop */}
      <section className="overflow-hidden rounded-3xl bg-neutral-950 text-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pt-6 sm:px-7">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-lime-400 uppercase">
              <Gauge className="size-4" /> {L.shopControl}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{SHOP.name}</h1>
            <p className="mt-1 text-sm text-white/60">
              {new Date(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} ·
              every bay, queue and bill on one screen
            </p>
          </div>
          <span className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLang(lang === "en" ? "es" : "en")}
              className="text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Languages /> {lang === "en" ? "Español" : "English"}
            </Button>
            <NewJobOrderButton size="lg" className="bg-lime-400 text-neutral-950 hover:bg-lime-300" />
          </span>
        </div>
        <dl className="mt-6 grid grid-cols-2 divide-white/10 border-t border-white/10 lg:grid-cols-4 lg:divide-x">
          <Metric label={L.openJobs} value={String(inProgress.length)} hint={`${rows.length} ${L.notInvoiced}`} />
          <Metric label={L.waitingParts} value={String(waitingParts.length)} hint={L.neededOrOnOrder} />
          <Metric label={L.readyToInvoice} value={formatMoney(readyTotal)} hint={`${ready.length} ${L.completed}`} />
          <Metric label={L.unpaidInvoices} value={formatMoney(unpaidTotal)} hint={`${unpaid.length} ${L.awaitingPayment}`} />
        </dl>
      </section>

      {/* Tabs, like a dock-control board */}
      <div className="flex gap-1 overflow-x-auto rounded-full border bg-card p-1" role="tablist" aria-label="Dashboard views">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
              tab === id ? "bg-neutral-950 text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4", tab === id && "text-lime-400")} />
            {label}
            <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === id ? "bg-lime-400 text-neutral-950" : "bg-muted")}>
              {count}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {tab === "bays" &&
        (inProgress.length === 0 ? (
          <Empty icon={Car} title="Bays are clear" hint="No jobs in progress. Start a new job order and the vehicle lands here." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {inProgress.map(({ job, total, days }, i) => {
              const s = stage(job)
              const busy = pending && busyId === job.id
              return (
                <article key={job.id} className="flex flex-col rounded-3xl border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                      Bay {String(i + 1).padStart(2, "0")}
                    </p>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="size-3" /> {days === 0 ? "Today" : `${days}d`}
                    </span>
                  </div>
                  <Link href={`/app/vehicles/${job.vehicleId}`} className="group mt-3">
                    <PlateChip plate={job.vehicle.plate} state={job.vehicle.plateState} />
                    <p className="mt-2 text-lg font-semibold tracking-tight group-hover:underline">
                      {vehicleLabel(job.vehicle) || "Vehicle"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {job.vehicle.customer.name}
                      {job.technician && ` · ${job.technician}`}
                    </p>
                  </Link>
                  <p className="mt-3 flex items-start gap-2 text-sm">
                    <Wrench className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span className="font-medium">{job.title}</span>
                  </p>
                  <div className="mt-4">
                    <div className="flex gap-1" aria-hidden>
                      {[1, 2, 3, 4].map((n) => (
                        <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= s.step ? "bg-lime-500" : "bg-muted")} />
                      ))}
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {s.label}
                      <PartsBadge status={job.partsStatus} vendorName={vendorName(job.partsVendorId)} />
                      <ApprovalBadge job={job} lang={lang} />
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-2 border-t pt-4">
                    <p className="text-lg font-semibold tabular-nums">{formatMoney(total)}</p>
                    <div className="flex gap-1">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/app/vehicles/${job.vehicleId}/estimate?jobs=${job.id}`}>Estimate</Link>
                      </Button>
                      <Button size="sm" disabled={pending} onClick={() => act(job.id, () => setJobStatus(job.id, "completed"))} className="bg-neutral-950 text-white hover:bg-neutral-800">
                        <CheckCircle2 /> {busy ? "Saving…" : "Complete"}
                      </Button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ))}

      {tab === "queue" &&
        (rows.length === 0 ? (
          <Empty icon={ListOrdered} title="Queue is empty" hint="Every job is invoiced. New job orders will line up here, oldest first." />
        ) : (
          <ol className="divide-y rounded-3xl border bg-card">
            {rows.map(({ job, total, days }, i) => {
              const busy = pending && busyId === job.id
              return (
                <li key={job.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                  <p className="font-mono text-sm text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {job.title}
                      <PartsBadge status={job.partsStatus} vendorName={vendorName(job.partsVendorId)} />
                      <ApprovalBadge job={job} lang={lang} />
                      <span className="text-xs font-normal text-muted-foreground">
                        {stage(job).label} · {days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"}`}
                      </span>
                    </p>
                    <Link href={`/app/vehicles/${job.vehicleId}`} className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground hover:text-foreground">
                      <PlateChip plate={job.vehicle.plate} state={job.vehicle.plateState} />
                      {vehicleLabel(job.vehicle)} · {job.vehicle.customer.name}
                    </Link>
                  </div>
                  <p className="font-semibold tabular-nums">{formatMoney(total)}</p>
                  <div className="flex gap-1">
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/app/vehicles/${job.vehicleId}/estimate?jobs=${job.id}`}>Estimate</Link>
                    </Button>
                    {job.status === "in_progress" ? (
                      <Button size="sm" variant="outline" disabled={pending} onClick={() => act(job.id, () => setJobStatus(job.id, "completed"))}>
                        <CheckCircle2 /> {busy ? "Saving…" : "Complete"}
                      </Button>
                    ) : (
                      <Button size="sm" disabled={pending} onClick={() => invoice(job)} className="bg-lime-400 text-neutral-950 hover:bg-lime-300">
                        <FileText /> {busy ? "Creating…" : "Invoice"}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        ))}

      {tab === "parts" &&
        (waitingParts.length === 0 ? (
          <Empty icon={PackageSearch} title="Nothing waiting on parts" hint="Jobs that need parts or have them on order will show here." />
        ) : (
          <ul className="divide-y rounded-3xl border bg-card">
            {waitingParts.map(({ job }) => (
              <li key={job.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {job.title}
                    <PartsBadge status={job.partsStatus} vendorName={vendorName(job.partsVendorId)} />
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {vehicleLabel(job.vehicle)} · {job.vehicle.plate}
                    {job.partsNote && ` · ${job.partsNote}`}
                  </p>
                </div>
                <OrderPartsButton
                  jobs={[job]}
                  jobId={job.id}
                  vehicle={job.vehicle}
                  vendors={vendors}
                  variant={job.partsStatus === "needed" ? "default" : "outline"}
                />
              </li>
            ))}
          </ul>
        ))}

      {tab === "invoices" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-3xl border bg-card p-5">
            <h2 className="flex items-center justify-between font-semibold">
              Ready to invoice
              <span className="text-sm font-normal text-muted-foreground">{formatMoney(readyTotal)}</span>
            </h2>
            {ready.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No completed jobs waiting for a bill.</p>
            ) : (
              <ul className="mt-3 divide-y">
                {ready.map(({ job, total }) => (
                  <li key={job.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{job.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {vehicleLabel(job.vehicle)} · {job.vehicle.customer.name}
                      </p>
                    </div>
                    <p className="font-semibold tabular-nums">{formatMoney(total)}</p>
                    <Button size="sm" disabled={pending} onClick={() => invoice(job)} className="bg-lime-400 text-neutral-950 hover:bg-lime-300">
                      <FileText /> Invoice
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-3xl bg-neutral-950 p-5 text-white">
            <h2 className="flex items-center justify-between font-semibold">
              Unpaid
              <span className="text-sm font-normal text-lime-400">{formatMoney(unpaidTotal)}</span>
            </h2>
            {unpaid.length === 0 ? (
              <p className="mt-4 text-sm text-white/60">All invoices are paid. Clean board.</p>
            ) : (
              <ul className="mt-3 divide-y divide-white/10">
                {unpaid.map(({ inv, total }) => (
                  <li key={inv.id}>
                    <Link href={`/app/invoices/${inv.id}`} className="flex items-center gap-3 py-3 hover:text-lime-300">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          #{inv.number} · {inv.customer.name}
                        </p>
                        <p className="text-sm text-white/60">
                          {inv.vehicleLabel} · {formatDate(inv.createdAt)}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums">{formatMoney(total)}</p>
                      <ChevronRight className="size-4 text-white/40" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="ghost" size="sm" className="mt-3 text-white/70 hover:bg-white/10 hover:text-white">
              <Link href="/app/invoices">All invoices <ChevronRight /></Link>
            </Button>
          </section>
        </div>
      )}
    </div>
  )
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="px-5 py-5 sm:px-7">
      <dt className="text-xs font-medium tracking-wide text-white/50 uppercase">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
      <dd className="mt-1 text-xs text-lime-400">{hint}</dd>
    </div>
  )
}

function Empty({
  icon: Icon,
  title,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  hint: string
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border bg-card py-16 text-center">
      <Icon className="size-7 text-lime-600" />
      <p className="font-semibold">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>
      <NewJobOrderButton className="mt-2" />
    </div>
  )
}

function ApprovalBadge({ job, lang }: { job: PendingJob; lang: Lang }) {
  const L = t[lang]
  if (job.approvalStatus === "approved") return <StatusBadge tone="success">{L.approved}</StatusBadge>
  if (job.approvalStatus === "declined") return <StatusBadge tone="warning">{L.declined}</StatusBadge>
  if (job.approvalStatus === "pending") return <StatusBadge tone="info">{L.pending}</StatusBadge>
  return null
}
