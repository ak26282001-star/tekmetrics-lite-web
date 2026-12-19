import type { Metadata } from "next"

import { MenuManager } from "@/components/shop/menu-manager"
import { listMenuJobs } from "@/lib/shop/queries"

export const metadata: Metadata = { title: "Menu jobs" }

export default async function MenuPage() {
  const menu = await listMenuJobs()
  return <MenuManager menu={menu} />
}
