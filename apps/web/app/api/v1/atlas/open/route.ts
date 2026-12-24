import { NextRequest, NextResponse } from "next/server"
import { openAtlas } from "@/lib/atlas/client"
import { atlasPerson } from "@/lib/atlas/person"
import { rateLimit } from "@/lib/auth/rate-limit"
import { getSession } from "@/lib/auth/session"
import { ensureOwnedListing } from "@/lib/db/durable"
import { getProfilesByEmail } from "@/lib/db/profiles"

export const dynamic = "force-dynamic"

/**
 * POST /api/v1/atlas/open: a signed-in person asked to see the Atlas.
 *
 * A form post, so it works before any script loads and a link prefetcher
 * cannot trigger it. The Atlas decides whether they walk straight in or get
 * a sign-in email, and this only carries the answer.
 */
export async function POST(req: NextRequest): Promise<Response> {
  const go = (to: string) => {
    const res = NextResponse.redirect(new URL(to, req.url), 303)
    res.headers.set("cache-control", "private, no-store")
    res.headers.set("referrer-policy", "no-referrer")
    return res
  }
  const back = (notice: string) => go(`/account?atlas=${notice}#atlas`)

  const session = await getSession()
  if (!session) return go("/signin?next=%2Faccount")

  await ensureOwnedListing(session.profileId, session.email)
  const person = atlasPerson(getProfilesByEmail(session.email))
  if (!person) return go("/register?challenge=foresight_community")
  if (!rateLimit(`atlas-open:${session.email}`, { limit: 10, windowMs: 15 * 60 * 1000 }).ok) return back("unavailable")

  try {
    const result = await openAtlas(person, session.verified === true)
    return "url" in result ? go(result.url) : back(result.status)
  } catch (error) {
    console.error("[atlas] could not open", error)
    return back("unavailable")
  }
}
