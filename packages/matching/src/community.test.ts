import { describe, expect, it } from "vitest"
import type { Profile } from "@rmm/schema"
import { scoreCommunity } from "./community"

function person(id: string, focus: Profile["focus_areas"]): Profile {
  return {
    id,
    slug: id,
    kind: "individual",
    challenge_id: "foresight_community",
    org_name: id,
    org_type: "individual",
    country: "DE",
    eligible_hq: true,
    partner_only: false,
    one_liner: "Working on a focus area.",
    summary: "Working on a focus area.",
    languages: [],
    looking_for: ["collaborators"],
    focus_areas: focus,
    application_status: "not_applying",
    parallel_public_funding: "no",
    attending: [],
    open_to_intros: true,
    visibility: "authenticated_only",
    contact_name: id,
    contact_email: `${id}@example.invalid`,
    created_at: "2026-12-24T00:00:00.000Z",
    updated_at: "2026-12-24T00:00:00.000Z",
    completeness: 40,
    methods: [],
    application_target: [],
    domain_expertise: [],
    clinical_partner: "not_needed",
    regulatory_experience: [],
    compute: "unsure",
    privacy_capability: [],
    team_size: "1",
    track_record: [],
    data_needs: { modality: [], disease_area: [], linkage_required: [], standards_preferred: [] },
  }
}

describe("scoreCommunity", () => {
  it("ranks a shared focus above the shortlist cutoff", () => {
    const result = scoreCommunity(person("a", ["neurotech"]), person("b", ["neurotech", "space"]))
    expect(result.score).toBeGreaterThanOrEqual(35)
    expect(result.blockers).toEqual([])
  })

  it("does not match people with no shared focus", () => {
    const result = scoreCommunity(person("a", ["neurotech"]), person("b", ["space"]))
    expect(result.score).toBe(0)
    expect(result.blockers[0]?.key).toBe("no_shared_focus")
  })
})
