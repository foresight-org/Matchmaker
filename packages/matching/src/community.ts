import type { Profile } from "@rmm/schema"
import type { Blocker, Factor, ScoreResult } from "./types"

/**
 * Community matching.
 *
 * Two people in the open Foresight community directory are ranked by the
 * focus areas they share. A pair with no shared area is not a match. Looking
 * for collaborators, and being open to an introduction, add a smaller share
 * so a shared area is what actually puts someone on the shortlist.
 */

const FOCUS_WEIGHT = 70
const LOOKING_WEIGHT = 20
const INTRO_WEIGHT = 10

export function isCommunityProfile(profile: Profile): boolean {
  return profile.challenge_id === "foresight_community"
}

function focusesOf(profile: Profile): string[] {
  return [...new Set(profile.focus_areas ?? [])]
}

export function scoreCommunity(a: Profile, b: Profile): ScoreResult {
  const blockers: Blocker[] = []

  if (!isCommunityProfile(a) || !isCommunityProfile(b)) {
    blockers.push({
      key: "challenge_mismatch",
      severity: "hard",
      note: "These listings belong to different programmes.",
    })
    return { score: 0, factors: [], blockers }
  }

  if (a.visibility === "hidden" || b.visibility === "hidden") {
    blockers.push({
      key: "hidden",
      severity: "hard",
      note: "A hidden listing is not matched.",
    })
    return { score: 0, factors: [], blockers }
  }

  const left = focusesOf(a)
  const right = new Set(focusesOf(b))
  const shared = left.filter((area) => right.has(area))
  const union = new Set([...left, ...right]).size

  if (shared.length === 0 || union === 0) {
    blockers.push({
      key: "no_shared_focus",
      severity: "hard",
      note: "No shared focus area.",
    })
    return { score: 0, factors: [], blockers }
  }

  const focusEarned = Math.round((shared.length / union) * FOCUS_WEIGHT)
  const bothLooking =
    a.looking_for.includes("collaborators") && b.looking_for.includes("collaborators")
  const bothOpen = a.open_to_intros && b.open_to_intros

  const factors: Factor[] = [
    {
      key: "community_focus",
      weight: FOCUS_WEIGHT,
      earned: focusEarned,
      note: `Shared focus: ${shared.join(", ")}.`,
    },
    {
      key: "community_looking",
      weight: LOOKING_WEIGHT,
      earned: bothLooking ? LOOKING_WEIGHT : 0,
      note: bothLooking ? "Both are looking for collaborators." : "One side is not looking for collaborators.",
    },
    {
      key: "community_intros",
      weight: INTRO_WEIGHT,
      earned: bothOpen ? INTRO_WEIGHT : 0,
      note: bothOpen ? "Both are open to an introduction." : "One side has closed introductions.",
    },
  ]

  const score = Math.max(0, Math.min(100, factors.reduce((sum, factor) => sum + factor.earned, 0)))
  return { score, factors, blockers }
}
