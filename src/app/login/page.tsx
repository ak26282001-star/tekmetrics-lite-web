import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LockKeyhole } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { isAuthConfigured } from "@/lib/shop/auth"
import { login } from "./actions"

export const metadata: Metadata = {
  title: "Shop login — Tekmetric Lite",
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams
  const next = typeof params.next === "string" ? params.next : "/app"
  // No password configured: the shop is open, nothing to log in to.
  if (!isAuthConfigured()) redirect(next === "/app" || next.startsWith("/app/") ? next : "/app")

  const error = params.error === "1"

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
      <Card>
        <CardHeader>
          <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LockKeyhole className="size-5" strokeWidth={2.5} />
          </span>
          <CardTitle className="text-xl">Shop login</CardTitle>
          <CardDescription>Enter the shop password to open Tekmetric Lite.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={login} className="space-y-4">
            <input type="hidden" name="next" value={next} />
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                autoFocus
                required
                aria-invalid={error || undefined}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                Wrong password. Try again.
              </p>
            )}
            <Button type="submit" className="w-full">
              Open shop
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
