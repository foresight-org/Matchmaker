import { NextRequest } from "next/server"
import { ok, badRequest, forbidden, notFound } from "@/lib/api/respond"
import { isAdmin } from "@/lib/auth/admin"
import { sendMail } from "@/lib/auth/mail"
import { challengeById } from "@/lib/challenges/catalog"
import { decideAccessRequest, hydrateAccess, listAccessRequests } from "@/lib/db/access"

export const dynamic = "force-dynamic"

/** GET lists requests. POST grants or declines one. Admin only. */
export async function GET(): Promise<Response> {
  if (!(await isAdmin())) return forbidden()
  await hydrateAccess()
  return ok({ requests: listAccessRequests() })
}

export async function POST(req: NextRequest): Promise<Response> {
  if (!(await isAdmin())) return forbidden()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return badRequest("Request body must be JSON.")
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const id = typeof record.id === "string" ? record.id : ""
  const decision = record.decision === "granted" || record.decision === "declined" ? record.decision : null
  if (!id || !decision) return badRequest("Choose grant or decline.")

  await hydrateAccess()
  const updated = await decideAccessRequest(id, decision)
  if (!updated) return notFound("No request with that id.")

  const programme = challengeById(updated.challengeId)
  await sendMail({
    to: updated.email,
    subject:
      decision === "granted"
        ? `Access granted: ${programme.slug}`
        : `Access request declined: ${programme.slug}`,
    text:
      decision === "granted"
        ? `You can now open the ${programme.slug} directory on Foresight Matchmaking after you sign in.`
        : `Your request to see the ${programme.slug} directory was not granted.`,
  })

  return ok({ request: updated })
}
