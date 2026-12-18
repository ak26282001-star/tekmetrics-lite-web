import { NextResponse, type NextRequest } from "next/server"

import { isAuthConfigured, isValidSessionToken, SESSION_COOKIE } from "@/lib/shop/auth"

/**
 * Shop login gate (Next.js 16 renamed Middleware to Proxy).
 * When SHOP_PASSWORD is set, /app requires a valid session cookie;
 * otherwise the shop stays open and the layout shows a warning banner.
 */
export async function proxy(request: NextRequest) {
  if (!isAuthConfigured()) return NextResponse.next()

  const token = request.cookies.get(SESSION_COOKIE)?.value
  if (await isValidSessionToken(token)) return NextResponse.next()

  const loginUrl = new URL("/login", request.url)
  loginUrl.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search)
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: ["/app", "/app/:path*"],
}
