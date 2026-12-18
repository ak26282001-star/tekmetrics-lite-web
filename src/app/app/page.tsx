import type { Metadata } from "next";

import { ShopDashboard } from "@/components/shop/shop-dashboard";
import { listInvoices, listPendingJobs, listVendors } from "@/lib/shop/queries";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const [jobs, invoices, vendors] = await Promise.all([
    listPendingJobs(),
    listInvoices(),
    listVendors(),
  ]);
  return (
    <ShopDashboard jobs={jobs} invoices={invoices} vendors={vendors} now={new Date().toISOString()} />
  );
}
