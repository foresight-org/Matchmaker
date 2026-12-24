import { describe, expect, it } from "vitest"
import type { Profile } from "@rmm/schema"
import { communityProfileDraft } from "@/lib/community/profile"
import { accountExport } from "./export"

const mira = {
  ...communityProfileDraft(
    { name: "Mira Example", country: "DE", oneLiner: "Sleep", summary: "Sleep", focusAreas: ["space"], lookingFor: ["collaborators"], openToIntros: false },
    "mira@example.org",
  ),
  id: "mira",
} as unknown as Profile

const request = (email: string) =>
  ({ id: email, email, challengeId: "recoding_medicine", status: "pending", createdAt: "2026-12-01" }) as never
const event = (actorId: string | null) =>
  ({ actorId, type: "shortlist_viewed", createdAt: "2026-12-02", payload: '{"target":"bob@example.org"}' }) as never

describe("accountExport", () => {
  it("holds one person's data and nobody else's", () => {
    const data = accountExport({
      email: "Mira@Example.org",
      profiles: [mira],
      mailOptedOut: true,
      accessRequests: [request("mira@example.org"), request("bob@example.org")],
      events: [event("mira"), event("bob"), event(null)],
    })
    expect(data.profiles).toEqual([mira])
    expect(data.programme_emails).toBe(false)
    expect(data.access_requests).toHaveLength(1)
    expect(data.activity).toEqual([{ type: "shortlist_viewed", at: "2026-12-02" }])
    expect(JSON.stringify(data)).not.toContain("bob@example.org")
  })
})
