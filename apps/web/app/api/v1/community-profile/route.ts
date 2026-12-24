import { NextRequest } from "next/server"
import { ZodError } from "zod"
import { toPublicProfile } from "@rmm/schema"
import { ok, badRequest, unauthorized, forbidden, unavailable, zodError } from "@/lib/api/respond"
import { followOnAtlas } from "@/lib/atlas/sync"
import { getSession, createSession } from "@/lib/auth/session"
import { ensureOwnedListing, persistListing, PERSIST_UNAVAILABLE_MESSAGE } from "@/lib/db/durable"
import { getProfileById, getProfilesByEmail, markClaimed, saveProfile, slugFor } from "@/lib/db/profiles"
import { acceptsNewListings } from "@/lib/challenges/catalog"
import { communityProfileDraft, parseCommunityInput } from "@/lib/community/profile"

export const dynamic = "force-dynamic"

function optionalUrl(value: string | undefined): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined
    return url.toString()
  } catch {
    return undefined
  }
}

/**
 * POST /api/v1/community-profile — join the open community directory.
 * PATCH — update the signed-in person's community listing.
 */
export async function POST(req: NextRequest): Promise<Response> {
  const session = await getSession()
  if (!session) return unauthorized("Confirm your email before joining.")
  if (!acceptsNewListings("foresight_community")) {
    return forbidden("The community directory is not taking new profiles.")
  }

  await ensureOwnedListing(session.profileId, session.email)
  const existing = getProfilesByEmail(session.email).find(
    (profile) => profile.challenge_id === "foresight_community",
  )
  if (existing) {
    const res = ok({ profile: toPublicProfile(existing), already: true })
    await createSession(existing.id, session.email, res.cookies)
    return res
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return badRequest("Request body must be JSON.")
  }
  const input = parseCommunityInput(body)
  if (!input) return badRequest("Add your name, country, a short line, and at least one focus area.")
  if (input.website && !optionalUrl(input.website)) return badRequest("Website must be a full http or https link.")
  if (input.linkedin && !optionalUrl(input.linkedin)) return badRequest("LinkedIn must be a full http or https link.")

  let profile
  try {
    profile = saveProfile(
      {
        ...communityProfileDraft(
          { ...input, website: optionalUrl(input.website), linkedin: optionalUrl(input.linkedin) },
          session.email,
        ),
        slug: slugFor(input.name),
      },
      { isNew: true },
    )
  } catch (error) {
    if (error instanceof ZodError) return zodError(error)
    throw error
  }

  markClaimed(profile.id)
  try {
    await persistListing(profile)
  } catch (error) {
    console.error("[community] persist failed", { id: profile.id }, error)
    const res = unavailable(PERSIST_UNAVAILABLE_MESSAGE)
    await createSession(profile.id, session.email, res.cookies)
    return res
  }

  followOnAtlas(session.email)
  const res = ok({ profile: toPublicProfile(profile) }, { status: 201 })
  await createSession(profile.id, session.email, res.cookies)
  return res
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const session = await getSession()
  if (!session) return unauthorized()

  const id = req.nextUrl.searchParams.get("id")
  await ensureOwnedListing(id, session.email)
  const current = id ? getProfileById(id) : null
  if (!current || current.contact_email.toLowerCase() !== session.email.toLowerCase()) {
    return badRequest("No community profile to update.")
  }
  if (current.challenge_id !== "foresight_community") {
    return badRequest("That listing is not a community profile.")
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return badRequest("Request body must be JSON.")
  }
  const input = parseCommunityInput(body)
  if (!input) return badRequest("Add your name, country, a short line, and at least one focus area.")

  let profile
  try {
    profile = saveProfile({
      ...current,
      ...communityProfileDraft(
        { ...input, website: optionalUrl(input.website), linkedin: optionalUrl(input.linkedin) },
        session.email,
      ),
      id: current.id,
      slug: current.slug,
      created_at: current.created_at,
    })
  } catch (error) {
    if (error instanceof ZodError) return zodError(error)
    throw error
  }

  try {
    await persistListing(profile)
  } catch (error) {
    console.error("[community] persist update failed", { id: profile.id }, error)
    return unavailable(PERSIST_UNAVAILABLE_MESSAGE)
  }
  followOnAtlas(session.email)
  return ok({ profile: toPublicProfile(profile) })
}
