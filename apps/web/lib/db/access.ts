import { and, desc, eq } from "drizzle-orm"
import { getDb } from "./client"
import { accessGrants, accessRequests } from "./schema"
import { durableEnabled, getDurableStore } from "./durable-store"

/**
 * Closed-programme access.
 *
 * SQLite is the working copy on this instance. When durable storage is on,
 * each request and grant is also written to the shared key-value store so a
 * cold isolate still knows who asked and who was allowed in.
 */

export type AccessStatus = "pending" | "granted" | "declined"

export interface AccessRequest {
  id: string
  email: string
  name: string
  challengeId: string
  message: string
  status: AccessStatus
  createdAt: string
  decidedAt: string | null
}

const REQUEST_PREFIX = "matchmaker/access-requests/"
const GRANT_PREFIX = "matchmaker/access-grants/"

function requestKey(id: string): string {
  return `${REQUEST_PREFIX}${id}.json`
}

function grantKey(challengeId: string, email: string): string {
  return `${GRANT_PREFIX}${challengeId}/${encodeURIComponent(email.toLowerCase())}.json`
}

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase()
}

function rowToRequest(row: typeof accessRequests.$inferSelect): AccessRequest {
  const status: AccessStatus =
    row.status === "granted" || row.status === "declined" ? row.status : "pending"
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    challengeId: row.challengeId,
    message: row.message,
    status,
    createdAt: row.createdAt,
    decidedAt: row.decidedAt,
  }
}

async function mirrorRequest(request: AccessRequest): Promise<void> {
  if (!durableEnabled()) return
  await getDurableStore().putJson(requestKey(request.id), JSON.stringify(request))
}

async function mirrorGrant(challengeId: string, email: string, grantedAt: string): Promise<void> {
  if (!durableEnabled()) return
  await getDurableStore().putJson(
    grantKey(challengeId, email),
    JSON.stringify({ email: normaliseEmail(email), challengeId, grantedAt }),
  )
}

/** Pull durable requests and grants into this instance. */
export async function hydrateAccess(): Promise<void> {
  if (!durableEnabled()) return
  const db = getDb()
  try {
    const requests = await getDurableStore().listRecords(REQUEST_PREFIX)
    for (const record of requests) {
      const value = record.value as Partial<AccessRequest>
      if (!value.id || !value.email || !value.challengeId || !value.name || !value.message) continue
      db.insert(accessRequests)
        .values({
          id: value.id,
          email: normaliseEmail(value.email),
          name: value.name,
          challengeId: value.challengeId,
          message: value.message,
          status: value.status ?? "pending",
          createdAt: value.createdAt ?? new Date().toISOString(),
          decidedAt: value.decidedAt ?? null,
        })
        .onConflictDoUpdate({
          target: accessRequests.id,
          set: {
            status: value.status ?? "pending",
            decidedAt: value.decidedAt ?? null,
          },
        })
        .run()
    }
    const grants = await getDurableStore().listRecords(GRANT_PREFIX)
    for (const record of grants) {
      const value = record.value as { email?: string; challengeId?: string; grantedAt?: string }
      if (!value.email || !value.challengeId) continue
      db.insert(accessGrants)
        .values({
          email: normaliseEmail(value.email),
          challengeId: value.challengeId,
          grantedAt: value.grantedAt ?? new Date().toISOString(),
        })
        .onConflictDoNothing()
        .run()
    }
  } catch (error) {
    console.error("[access] hydrate failed", error)
  }
}

export function pendingRequest(email: string, challengeId: string): AccessRequest | null {
  const row = getDb()
    .select()
    .from(accessRequests)
    .where(
      and(
        eq(accessRequests.email, normaliseEmail(email)),
        eq(accessRequests.challengeId, challengeId),
        eq(accessRequests.status, "pending"),
      ),
    )
    .get()
  return row ? rowToRequest(row) : null
}

export async function createAccessRequest(input: {
  email: string
  name: string
  challengeId: string
  message: string
}): Promise<AccessRequest> {
  const existing = pendingRequest(input.email, input.challengeId)
  if (existing) return existing

  const request: AccessRequest = {
    id: crypto.randomUUID(),
    email: normaliseEmail(input.email),
    name: input.name.trim(),
    challengeId: input.challengeId,
    message: input.message.trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
    decidedAt: null,
  }
  getDb().insert(accessRequests).values(request).run()
  await mirrorRequest(request)
  return request
}

export function listAccessRequests(): AccessRequest[] {
  return getDb()
    .select()
    .from(accessRequests)
    .orderBy(desc(accessRequests.createdAt))
    .all()
    .map(rowToRequest)
}

export function hasAccessGrant(email: string, challengeId: string): boolean {
  const row = getDb()
    .select()
    .from(accessGrants)
    .where(
      and(eq(accessGrants.email, normaliseEmail(email)), eq(accessGrants.challengeId, challengeId)),
    )
    .get()
  return Boolean(row)
}

export async function decideAccessRequest(
  id: string,
  decision: "granted" | "declined",
): Promise<AccessRequest | null> {
  const row = getDb().select().from(accessRequests).where(eq(accessRequests.id, id)).get()
  if (!row) return null
  const decidedAt = new Date().toISOString()
  getDb()
    .update(accessRequests)
    .set({ status: decision, decidedAt })
    .where(eq(accessRequests.id, id))
    .run()

  const updated = rowToRequest({ ...row, status: decision, decidedAt })
  await mirrorRequest(updated)

  if (decision === "granted") {
    getDb()
      .insert(accessGrants)
      .values({
        email: updated.email,
        challengeId: updated.challengeId,
        grantedAt: decidedAt,
      })
      .onConflictDoNothing()
      .run()
    await mirrorGrant(updated.challengeId, updated.email, decidedAt)
  }
  return updated
}
