"use server"

import { revalidatePath } from "next/cache"
import { and, eq, inArray, isNull } from "drizzle-orm"
import { z } from "zod"

import { getDb, schema } from "@/db"

/**
 * Customer decision from the public approval link. The unguessable token is
 * the credential: it only ever touches the jobs on that one estimate link,
 * and only while the link is unexpired, unrevoked and the job uninvoiced.
 */
const decisionInput = z.object({
  token: z.string().min(20).max(200),
  /** Empty = decide every job on the link */
  jobIds: z.array(z.string().min(1)).max(50),
  decision: z.enum(["approved", "declined"]),
  name: z.string().trim().min(1, "Please type your name").max(100),
})

export type DecisionResult = { ok: true } | { ok: false; error: string }

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

export async function decideEstimate(raw: z.input<typeof decisionInput>): Promise<DecisionResult> {
  const parsed = decisionInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" }
  const { token, jobIds, decision, name } = parsed.data

  const d = await getDb()
  const [link] = await d
    .select()
    .from(schema.estimateLinks)
    .where(eq(schema.estimateLinks.tokenHash, await sha256Hex(token)))
    .limit(1)
  if (!link || link.revokedAt || link.expiresAt < new Date().toISOString())
    return { ok: false, error: "This estimate link has expired. Please call the shop for a new one." }

  const allowed = new Set(link.jobIds)
  const targets = (jobIds.length ? jobIds : link.jobIds).filter((id) => allowed.has(id))
  if (targets.length === 0) return { ok: false, error: "No jobs selected" }

  const updated = await d
    .update(schema.jobs)
    .set({ approvalStatus: decision, approvalName: name, approvalAt: new Date().toISOString() })
    .where(and(inArray(schema.jobs.id, targets), isNull(schema.jobs.invoiceId)))
    .returning({ id: schema.jobs.id })
  if (updated.length === 0) return { ok: false, error: "These jobs can no longer be changed. Please call the shop." }

  revalidatePath("/app", "layout")
  revalidatePath(`/estimate/${token}`)
  return { ok: true }
}
