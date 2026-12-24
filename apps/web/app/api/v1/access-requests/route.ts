import { NextRequest } from "next/server"
import { ok, badRequest, unauthorized } from "@/lib/api/respond"
import { getSession } from "@/lib/auth/session"
import { sendMail } from "@/lib/auth/mail"
import { challengeById, challengeIdOf } from "@/lib/challenges/catalog"
import { canViewProgrammeRoster } from "@/lib/challenges/membership"
import { createAccessRequest, hydrateAccess } from "@/lib/db/access"
import { ensureOwnedListing } from "@/lib/db/durable"

export const dynamic = "force-dynamic"

const OPERATOR_EMAIL = process.env.ACCESS_REQUEST_EMAIL?.trim() || process.env.PRIVACY_CONTACT_EMAIL?.trim() || "bradley@foresight.org"

/**
 * POST /api/v1/access-requests
 *
 * A signed-in person asks to see a closed programme. The operator gets the
 * email. The roster stays closed until the request is granted.
 */
export async function POST(req: NextRequest): Promise<Response> {
  const session = await getSession()
  if (!session) return unauthorized("Sign in before requesting access.")

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return badRequest("Request body must be JSON.")
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const challengeId = challengeIdOf(typeof record.challenge_id === "string" ? record.challenge_id : "")
  const challenge = challengeById(challengeId)
  if (challenge.status !== "closed") return badRequest("That programme is not closed.")

  const name = typeof record.name === "string" ? record.name.trim() : ""
  const message = typeof record.message === "string" ? record.message.trim() : ""
  if (!name || name.length > 160) return badRequest("Add your name.")
  if (!message || message.length > 800) return badRequest("Say why you want access.")

  await ensureOwnedListing(session.profileId, session.email)
  await hydrateAccess()
  if (await canViewProgrammeRoster(challengeId, session.email)) {
    return ok({ already: true })
  }

  const request = await createAccessRequest({
    email: session.email,
    name,
    challengeId,
    message,
  })

  const mail = await sendMail({
    to: OPERATOR_EMAIL,
    replyTo: session.email,
    subject: `Access request: ${challenge.slug}`,
    text: [
      `${name} (${session.email}) asked for access to ${challenge.slug}.`,
      "",
      message,
      "",
      "Grant or decline this on the matchmaker admin page.",
    ].join("\n"),
  })

  return ok({ request_id: request.id, emailed: mail.sent })
}
