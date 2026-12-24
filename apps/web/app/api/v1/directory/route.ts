import { NextResponse } from "next/server"
import { listDirectoryProfiles } from "@/lib/db/profiles"
import { hydrateListings } from "@/lib/db/durable"
import { getSession } from "@/lib/auth/session"
import { unauthorized } from "@/lib/api/respond"
import { canViewProgrammeRoster } from "@/lib/challenges/membership"

/**
 * GET /api/v1/directory — members-only listings, redacted.
 * Hidden never appears. Authenticated-only listings are included.
 */
export const dynamic = "force-dynamic"

export async function GET(): Promise<NextResponse> {
  const session = await getSession()
  if (!session) return unauthorized("Sign in to browse the directory.")

  await hydrateListings()
  const listed = listDirectoryProfiles({ includeAuthenticatedOnly: true })
  const allowed = new Map<string, boolean>()
  const profiles = []
  for (const profile of listed) {
    const challengeId = typeof profile.challenge_id === "string" ? profile.challenge_id : ""
    if (!allowed.has(challengeId)) {
      allowed.set(challengeId, await canViewProgrammeRoster(challengeId, session.email))
    }
    if (allowed.get(challengeId)) profiles.push(profile)
  }

  return NextResponse.json(
    { version: "v1", generated_at: new Date().toISOString(), profiles },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
