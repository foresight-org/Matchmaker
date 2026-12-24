import { NextRequest } from "next/server"
import { badRequest, forbidden, ok, unavailable } from "@/lib/api/respond"
import { atlasLinked, sendPeople } from "@/lib/atlas/client"
import { atlasPeople } from "@/lib/atlas/person"
import { isAdmin } from "@/lib/auth/admin"
import { hydrateListings } from "@/lib/db/durable"
import { listProfiles } from "@/lib/db/profiles"

export const dynamic = "force-dynamic"
export const maxDuration = 60

const BATCH = 50

/**
 * POST /api/admin/atlas: bring one batch of people into the Atlas, or count
 * what would happen with `dryRun`. The desk calls again with `next` until it
 * is null. Running it twice changes nothing the second time.
 */
export async function POST(req: NextRequest): Promise<Response> {
  if (!(await isAdmin())) return forbidden()
  if (!atlasLinked()) return unavailable("ATLAS_LINK_SECRET is not set on this deployment.")

  const body = (await req.json().catch(() => null)) as { dryRun?: unknown; offset?: unknown } | null
  const offset = Number(body?.offset ?? 0)
  if (typeof body?.dryRun !== "boolean" || !Number.isInteger(offset) || offset < 0) {
    return badRequest("Send dryRun and a starting offset.")
  }

  await hydrateListings()
  const people = atlasPeople(listProfiles())
  const batch = people.slice(offset, offset + BATCH)
  if (batch.length === 0) return ok({ total: people.length, counts: {}, check: [], next: null })

  try {
    const { counts, results } = await sendPeople(batch, { dryRun: body.dryRun })
    const names = new Map(batch.map((person) => [person.email, person.fullName]))
    const check = results
      .filter((row) => row.status === "same_name" || row.status === "invalid")
      .map((row) => ({ ...row, name: names.get(row.email) ?? "" }))
    const next = offset + BATCH < people.length ? offset + BATCH : null
    return ok({ total: people.length, counts, check, next })
  } catch (error) {
    console.error("[atlas] import batch failed", { offset }, error)
    return unavailable("The Atlas did not take this batch. Nothing before it is lost, and it is safe to run again.")
  }
}
