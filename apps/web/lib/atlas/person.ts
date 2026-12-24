import type { Profile } from "@rmm/schema"
import { isSyntheticContactEmail } from "@/lib/db/purge-core"
import { translate } from "@/lib/i18n"
import type { AtlasPerson } from "./client"

/**
 * One mailbox, however many listings, becomes one person on the Atlas.
 *
 * The community profile speaks for them when there is one, because that is
 * the one they wrote for the wider community. Otherwise the listing they
 * touched last does.
 *
 * An organisation's listing arrives private. Its contact name was never
 * shown here, so sending it over is not a reason to start.
 */

/** Atlas has one label for biology and ageing, so two of ours meet there. */
const ATLAS_FOCUS: Record<Profile["focus_areas"][number], string> = {
  neurotech: "Neurotechnology",
  nanotech: "Nanotechnology",
  biotech: "Longevity Biotechnology",
  longevity: "Longevity Biotechnology",
  space: "Space",
}

const countryNames = new Intl.DisplayNames(["en"], { type: "region" })

/** Mixer listings are people even when they are filed as a startup. */
function isPerson(profile: Profile): boolean {
  return profile.kind === "individual" || profile.challenge_id === "vision_mixer"
}

/** Mixer registrations never asked for a country. The stored one is a default. */
function countryOf(profile: Profile): string | undefined {
  return profile.challenge_id === "vision_mixer" ? undefined : countryNames.of(profile.country)
}

function lookingForOf(profile: Profile): string | undefined {
  const labels = profile.looking_for
    .filter((item) => item !== "not_looking" && item !== "other")
    .map((item) => translate("en", `enum.looking_for.${item}`))
  const own = profile.looking_for.includes("other") ? profile.looking_for_other?.trim() : undefined
  return [...labels, ...(own ? [own] : [])].join(", ") || undefined
}

function affiliationOf(profile: Profile): string | undefined {
  if (profile.kind === "individual") return profile.affiliation
  return isPerson(profile) ? undefined : profile.org_name
}

function newestFirst(a: Profile, b: Profile): number {
  return b.updated_at.localeCompare(a.updated_at)
}

export function atlasPerson(listings: readonly Profile[]): AtlasPerson | null {
  const [latest] = [...listings].sort(newestFirst)
  const community = listings.find((profile) => profile.challenge_id === "foresight_community")
  const profile = community ?? latest
  if (!profile) return null

  const person = isPerson(profile)
  return {
    email: profile.contact_email.toLowerCase(),
    fullName: person ? profile.org_name : profile.contact_name,
    affiliation: affiliationOf(profile),
    country: countryOf(profile),
    tagline: profile.one_liner,
    about: profile.summary === profile.one_liner ? undefined : profile.summary,
    lookingFor: lookingForOf(profile),
    // Links were given for one programme's directory, except on the community profile.
    profileUrl: community?.open_to_intros ? (community.linkedin ?? community.website) : undefined,
    focus: [...new Set(profile.focus_areas.map((area) => ATLAS_FOCUS[area]))],
    hidden: !person || profile.visibility === "hidden",
  }
}

/** Everyone, once each, in an order that holds still between batches. */
export function atlasPeople(profiles: readonly Profile[]): AtlasPerson[] {
  const byEmail = new Map<string, Profile[]>()
  for (const profile of profiles) {
    if (isSyntheticContactEmail(profile.contact_email)) continue
    const email = profile.contact_email.toLowerCase()
    byEmail.set(email, [...(byEmail.get(email) ?? []), profile])
  }
  return [...byEmail.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, listings]) => atlasPerson(listings))
    .filter((person): person is AtlasPerson => person !== null)
}
