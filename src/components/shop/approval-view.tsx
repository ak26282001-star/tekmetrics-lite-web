"use client"

import * as React from "react"
import { CheckCircle2, Languages, Wrench, XCircle } from "lucide-react"

import { decideEstimate } from "@/app/estimate/[token]/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { vehicleLabel } from "@/lib/shop/format"
import { INSPECTION_ITEMS, t, type Lang } from "@/lib/shop/i18n"
import { computeTotals, formatDate, formatMoney, lineTotalCents } from "@/lib/shop/money"
import { SHOP } from "@/lib/shop/settings"
import type { Job, JobPhoto, Vehicle } from "@/lib/shop/types"
import { cn } from "@/lib/utils"

/** Public customer page: estimate + inspection + photos + approve/decline. No login. */
export function ApprovalView({
  token,
  vehicle,
  jobs,
  photos,
}: {
  token: string
  vehicle: Vehicle
  jobs: Job[]
  photos: JobPhoto[]
}) {
  const [lang, setLang] = React.useState<Lang>("en")
  const [name, setName] = React.useState("")
  const [pending, startTransition] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  const [decided, setDecided] = React.useState<Record<string, "approved" | "declined">>({})
  const L = t[lang]
  const totals = computeTotals(jobs.flatMap((j) => j.items), SHOP.partsTaxRate)
  const photosByJob = new Map<string, JobPhoto[]>()
  for (const p of photos) photosByJob.set(p.jobId, [...(photosByJob.get(p.jobId) ?? []), p])

  function decide(jobIds: string[], decision: "approved" | "declined") {
    if (!name.trim()) return setError(L.namePlaceholder)
    setError(null)
    startTransition(async () => {
      const result = await decideEstimate({ token, jobIds, decision, name: name.trim() })
      if (result.ok) {
        setDecided((prev) => ({ ...prev, ...Object.fromEntries(jobIds.map((id) => [id, decision])) }))
      } else setError(result.error)
    })
  }

  const statusOf = (job: Job) => decided[job.id] ?? job.approvalStatus
  const allDecided = jobs.length > 0 && jobs.every((j) => statusOf(j) === "approved" || statusOf(j) === "declined")

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-lime-400 text-neutral-950">
            <Wrench className="size-4" strokeWidth={2.5} />
          </span>
          {SHOP.name}
        </p>
        <Button variant="outline" size="sm" onClick={() => setLang(lang === "en" ? "es" : "en")}>
          <Languages /> {lang === "en" ? "Español" : "English"}
        </Button>
      </div>

      <article className="rounded-3xl border bg-card p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{L.estimate}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {SHOP.address} · {SHOP.phone}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">{formatDate(new Date().toISOString())}</p>
        </div>

        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{L.customer}</p>
            <p className="mt-1 font-medium">{vehicle.customer.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{L.vehicle}</p>
            <p className="mt-1 font-medium">{vehicleLabel(vehicle)}</p>
            {vehicle.plate && <p className="text-muted-foreground">{L.plate}: {vehicle.plate}</p>}
          </div>
        </div>

        <p className="mt-5 rounded-xl bg-muted/50 px-4 py-3 text-sm">{L.approvalIntro}</p>

        <div className="mt-5 space-y-2">
          <Label htmlFor="approval-name">{L.yourName}</Label>
          <Input
            id="approval-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={L.namePlaceholder}
            autoComplete="name"
          />
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        {allDecided && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-lime-400/15 px-4 py-3 text-sm font-medium">
            <CheckCircle2 className="size-4 text-lime-600" /> {L.thanks}
          </p>
        )}

        <div className="mt-6 space-y-6">
          {jobs.map((job) => {
            const status = statusOf(job)
            const jobPhotos = photosByJob.get(job.id) ?? []
            return (
              <section key={job.id} className="rounded-2xl border p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-semibold">{job.title}</h2>
                  <p className="font-semibold tabular-nums">
                    {formatMoney(computeTotals(job.items, SHOP.partsTaxRate).total)}
                  </p>
                </div>
                {job.notes && <p className="mt-1 text-sm text-muted-foreground">{job.notes}</p>}
                <ul className="mt-3 divide-y text-sm">
                  {job.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                      <span>
                        {item.description}
                        <span className="text-muted-foreground">
                          {" "}· {item.quantity}{item.type === "labor" ? " hr" : ""} × {formatMoney(item.unitPrice)}
                        </span>
                      </span>
                      <span className="tabular-nums">{formatMoney(lineTotalCents(item) / 100)}</span>
                    </li>
                  ))}
                </ul>

                {job.inspection.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-sm font-semibold">{L.inspection}</h3>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {job.inspection.map((item) => {
                        const def = INSPECTION_ITEMS.find((i) => i.key === item.key)
                        return (
                          <li key={item.key} className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs font-semibold",
                                item.status === "pass" && "bg-lime-400/20 text-lime-700 dark:text-lime-300",
                                item.status === "attention" && "bg-amber-400/20 text-amber-700 dark:text-amber-300",
                                item.status === "fail" && "bg-red-500/15 text-red-700 dark:text-red-300",
                              )}
                            >
                              {L[item.status]}
                            </span>
                            <span className="font-medium">{def ? def[lang] : item.key}</span>
                            {item.note && <span className="text-muted-foreground">— {item.note}</span>}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {jobPhotos.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-sm font-semibold">{L.photos}</h3>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {jobPhotos.map((photo) => (
                        <figure key={photo.id}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- customer photo data URL */}
                          <img src={photo.dataUrl} alt={photo.caption || job.title} className="aspect-[4/3] w-full rounded-xl object-cover" />
                          {photo.caption && <figcaption className="mt-1 text-xs text-muted-foreground">{photo.caption}</figcaption>}
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                  {status === "approved" || status === "declined" ? (
                    <p className={cn("flex items-center gap-2 text-sm font-semibold", status === "approved" ? "text-lime-700 dark:text-lime-300" : "text-red-700 dark:text-red-300")}>
                      {status === "approved" ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                      {L[status]}
                      {job.approvalName && !decided[job.id] && (
                        <span className="font-normal text-muted-foreground">
                          · {L.decidedBy} {job.approvalName}
                          {job.approvalAt ? ` ${L.on} ${formatDate(job.approvalAt)}` : ""}
                        </span>
                      )}
                    </p>
                  ) : (
                    <>
                      <Button disabled={pending} onClick={() => decide([job.id], "approved")} className="bg-lime-400 text-neutral-950 hover:bg-lime-300">
                        <CheckCircle2 /> {L.approve}
                      </Button>
                      <Button disabled={pending} variant="outline" onClick={() => decide([job.id], "declined")}>
                        <XCircle /> {L.decline}
                      </Button>
                      <span className="text-xs text-muted-foreground">{L.pending}</span>
                    </>
                  )}
                </div>
              </section>
            )
          })}
        </div>

        <dl className="ml-auto mt-6 w-full max-w-xs space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground"><dt>{L.labor}</dt><dd className="tabular-nums">{formatMoney(totals.labor)}</dd></div>
          <div className="flex justify-between text-muted-foreground"><dt>{L.parts}</dt><dd className="tabular-nums">{formatMoney(totals.parts)}</dd></div>
          <div className="flex justify-between text-muted-foreground">
            <dt>{L.subtotal}</dt><dd className="tabular-nums">{formatMoney(totals.labor + totals.parts)}</dd>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <dt>Tax ({(SHOP.partsTaxRate * 100).toFixed(3)}% {L.taxOnParts})</dt>
            <dd className="tabular-nums">{formatMoney(totals.tax)}</dd>
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-semibold">
            <dt>{L.estimatedTotal}</dt><dd className="tabular-nums">{formatMoney(totals.total)}</dd>
          </div>
        </dl>

        {jobs.length > 1 && !allDecided && (
          <Button disabled={pending} onClick={() => decide(jobs.map((j) => j.id), "approved")} className="mt-6 w-full bg-neutral-950 text-white hover:bg-neutral-800" size="lg">
            <CheckCircle2 /> {L.approveAll} · {formatMoney(totals.total)}
          </Button>
        )}

        <p className="mt-8 border-t pt-4 text-xs text-muted-foreground">{L.estimateNote}</p>
      </article>
    </div>
  )
}
