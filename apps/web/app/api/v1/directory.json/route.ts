import { NextResponse } from "next/server"
import { listDirectoryProfiles } from "@/lib/db/profiles"
import { hydrateListings } from "@/lib/db/durable"
import { getSession } from "@/lib/auth/session"
import { unauthorized } from "@/lib/api/respond"
import { canViewProgrammeRoster } from "@/lib/challenges/membership"

/**
 * GET /api/v1/directory.json — members-only machine-readable listings.
 * Same corpus as `/api/v1/directory`. Contact details are never included.
 */
export const dynamic = "force-dynamic"

async function visibleDirectory(email: string) {
  const listed = listDirectoryProfiles({ includeAuthenticatedOnly: true })
  const allowed = new Map<string, boolean>()
  const profiles = []
  for (const profile of listed) {
    const challengeId = typeof profile.challenge_id === "string" ? profile.challenge_id : ""
    if (!allowed.has(challengeId)) {
      allowed.set(challengeId, await canViewProgrammeRoster(challengeId, email))
    }
    if (allowed.get(challengeId)) profiles.push(profile)
  }
  return profiles
}

export async function GET(): Promise<NextResponse> {
  const session = await getSession()
  if (!session) return unauthorized("Sign in to browse the directory.")

  await hydrateListings()

  return NextResponse.json(
    {
      version: "v1",
      generated_at: new Date().toISOString(),
      profiles: await visibleDirectory(session.email),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
