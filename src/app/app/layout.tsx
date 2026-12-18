import type { Metadata } from "next";
import { connection } from "next/server";

import { AppHeader } from "@/components/shop/app-header";
import { DbSetupNeeded } from "@/components/shop/db-setup-needed";
import { getDbConfigIssue, getDbUrlSource } from "@/db";
import { isAuthConfigured } from "@/lib/shop/auth";

export const metadata: Metadata = {
  title: {
    default: "Shop — Tekmetric Lite",
    template: "%s — Tekmetric Lite",
  },
};

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  // Check the database configuration at request time (environment variables can change per deploy)
  await connection();
  const dbIssue = getDbConfigIssue();

  return (
    <>
      <AppHeader authEnabled={isAuthConfigured()} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-28 sm:px-6 sm:py-10 print:p-0">
        {!isAuthConfigured() && (
          <p
            role="alert"
            className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm print:hidden"
          >
            <strong>No shop password set.</strong> Anyone who can reach this site can see and change shop
            data. Set <code className="font-mono">SHOP_PASSWORD</code> in your environment variables
            (Vercel → Settings → Environment Variables) and redeploy to turn on the login.
          </p>
        )}
        {dbIssue ? <DbSetupNeeded issue={dbIssue} source={getDbUrlSource()} /> : children}
      </main>
    </>
  );
}
