import type { Profile } from "@rmm/schema"
import type { AccessRequest } from "@/lib/db/access"
import type { listEvents } from "@/lib/db/events"

/**
 * Everything kept here about one mailbox, in one file its owner can read,
 * keep, or take somewhere else (GDPR Art. 15 and 20).
 *
 * Other people appear only as the fact that something happened. Their names
 * and addresses are theirs, so they are left out.
 */
export interface AccountExport {
  exported_at: string
  controller: string
  email: string
  profiles: Profile[]
  programme_emails: boolean
  access_requests: Array<Pick<AccessRequest, "challengeId" | "status" | "createdAt">>
  activity: Array<{ type: string; at: string }>
}

export function accountExport(input: {
  email: string
  profiles: Profile[]
  mailOptedOut: boolean
  accessRequests: readonly AccessRequest[]
  events: ReturnType<typeof listEvents>
}): AccountExport {
  const email = input.email.toLowerCase()
  const own = new Set(input.profiles.map((profile) => profile.id))
  return {
    exported_at: new Date().toISOString(),
    controller: "Foresight Institute, https://foresight.org",
    email,
    profiles: input.profiles,
    programme_emails: !input.mailOptedOut,
    access_requests: input.accessRequests
      .filter((request) => request.email.toLowerCase() === email)
      .map(({ challengeId, status, createdAt }) => ({ challengeId, status, createdAt })),
    activity: input.events
      .filter((event) => event.actorId !== null && own.has(event.actorId))
      .map((event) => ({ type: event.type, at: event.createdAt })),
  }
}
