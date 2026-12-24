import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

/**
 * Admin gate: a shared secret exchanged once via a form for a signed cookie.
 * The cookie stores an HMAC of the configured secret, not the secret itself,
 * so it cannot be replayed against a rotated secret.
 *
 * The repository is public, so the secret lives only in the environment.
 * Without ADMIN_SECRET a production deploy keeps /admin shut.
 */

const ADMIN_COOKIE = "rmm_admin"
const LOCAL_SECRET = "local-admin"

type CookieJar = {
  set: (
    name: string,
    value: string,
    options?: {
      httpOnly?: boolean
      sameSite?: "lax" | "strict" | "none"
      secure?: boolean
      path?: string
      maxAge?: number
    },
  ) => unknown
}

function adminSecret(): string | null {
  const fromEnv = process.env.ADMIN_SECRET?.trim()
  if (fromEnv) return fromEnv
  return process.env.NODE_ENV === "production" ? null : LOCAL_SECRET
}

function secretsEqual(candidate: string, secret: string): boolean {
  const a = Buffer.from(candidate)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function adminCookieValue(secret: string): string {
  return createHmac("sha256", secret).update("rmm-admin-v1").digest("base64url")
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  }
}

export function verifyAdminSecret(candidate: string): boolean {
  const trimmed = candidate.trim()
  const secret = adminSecret()
  return Boolean(trimmed && secret) && secretsEqual(trimmed, secret!)
}

/** Write the signed admin cookie onto any jar — `cookies()` or a `NextResponse`. */
export function writeAdminCookie(jar: CookieJar): void {
  const secret = adminSecret()
  if (secret) jar.set(ADMIN_COOKIE, adminCookieValue(secret), cookieOptions())
}

export async function grantAdminCookie(): Promise<void> {
  writeAdminCookie(await cookies())
}

export async function isAdmin(): Promise<boolean> {
  const secret = adminSecret()
  if (!secret) return false
  let value: string | undefined
  try {
    const jar = await cookies()
    value = jar.get(ADMIN_COOKIE)?.value
  } catch {
    return false
  }
  if (!value) return false
  const expected = adminCookieValue(secret)
  const a = Buffer.from(value)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
