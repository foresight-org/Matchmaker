import { accountExport } from "@/lib/account/export"
import { getSession } from "@/lib/auth/session"
import { hydrateAccess, listAccessRequests } from "@/lib/db/access"
import { ensureOwnedListing, hydrateEvents } from "@/lib/db/durable"
import { listEvents } from "@/lib/db/events"
import { getProfilesByEmail } from "@/lib/db/profiles"
import { isMailOptedOut } from "@/lib/mail/optout-store"

export const dynamic = "force-dynamic"

/** GET /api/v1/account/export: the signed-in person's own data, as a file. */
export async function GET(): Promise<Response> {
  const session = await getSession()
  if (!session) return Response.json({ error: "Sign in to download your data." }, { status: 401 })

  await Promise.all([ensureOwnedListing(session.profileId, session.email), hydrateAccess(), hydrateEvents()])
  const body = accountExport({
    email: session.email,
    profiles: getProfilesByEmail(session.email),
    mailOptedOut: await isMailOptedOut(session.email),
    accessRequests: listAccessRequests(),
    events: listEvents(),
  })
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="foresight-matchmaking-data.json"',
      "cache-control": "private, no-store",
    },
  })
}
