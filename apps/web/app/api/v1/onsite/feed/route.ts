import { NextRequest } from "next/server"
import { ok, badRequest, gone } from "@/lib/api/respond"
import { getSession } from "@/lib/auth/session"
import { canViewProgrammeRoster } from "@/lib/challenges/membership"
import { getT } from "@/lib/i18n/server"
import { hydrateEvents, hydrateListings } from "@/lib/db/durable"
import { listEvents } from "@/lib/db/events"
import { listProfiles } from "@/lib/db/profiles"
import { isOnsiteCitySlug, liveFeedCity, onsiteCity } from "@/lib/onsite/cities"
import { buildOnsiteFeed } from "@/lib/onsite/feed"

export const dynamic = "force-dynamic"

/**
 * GET /api/v1/onsite/feed?city=berlin — projector payload.
 * Public on purpose: the room screen has no session. Cards never include
 * emails or other private fields. Once the programme closes, the wall comes
 * down for everyone who was not part of it.
 */
export async function GET(req: NextRequest): Promise<Response> {
  const raw = req.nextUrl.searchParams.get("city")
  const city = isOnsiteCitySlug(raw) ? raw : liveFeedCity()
  if (raw && !isOnsiteCitySlug(raw)) return badRequest("Unknown room.")

  const { t } = await getT()
  // Hobby-friendly: listings stay on the normal 60s debounce (heavy pull).
  // Events refresh at most about twice a minute so a check-in reaches every
  // isolate without re-downloading the whole corpus on each 8s poll.
  await Promise.all([hydrateListings({ maxStaleMs: 20_000 }), hydrateEvents({ maxStaleMs: 15_000 })])
  if (!(await canViewProgrammeRoster(onsiteCity(city)?.challengeId, (await getSession())?.email))) {
    return gone("This room has closed.")
  }
  return ok(buildOnsiteFeed(city, listProfiles(), listEvents(), t))
}
