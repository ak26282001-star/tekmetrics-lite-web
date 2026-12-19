"use client"

import * as React from "react"
import { Loader2, Plus } from "lucide-react"

import { saveMenuJob } from "@/app/app/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SHOP } from "@/lib/shop/settings"
import { formatMoney } from "@/lib/shop/money"
import type { MenuJob } from "@/lib/shop/types"
import { useServerAction } from "./use-server-action"

type Draft = {
  title: string; category: string; baseHours: string; suvAddHours: string
  truckAddHours: string; awdAddHours: string; overlapGroup: string; overlapHours: string
  partDescription: string; partPrice: string; active: boolean
}

const toDraft = (m: MenuJob): Draft => ({
  title: m.title, category: m.category, baseHours: String(m.baseHours),
  suvAddHours: String(m.suvAddHours), truckAddHours: String(m.truckAddHours),
  awdAddHours: String(m.awdAddHours), overlapGroup: m.overlapGroup,
  overlapHours: m.overlapHours === null ? "" : String(m.overlapHours),
  partDescription: m.parts[0]?.description ?? "", partPrice: m.parts[0] ? String(m.parts[0].unitPrice) : "",
  active: m.active,
})

/** Shop-editable menu: the shop's own standard times and part prices. */
export function MenuManager({ menu }: { menu: MenuJob[] }) {
  const [editing, setEditing] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState<Draft | null>(null)
  const { run, pending, error } = useServerAction()

  function startEdit(m: MenuJob | null) {
    setEditing(m?.id ?? "new")
    setDraft(
      m
        ? toDraft(m)
        : { title: "", category: "General", baseHours: "1", suvAddHours: "0", truckAddHours: "0", awdAddHours: "0", overlapGroup: "", overlapHours: "", partDescription: "", partPrice: "", active: true },
    )
  }

  function save() {
    if (!draft) return
    const existing = menu.find((m) => m.id === editing)
    // Keep any extra part lines beyond the first one shown here
    const parts = draft.partDescription.trim()
      ? [
          { description: draft.partDescription.trim(), quantity: existing?.parts[0]?.quantity ?? 1, unitPrice: Number(draft.partPrice) || 0 },
          ...(existing?.parts.slice(1) ?? []),
        ]
      : (existing?.parts.slice(1) ?? [])
    run(
      () =>
        saveMenuJob(editing === "new" ? null : editing, {
          title: draft.title.trim(),
          category: draft.category.trim() || "General",
          baseHours: Number(draft.baseHours) || 0,
          suvAddHours: Number(draft.suvAddHours) || 0,
          truckAddHours: Number(draft.truckAddHours) || 0,
          awdAddHours: Number(draft.awdAddHours) || 0,
          overlapGroup: draft.overlapGroup.trim(),
          overlapHours: draft.overlapHours.trim() === "" ? null : Number(draft.overlapHours),
          parts,
          active: draft.active,
        }),
      () => { setEditing(null); setDraft(null) },
    )
  }

  const field = (label: string, key: keyof Draft, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`menu-${key}`}>{label}</Label>
      <Input
        id={`menu-${key}`}
        value={String(draft?.[key] ?? "")}
        onChange={(e) => setDraft((d) => (d ? { ...d, [key]: e.target.value } : d))}
        {...props}
      />
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Menu jobs</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Your shop&apos;s own standard times (not a Mitchell/MOTOR guide). Tap a menu job while writing a
            job and labor + parts fill in; SUV/truck/AWD add time, rust adds 15%, and overlapping jobs
            (pads + rotors) bill the reduced overlap time. Labor rate {formatMoney(SHOP.laborRate)}/hr.
          </p>
        </div>
        <Button onClick={() => startEdit(null)}><Plus /> Add menu job</Button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}

      {draft && (
        <section className="space-y-4 rounded-3xl border bg-card p-5">
          <h2 className="font-semibold">{editing === "new" ? "New menu job" : "Edit menu job"}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {field("Title", "title", { placeholder: "Front brake pads" })}
            {field("Category", "category", { placeholder: "Brakes" })}
            {field("Base hours (car)", "baseHours", { inputMode: "decimal" })}
            {field("SUV +hours", "suvAddHours", { inputMode: "decimal" })}
            {field("Truck +hours", "truckAddHours", { inputMode: "decimal" })}
            {field("AWD/4WD +hours", "awdAddHours", { inputMode: "decimal" })}
            {field("Overlap group", "overlapGroup", { placeholder: "front-brakes" })}
            {field("Overlap hours (when combined)", "overlapHours", { inputMode: "decimal", placeholder: "blank = none" })}
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft((d) => (d ? { ...d, active: e.target.checked } : d))}
                className="size-4 accent-lime-500"
              />
              Active (shows in job dialog)
            </label>
            {field("Main part", "partDescription", { placeholder: "Ceramic brake pads (front)" })}
            {field("Part price $", "partPrice", { inputMode: "decimal" })}
          </div>
          <div className="flex gap-2">
            <Button disabled={pending} onClick={save}>
              {pending && <Loader2 className="animate-spin" />} Save menu job
            </Button>
            <Button variant="outline" onClick={() => { setEditing(null); setDraft(null) }}>Cancel</Button>
          </div>
        </section>
      )}

      <div className="divide-y rounded-3xl border bg-card">
        {menu.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {m.title}
                {!m.active && <span className="ml-2 text-xs text-muted-foreground">(inactive)</span>}
              </p>
              <p className="text-sm text-muted-foreground">
                {m.category} · {m.baseHours}h car
                {m.suvAddHours ? ` · SUV +${m.suvAddHours}h` : ""}
                {m.truckAddHours ? ` · truck +${m.truckAddHours}h` : ""}
                {m.awdAddHours ? ` · AWD +${m.awdAddHours}h` : ""}
                {m.overlapHours !== null ? ` · overlap ${m.overlapHours}h` : ""}
                {m.parts.length ? ` · ${m.parts.map((p) => `${p.description} ${formatMoney(p.unitPrice)}`).join(", ")}` : ""}
              </p>
            </div>
            <p className="font-semibold tabular-nums">
              {formatMoney(m.baseHours * SHOP.laborRate + m.parts.reduce((s, p) => s + p.quantity * p.unitPrice, 0))}
              <span className="ml-1 text-xs font-normal text-muted-foreground">+ tax</span>
            </p>
            <Button size="sm" variant="outline" onClick={() => startEdit(m)}>Edit</Button>
          </div>
        ))}
      </div>
    </div>
  )
}
