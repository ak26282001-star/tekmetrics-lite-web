import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EstimateView } from "@/components/shop/estimate-view";
import { getVehicleDetail } from "@/lib/shop/queries";

export const metadata: Metadata = {
  title: "Estimate",
};

/**
 * Estimate for a vehicle's open jobs. By default every job that hasn't been
 * invoiced yet; pass ?jobs=<id>,<id> to estimate only specific jobs
 * (e.g. a single job from its card on the vehicle page).
 */
export default async function EstimatePage({
  params,
  searchParams,
}: PageProps<"/app/vehicles/[id]/estimate">) {
  const { id } = await params;
  const { jobs: jobsParam } = await searchParams;
  const detail = await getVehicleDetail(id);
  if (!detail) notFound();

  const openJobs = detail.jobs.filter((j) => !j.invoiceId);
  const wanted =
    typeof jobsParam === "string" && jobsParam.length > 0 ? new Set(jobsParam.split(",")) : null;
  const jobs = wanted ? openJobs.filter((j) => wanted.has(j.id)) : openJobs;

  return <EstimateView vehicle={detail.vehicle} jobs={jobs} />;
}
