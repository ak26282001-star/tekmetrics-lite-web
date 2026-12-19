import type { Metadata } from "next"
import { createHash } from "node:crypto"

import { ApprovalView } from "@/components/shop/approval-view"
import { getApprovalByTokenHash } from "@/lib/shop/queries"
import { SHOP } from "@/lib/shop/settings"

export const metadata: Metadata = { title: `Estimate — ${SHOP.name}`, robots: { index: false } }

/** Public customer approval page. The token in the URL is the only credential. */
export default async function ApprovalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const tokenHash = createHash("sha256").update(token).digest("hex")
  const data = await getApprovalByTokenHash(tokenHash).catch(() => null)

  if (!data || data.jobs.length === 0) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">{SHOP.name}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This estimate link has expired or was replaced. Please call the shop at {SHOP.phone} for a new one.
          <br />
          Este enlace de estimado expiró o fue reemplazado. Llame al taller al {SHOP.phone}.
        </p>
      </div>
    )
  }

  return <ApprovalView token={token} vehicle={data.vehicle} jobs={data.jobs} photos={data.photos} />
}
