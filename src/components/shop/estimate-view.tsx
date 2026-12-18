"use client"

import Link from "next/link"
import { ArrowLeft, Printer, Wrench } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { vehicleLabel } from "@/lib/shop/format"
import { computeTotals, formatDate, formatMoney, lineTotalCents } from "@/lib/shop/money"
import { SHOP } from "@/lib/shop/settings"
import type { Job, Vehicle } from "@/lib/shop/types"

/**
 * Mitchell-style estimate: the vehicle's open (not yet invoiced) jobs with
 * labor hours × rate and parts lines, subtotal, tax and total.
 * Printable / savable as PDF, same as the invoice.
 */
export function EstimateView({ vehicle, jobs }: { vehicle: Vehicle; jobs: Job[] }) {
  const allItems = jobs.flatMap((j) => j.items)
  const totals = computeTotals(allItems, SHOP.partsTaxRate)
  const subtotal = totals.labor + totals.parts

  return (
    <div className="space-y-6">
      {/* toolbar — hidden when printing */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href={`/app/vehicles/${vehicle.id}`}>
            <ArrowLeft />
            Back to vehicle
          </Link>
        </Button>
        <Button onClick={() => window.print()} disabled={jobs.length === 0}>
          <Printer />
          Print / Save PDF
        </Button>
      </div>

      <article className="mx-auto max-w-4xl rounded-xl border bg-card p-6 shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-col justify-between gap-6 sm:flex-row">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Wrench className="size-4" strokeWidth={2.5} />
              </span>
              <p className="text-lg font-semibold">{SHOP.name}</p>
            </div>
            <div className="mt-3 text-sm text-muted-foreground">
              <p>{SHOP.address}</p>
              <p>
                {SHOP.phone}{SHOP.email ? ` · ${SHOP.email}` : ""}
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-3xl font-semibold tracking-tight">Estimate</p>
            <p className="mt-1 text-sm text-muted-foreground">{formatDate(new Date().toISOString())}</p>
          </div>
        </header>

        <Separator className="my-8" />

        <section className="grid gap-6 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Customer</p>
            <p className="mt-2 font-medium">{vehicle.customer.name}</p>
            {vehicle.customer.phone && <p className="text-muted-foreground">{vehicle.customer.phone}</p>}
            {vehicle.customer.email && <p className="text-muted-foreground">{vehicle.customer.email}</p>}
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Vehicle</p>
            <p className="mt-2 font-medium">{vehicleLabel(vehicle)}</p>
            {vehicle.plate && (
              <p className="text-muted-foreground">
                Plate: {vehicle.plate}
                {vehicle.plateState ? ` (${vehicle.plateState})` : ""}
              </p>
            )}
            {vehicle.vin && <p className="font-mono text-xs text-muted-foreground">VIN: {vehicle.vin}</p>}
            {vehicle.mileage !== null && (
              <p className="text-muted-foreground">Mileage: {vehicle.mileage.toLocaleString()} mi</p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Labor rate</p>
            <p className="mt-2">{formatMoney(SHOP.laborRate)} / hour</p>
          </div>
        </section>

        {jobs.length === 0 ? (
          <p className="mt-10 text-sm text-muted-foreground">
            No open jobs to estimate. Add a job on the vehicle page first.
          </p>
        ) : (
          <section className="mt-10 space-y-8">
            {jobs.map((job) => (
              <div key={job.id} className="break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">{job.title}</h3>
                  <p className="text-sm font-medium tabular-nums">
                    {formatMoney(computeTotals(job.items, SHOP.partsTaxRate).total)}
                  </p>
                </div>
                {job.notes && <p className="mt-1 text-sm text-muted-foreground">{job.notes}</p>}
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3 font-medium">Type</th>
                        <th className="py-2 pr-3 font-medium">Description</th>
                        <th className="py-2 pr-3 text-right font-medium">Qty / hrs</th>
                        <th className="py-2 pr-3 text-right font-medium">Rate</th>
                        <th className="py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {job.items.map((item) => (
                        <tr key={item.id} className="border-b last:border-0">
                          <td className="py-2 pr-3 capitalize text-muted-foreground">{item.type}</td>
                          <td className="py-2 pr-3">{item.description}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">
                            {item.quantity}
                            {item.type === "labor" ? " hr" : ""}
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums">{formatMoney(item.unitPrice)}</td>
                          <td className="py-2 text-right tabular-nums">
                            {formatMoney(lineTotalCents(item) / 100)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>
        )}

        {jobs.length > 0 && (
          <section className="mt-10 flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <Row label="Labor" value={totals.labor} />
              <Row label="Parts" value={totals.parts} />
              <Row label="Subtotal" value={subtotal} />
              <Row label={`Tax (${(SHOP.partsTaxRate * 100).toFixed(3)}% on parts)`} value={totals.tax} />
              <div className="flex justify-between border-t pt-3 text-base font-semibold">
                <dt>Estimated total</dt>
                <dd className="tabular-nums">{formatMoney(totals.total)}</dd>
              </div>
            </dl>
          </section>
        )}

        <footer className="mt-12 space-y-8 border-t pt-6 text-xs text-muted-foreground">
          <p>
            This is an estimate only. Final charges may change if additional work is needed — we will call
            for your approval before doing anything beyond the work listed above.
          </p>
          <div className="grid gap-8 text-sm text-foreground sm:grid-cols-2">
            <p className="border-t pt-2">Customer signature</p>
            <p className="border-t pt-2">Date</p>
          </div>
        </footer>
      </article>
    </div>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-muted-foreground">
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatMoney(value)}</dd>
    </div>
  )
}
