"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, Plus, Search, SearchX } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { vehicleLabel } from "@/lib/shop/format"
import type { VehicleSummary, Vendor } from "@/lib/shop/types"
import { normalizePlate, normalizeVin } from "@/lib/shop/vin"
import { PlateChip, StatusBadge } from "./common"
import { VehicleFormDialog } from "./vehicle-form-dialog"
import { VendorQuickLinks } from "./vendor-quick-links"

export function VehicleFinder({ vehicles, vendors }: { vehicles: VehicleSummary[]; vendors: Vendor[] }) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [adding, setAdding] = React.useState(false)

  // Plates and VINs are stored uppercase without spaces, so one compact needle matches both
  const needle = normalizePlate(query)
  const text = query.trim().toLowerCase()
  const searching = needle !== "" || text !== ""

  const results = React.useMemo(() => {
    const matches = (v: VehicleSummary) =>
      (needle !== "" && (v.plate.includes(needle) || v.vin.includes(needle))) ||
      (text !== "" && v.customer.name.toLowerCase().includes(text))
    const list = searching ? vehicles.filter(matches) : vehicles
    // Exact plate/VIN matches first, then most recent activity
    return [...list].sort((a, b) => {
      const exact = (v: VehicleSummary) => Number(needle !== "" && (v.plate === needle || v.vin === needle))
      return exact(b) - exact(a) || b.lastActivity.localeCompare(a.lastActivity)
    })
  }, [vehicles, needle, text, searching])

  // Prefill "Add vehicle" only when the search looks like a VIN or a plate (not a customer name)
  const vinLike = normalizeVin(query)
  const defaults =
    vinLike.length === 17
      ? { vin: vinLike }
      : needle.length >= 2 && needle.length <= 8 && /\d/.test(needle)
        ? { plate: needle }
        : undefined

  return (
    <div className="space-y-8">
      <Card className="gap-0 overflow-hidden p-0">
        <div className="border-b bg-gradient-to-br from-primary/10 via-transparent to-transparent p-5 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Find a vehicle</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search by license plate, VIN or customer name. Partial matches work — try the last 6 of the VIN.
          </p>

          <form
            className="mt-6 flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault()
              if (results.length === 1) router.push(`/app/vehicles/${results[0].id}`)
            }}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                aria-label="License plate, VIN or customer"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Plate, VIN (or last 6), or customer name"
                className="h-12 pl-11 font-mono text-base tracking-wider placeholder:font-sans placeholder:tracking-normal"
                maxLength={40}
                autoComplete="off"
              />
            </div>
            <Button type="button" size="lg" className="h-12" onClick={() => setAdding(true)}>
              <Plus />
              Add vehicle
            </Button>
          </form>
        </div>

        <div className="p-2 sm:p-3">
          <p className="px-3 pt-2 pb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {searching ? `${results.length} match${results.length === 1 ? "" : "es"}` : "All vehicles"}
          </p>

          {results.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                <SearchX className="size-5 text-muted-foreground" />
              </span>
              <div>
                <p className="font-medium">
                  {searching ? (
                    <>
                      No vehicle matches <span className="font-mono">{query.trim()}</span>
                    </>
                  ) : (
                    "No vehicles yet"
                  )}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  New customer? Add the vehicle and we&apos;ll keep its history from here on.
                </p>
              </div>
              <Button onClick={() => setAdding(true)}>
                <Plus />
                {defaults ? `Add ${defaults.plate ?? defaults.vin}` : "Add vehicle"}
              </Button>
            </div>
          ) : (
            <ul className="divide-y">
              {results.map((v) => (
                <VehicleRow key={v.id} vehicle={v} />
              ))}
            </ul>
          )}
        </div>
      </Card>

      <VendorQuickLinks vendors={vendors} />

      <VehicleFormDialog
        open={adding}
        onOpenChange={setAdding}
        defaults={defaults}
        onSaved={(id) => router.push(`/app/vehicles/${id}`)}
      />
    </div>
  )
}

function VehicleRow({ vehicle }: { vehicle: VehicleSummary }) {
  const { inProgress: open, toInvoice } = vehicle

  return (
    <li>
      <Link
        href={`/app/vehicles/${vehicle.id}`}
        className="group flex items-center gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-accent/60"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <PlateChip plate={vehicle.plate} state={vehicle.plateState} />
            <p className="font-semibold">{vehicleLabel(vehicle)}</p>
            {open > 0 && <StatusBadge tone="info">{open} in progress</StatusBadge>}
            {toInvoice > 0 && <StatusBadge tone="warning">{toInvoice} to invoice</StatusBadge>}
          </div>
          <p className="mt-1.5 truncate text-sm text-muted-foreground">
            {vehicle.customer.name}
            {vehicle.vin && (
              <>
                <span className="mx-2">·</span>
                <span className="font-mono text-xs">{vehicle.vin}</span>
              </>
            )}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  )
}
