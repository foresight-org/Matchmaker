import { COMMUNITY_FOCUS, type CommunityFocus } from "@rmm/schema"
import type { Profile } from "@rmm/schema"

/**
 * A community listing is an individual profile with the medical fields set
 * to neutral defaults. The form only asks for the basic account: name,
 * country, a line about the work, focus areas, and how to be reached.
 */

export interface CommunityProfileInput {
  name: string
  affiliation?: string
  country: string
  oneLiner: string
  summary: string
  focusAreas: CommunityFocus[]
  lookingFor: Array<"collaborators" | "introductions" | "not_looking" | "other">
  lookingForOther?: string
  website?: string
  linkedin?: string
  openToIntros: boolean
}

const FOCUS = new Set<string>(COMMUNITY_FOCUS)

export function parseCommunityInput(body: unknown): CommunityProfileInput | null {
  if (!body || typeof body !== "object") return null
  const record = body as Record<string, unknown>
  const name = typeof record.name === "string" ? record.name.trim() : ""
  const country = typeof record.country === "string" ? record.country.trim().toUpperCase() : ""
  const oneLiner = typeof record.one_liner === "string" ? record.one_liner.trim() : ""
  const summary = typeof record.summary === "string" ? record.summary.trim() : ""
  if (!name || name.length > 160) return null
  if (!/^[A-Z]{2}$/.test(country)) return null
  if (!oneLiner || oneLiner.length > 140) return null
  if (summary.length > 600) return null

  const focusAreas = Array.isArray(record.focus_areas)
    ? record.focus_areas.filter((area): area is CommunityFocus => typeof area === "string" && FOCUS.has(area))
    : []
  if (focusAreas.length === 0) return null

  const looking: CommunityProfileInput["lookingFor"] = Array.isArray(record.looking_for)
    ? record.looking_for.filter(
        (item): item is CommunityProfileInput["lookingFor"][number] =>
          item === "collaborators" || item === "introductions" || item === "not_looking" || item === "other",
      )
    : ["collaborators"]

  return {
    name,
    affiliation: typeof record.affiliation === "string" ? record.affiliation.trim().slice(0, 200) : undefined,
    country,
    oneLiner,
    summary: summary || oneLiner,
    focusAreas: [...new Set(focusAreas)],
    lookingFor: looking.length > 0 ? looking : ["collaborators"],
    lookingForOther:
      typeof record.looking_for_other === "string" ? record.looking_for_other.trim().slice(0, 200) : undefined,
    website: typeof record.website === "string" ? record.website.trim() : undefined,
    linkedin: typeof record.linkedin === "string" ? record.linkedin.trim() : undefined,
    // Showing an email is a yes the person gives, never one we assume.
    openToIntros: record.open_to_intros === true,
  }
}

/** Fill the stored individual shape from the basic community form. */
export function communityProfileDraft(
  input: CommunityProfileInput,
  email: string,
): Omit<Extract<Profile, { kind: "individual" }>, "id" | "slug" | "eligible_hq" | "completeness" | "created_at" | "updated_at"> {
  return {
    kind: "individual",
    challenge_id: "foresight_community",
    org_name: input.name,
    org_type: "individual",
    country: input.country,
    partner_only: false,
    one_liner: input.oneLiner,
    summary: input.summary,
    website: input.website || undefined,
    linkedin: input.linkedin || undefined,
    languages: [],
    looking_for: input.lookingFor,
    looking_for_other: input.lookingForOther,
    focus_areas: input.focusAreas,
    application_status: "not_applying",
    parallel_public_funding: "no",
    attending: [],
    open_to_intros: input.openToIntros,
    visibility: "authenticated_only",
    contact_name: input.name,
    contact_email: email,
    contact_role: input.affiliation,
    affiliation: input.affiliation,
    methods: [],
    application_target: [],
    domain_expertise: [],
    clinical_partner: "not_needed",
    regulatory_experience: [],
    compute: "unsure",
    privacy_capability: [],
    team_size: "1",
    track_record: [],
    data_needs: {
      modality: [],
      disease_area: [],
      linkage_required: [],
      standards_preferred: [],
    },
  }
}

/** Basic fields already on an older listing, for the join form. */
export function basicFieldsFromListing(profile: Profile): {
  name: string
  affiliation: string
  country: string
  oneLiner: string
  summary: string
  website: string
  linkedin: string
} {
  return {
    name: profile.contact_name || profile.org_name,
    affiliation: profile.kind === "individual" ? (profile.affiliation ?? "") : profile.org_name,
    country: profile.country,
    oneLiner: profile.one_liner,
    summary: profile.summary,
    website: profile.website ?? "",
    linkedin: profile.linkedin ?? "",
  }
}

