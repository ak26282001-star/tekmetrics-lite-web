"use client"

import * as React from "react"
import { Camera, ClipboardCheck, Loader2, Trash2 } from "lucide-react"

import { addJobPhoto, deleteJobPhoto, saveInspection } from "@/app/app/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { INSPECTION_ITEMS } from "@/lib/shop/i18n"
import type { InspectionItem, InspectionStatus, Job, JobPhoto } from "@/lib/shop/types"
import { cn } from "@/lib/utils"
import { useServerAction } from "./use-server-action"

type Draft = Record<string, { status: InspectionStatus | ""; note: string }>

function toDraft(job: Job): Draft {
  return Object.fromEntries(
    INSPECTION_ITEMS.map((item) => {
      const saved = job.inspection.find((i) => i.key === item.key)
      return [item.key, { status: saved?.status ?? "", note: saved?.note ?? "" }]
    }),
  )
}

/** Shrinks a phone photo to a max-1200px JPEG so it stores small in Postgres. */
async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not read that photo")
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  let quality = 0.78
  let dataUrl = canvas.toDataURL("image/jpeg", quality)
  while (dataUrl.length > 850_000 && quality > 0.4) {
    quality -= 0.12
    dataUrl = canvas.toDataURL("image/jpeg", quality)
  }
  return dataUrl
}

/** DVI-lite: checklist + photos on a job, shown to the customer on the approval link. */
export function JobInspection({ job, photos }: { job: Job; photos: JobPhoto[] }) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(job))
  const [caption, setCaption] = React.useState("")
  const [uploading, setUploading] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const { run, pending, error, setError } = useServerAction()
  const checked = job.inspection.length
  const flagged = job.inspection.filter((i) => i.status !== "pass").length

  function saveChecklist() {
    const items: InspectionItem[] = INSPECTION_ITEMS.flatMap((item) => {
      const d = draft[item.key]
      return d.status ? [{ key: item.key, status: d.status, note: d.note.trim() }] : []
    })
    run(() => saveInspection(job.id, items))
  }

  async function onPhotoChosen(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const dataUrl = await compressPhoto(file)
      run(
        () => addJobPhoto(job.id, dataUrl, caption.trim()),
        () => setCaption(""),
      )
    } catch {
      setError("Could not read that photo — try a JPEG from the camera roll")
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  return (
    <div className="rounded-xl border bg-muted/20">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center gap-2 px-3 py-2.5 text-left text-sm font-medium"
        aria-expanded={open}
      >
        <ClipboardCheck className="size-4 text-muted-foreground" />
        Inspection & photos
        <span className="text-xs font-normal text-muted-foreground">
          {checked ? `${checked} checked${flagged ? ` · ${flagged} flagged` : ""}` : "not checked yet"}
          {photos.length ? ` · ${photos.length} photo${photos.length === 1 ? "" : "s"}` : ""}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">{open ? "Hide" : "Open"}</span>
      </button>

      {open && (
        <div className="space-y-4 border-t px-3 py-3">
          <ul className="space-y-2">
            {INSPECTION_ITEMS.map((item) => (
              <li key={item.key} className="grid items-center gap-2 sm:grid-cols-[1fr_170px_1fr]">
                <span className="text-sm font-medium">{item.en}</span>
                <NativeSelect
                  aria-label={`${item.en} status`}
                  value={draft[item.key].status}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      [item.key]: { ...prev[item.key], status: e.target.value as InspectionStatus | "" },
                    }))
                  }
                  className={cn(
                    draft[item.key].status === "pass" && "border-lime-500/60",
                    draft[item.key].status === "attention" && "border-amber-500/60",
                    draft[item.key].status === "fail" && "border-red-500/60",
                  )}
                >
                  <option value="">Not checked</option>
                  <option value="pass">OK</option>
                  <option value="attention">Needs attention soon</option>
                  <option value="fail">Needs repair now</option>
                </NativeSelect>
                <Input
                  aria-label={`${item.en} note`}
                  value={draft[item.key].note}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [item.key]: { ...prev[item.key], note: e.target.value } }))
                  }
                  placeholder="Note (e.g. front pads 2mm)"
                />
              </li>
            ))}
          </ul>
          <Button size="sm" variant="outline" disabled={pending} onClick={saveChecklist}>
            {pending && <Loader2 className="animate-spin" />} Save inspection
          </Button>

          <div>
            <p className="text-sm font-medium">Photos</p>
            {photos.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map((photo) => (
                  <figure key={photo.id} className="group relative">
                    {/* eslint-disable-next-line @next/next/no-img-element -- job photo data URL */}
                    <img src={photo.dataUrl} alt={photo.caption || job.title} className="aspect-[4/3] w-full rounded-lg object-cover" />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Delete photo"
                      disabled={pending}
                      onClick={() => run(() => deleteJobPhoto(photo.id))}
                      className="absolute top-1 right-1 size-7 bg-black/60 text-white hover:bg-black/80 hover:text-white"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                    {photo.caption && <figcaption className="mt-1 text-xs text-muted-foreground">{photo.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Photo caption (optional)"
                className="max-w-56"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => onPhotoChosen(e.target.files?.[0])}
              />
              <Button size="sm" variant="outline" disabled={pending || uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? <Loader2 className="animate-spin" /> : <Camera />}
                {uploading ? "Shrinking photo…" : "Add photo"}
              </Button>
              <span className="text-xs text-muted-foreground">Shown to the customer on the approval link.</span>
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
      )}
    </div>
  )
}
