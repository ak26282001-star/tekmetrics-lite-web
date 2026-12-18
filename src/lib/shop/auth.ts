/**
 * Simple shared-password shop login.
 *
 * Set SHOP_PASSWORD in the environment (Vercel → Settings → Environment
 * Variables, or .env.local) and every /app page requires that password.
 * When SHOP_PASSWORD is not set the shop stays open (local development),
 * and the app layout shows a warning banner instead of locking anyone out.
 *
 * Sessions are a signed, expiring token in an httpOnly cookie. The signing
 * key is derived from the password itself, so changing SHOP_PASSWORD
 * immediately signs everyone out. Uses Web Crypto only, so it runs in
 * Proxy (middleware) as well as in Server Actions.
 */

export const SESSION_COOKIE = "tekmetric_shop_session"

/** How long a login lasts. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 days

export function shopPassword(): string {
  return process.env.SHOP_PASSWORD ?? ""
}

export function isAuthConfigured(): boolean {
  return shopPassword().length > 0
}

const encoder = new TextEncoder()

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")
}

function base64UrlDecode(value: string): Uint8Array | null {
  try {
    const padded = value.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(value.length / 4) * 4, "=")
    const binary = atob(padded)
    return Uint8Array.from(binary, (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

async function sha256(value: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/** Constant-time password check (compares hashes, so length doesn't leak). */
export async function isCorrectPassword(candidate: string): Promise<boolean> {
  const password = shopPassword()
  if (!password || !candidate) return false
  const [expected, actual] = await Promise.all([sha256(password), sha256(candidate)])
  return timingSafeEqual(expected, actual)
}

async function sign(payload: string): Promise<Uint8Array> {
  const keyMaterial = await sha256(`tekmetric-lite-session:${shopPassword()}`)
  const key = await crypto.subtle.importKey("raw", keyMaterial, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ])
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)))
}

/** Create the session cookie value: `v1.<expiry-unix-seconds>.<signature>` */
export async function createSessionToken(): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  const payload = `v1.${expires}`
  return `${payload}.${base64UrlEncode(await sign(payload))}`
}

export async function isValidSessionToken(token: string | undefined | null): Promise<boolean> {
  if (!isAuthConfigured()) return true // open shop: nothing to check
  if (!token) return false
  const [version, expiresText, signature, ...rest] = token.split(".")
  if (version !== "v1" || rest.length > 0 || !expiresText || !signature) return false
  const expires = Number(expiresText)
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false
  const actual = base64UrlDecode(signature)
  if (!actual) return false
  return timingSafeEqual(await sign(`v1.${expiresText}`), actual)
}
