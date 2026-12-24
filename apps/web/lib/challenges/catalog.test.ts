import { describe, expect, it } from "vitest"
import {
  acceptsNewListings,
  listingOnDisplay,
  directoryHref,
  challengeBySlug,
  openChallenges,
  sessionUrl,
  programmeAutoNudge,
  challengeById,
} from "./catalog"
import {
  browseDirectoryPath,
  registerableChallengeIdOf,
  registerableChallengeIds,
  visibleChallenges,
  isChallengeVisible,
} from "./visibility"

describe("browseDirectoryPath", () => {
  it("sends a closed listing to the programme that is actually open", () => {
    expect(browseDirectoryPath("recoding_medicine")).toBe("/directory?challenge=foresight_community")
  })

  it("prefers an active desk cookie over the listing programme", () => {
    expect(browseDirectoryPath("recoding_medicine", null, "foresight_community")).toBe(
      "/directory?challenge=foresight_community",
    )
  })

  it("falls back when there is no listing yet", () => {
    expect(browseDirectoryPath(null)).toBe("/directory?challenge=foresight_community")
  })
})

describe("challengeBySlug", () => {
  it("finds AI Safety Berlin by slug", () => {
    expect(challengeBySlug("ai-safety-berlin")?.id).toBe("ai_safety_berlin")
  })

  it("finds the community directory by slug", () => {
    expect(challengeBySlug("community")?.id).toBe("foresight_community")
  })
})

describe("sessionUrl", () => {
  it("falls back to calendarUrl for sessions without a per-session URL", () => {
    const asb = challengeBySlug("ai-safety-berlin")!
    expect(sessionUrl(asb, "asb_coworking")).toBe("https://luma.com/AISafetyBerlin")
  })
})

describe("visibility", () => {
  it("Recoding Medicine stays visible as a closed archive", () => {
    expect(isChallengeVisible("recoding_medicine")).toBe(true)
    expect(challengeById("recoding_medicine").status).toBe("closed")
  })

  it("closes the Founder and Funder mixer", () => {
    expect(challengeById("vision_mixer").status).toBe("closed")
    expect(acceptsNewListings("vision_mixer")).toBe(false)
  })

  it("keeps a closed programme's listings off the directory", () => {
    expect(listingOnDisplay("recoding_medicine")).toBe(false)
    expect(listingOnDisplay("recoding_medicine", true)).toBe(true)
    expect(listingOnDisplay("vision_mixer")).toBe(false)
    expect(listingOnDisplay("foresight_community")).toBe(true)
  })

  it("keeps AI Safety Berlin off the desk entirely", () => {
    expect(isChallengeVisible("ai_safety_berlin")).toBe(false)
    expect(visibleChallenges().map((c) => c.id)).toEqual([
      "recoding_medicine",
      "vision_mixer",
      "foresight_community",
    ])
  })

  it("ignores a demo cookie for an unlisted programme", () => {
    const unlock = { programme: "ai_safety_berlin" as const, solo: true }
    expect(isChallengeVisible("ai_safety_berlin", unlock)).toBe(false)
    expect(isChallengeVisible("recoding_medicine", unlock)).toBe(true)
    expect(isChallengeVisible("vision_mixer", unlock)).toBe(true)
  })

  it("ignores unlock cookies when preview programmes are off", () => {
    const previous = process.env.NEXT_PUBLIC_PREVIEW_PROGRAMMES
    process.env.NEXT_PUBLIC_PREVIEW_PROGRAMMES = "off"
    try {
      const unlock = { programme: "ai_safety_berlin" as const, solo: true }
      expect(isChallengeVisible("recoding_medicine", unlock)).toBe(true)
      expect(isChallengeVisible("ai_safety_berlin", unlock)).toBe(false)
      expect(visibleChallenges(unlock).map((c) => c.id)).toEqual([
        "recoding_medicine",
        "vision_mixer",
        "foresight_community",
      ])
      expect(acceptsNewListings("recoding_medicine")).toBe(false)
    } finally {
      if (previous === undefined) delete process.env.NEXT_PUBLIC_PREVIEW_PROGRAMMES
      else process.env.NEXT_PUBLIC_PREVIEW_PROGRAMMES = previous
    }
  })
})

describe("acceptsNewListings", () => {
  it("blocks Recoding Medicine after close", () => {
    expect(acceptsNewListings("recoding_medicine")).toBe(false)
    expect(openChallenges().map((c) => c.id)).toEqual(["foresight_community"])
  })

  it("offers the community directory, and not a closed archive, on register", () => {
    expect(registerableChallengeIdOf("recoding_medicine")).toBe("foresight_community")
    expect(registerableChallengeIdOf("foresight_community")).toBe("foresight_community")
    expect(registerableChallengeIds()).toEqual(["foresight_community"])
  })

  it("offers a preview programme when it is visible and open", () => {
    expect(acceptsNewListings("ai_safety_berlin")).toBe(false)
  })
})

describe("programmeAutoNudge", () => {
  it("leaves Recoding Medicine off after the operator blast", () => {
    expect(programmeAutoNudge("recoding_medicine")).toBe(false)
    expect(challengeById("recoding_medicine").autoNudge).toBe(false)
  })

  it("mails AI Safety Berlin and any later programme that does not opt out", () => {
    expect(programmeAutoNudge("ai_safety_berlin")).toBe(true)
    expect(programmeAutoNudge("vision_mixer")).toBe(false)
    expect(programmeAutoNudge("foresight_community")).toBe(false)
  })
})
