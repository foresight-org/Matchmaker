import { getProfilesByEmail } from "@/lib/db/profiles"
import { COMMUNITY_COUNTRIES } from "@/lib/community/countries"
import { basicFieldsFromListing } from "@/lib/community/profile"
import { CommunityProfileForm } from "@/components/community-profile-form"

/**
 * Join form for the community directory. If this mailbox already has a
 * listing from an earlier programme, the basic fields are filled from it.
 */
export function CommunityJoin({ sessionEmail }: { sessionEmail: string }) {
  const previous = getProfilesByEmail(sessionEmail).find(
    (profile) => profile.challenge_id !== "foresight_community",
  )
  const initial = previous ? basicFieldsFromListing(previous) : undefined
  return <CommunityProfileForm countries={COMMUNITY_COUNTRIES} initial={initial} />
}
