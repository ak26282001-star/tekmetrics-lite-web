"use client"

import * as React from "react"
import { Check, Copy, Link2, MessageCircle } from "lucide-react"

import { createApprovalLink } from "@/app/app/actions"
import { Button } from "@/components/ui/button"
import { useServerAction } from "./use-server-action"

/** Creates the customer approval link for these jobs: copy it or send by WhatsApp. */
export function ApprovalLinkButton({
  vehicleId,
  jobIds,
  customerPhone,
  size = "sm",
}: {
  vehicleId: string
  jobIds: string[]
  customerPhone?: string
  size?: "sm" | "default"
}) {
  const { run, pending, error } = useServerAction()
  const [url, setUrl] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  function create() {
    run(
      () => createApprovalLink(vehicleId, jobIds),
      ({ path }) => setUrl(`${window.location.origin}${path}`),
    )
  }

  async function copy() {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the link stays visible to copy by hand
    }
  }

  const digits = (customerPhone ?? "").replace(/\D/g, "")
  const waNumber = digits.length === 10 ? `1${digits}` : digits
  const waText = url
    ? encodeURIComponent(`Hi, this is NY Muffler & Tires Corp. Here is your estimate — please approve or decline each job: ${url}`)
    : ""

  if (!url) {
    return (
      <span className="inline-flex flex-col items-end gap-1">
        <Button size={size} variant="outline" disabled={pending || jobIds.length === 0} onClick={create}>
          <Link2 /> {pending ? "Creating…" : "Approval link"}
        </Button>
        {error && <span className="text-xs text-destructive">{error}</span>}
      </span>
    )
  }

  return (
    <span className="inline-flex max-w-full flex-wrap items-center justify-end gap-1.5">
      <span className="max-w-56 truncate rounded-md bg-muted px-2 py-1.5 font-mono text-[11px]" title={url}>
        {url}
      </span>
      <Button size="sm" variant="outline" onClick={copy}>
        {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
      </Button>
      {waNumber.length >= 11 && (
        <Button size="sm" asChild className="bg-lime-400 text-neutral-950 hover:bg-lime-300">
          <a href={`https://wa.me/${waNumber}?text=${waText}`} target="_blank" rel="noreferrer">
            <MessageCircle /> WhatsApp
          </a>
        </Button>
      )}
    </span>
  )
}
