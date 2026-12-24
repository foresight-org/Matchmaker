import { challengeById, challengeIdOf } from "./catalog"
import { getProfilesByEmail } from "@/lib/db/profiles"
import { hasAccessGrant, hydrateAccess } from "@/lib/db/access"
import { isAdmin } from "@/lib/auth/admin"

/**
 * Who may see the people in a programme.
 *
 * An open programme is visible to any signed-in member. A closed programme
 * stays visible to the people who joined it while it was open — that is,
 * anyone who already has a listing there — and to anyone the operator has
 * granted access. Signing in is not enough.
 */
export async function canViewProgrammeRoster(
  challengeId: string | null | undefined,
  email: string | null | undefined,
): Promise<boolean> {
  const challenge = challengeById(challengeId)
  if (challenge.status !== "closed") return true
  if (await isAdmin()) return true
  if (!email) return false

  const joined = getProfilesByEmail(email).some(
    (profile) => challengeIdOf(profile.challenge_id) === challenge.id,
  )
  if (joined) return true

  await hydrateAccess()
  return hasAccessGrant(email, challenge.id)
}
