"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import {
  createSessionToken,
  isAuthConfigured,
  isCorrectPassword,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/shop/auth"

/** Only allow returning to a shop page after login (never an external URL). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : ""
  return next === "/app" || next.startsWith("/app/") ? next : "/app"
}

export async function login(formData: FormData) {
  const next = safeNext(formData.get("next"))
  if (!isAuthConfigured()) redirect(next)

  const password = String(formData.get("password") ?? "")
  if (!(await isCorrectPassword(password))) {
    redirect(`/login?error=1&next=${encodeURIComponent(next)}`)
  }

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
  redirect(next)
}

export async function logout() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  redirect("/login")
}
