import { describe, expect, it } from "vitest"
import type { Profile } from "@rmm/schema"
import { communityProfileDraft } from "@/lib/community/profile"
import { atlasPeople, atlasPerson } from "./person"

function community(overrides: Partial<Profile> = {}): Profile {
  return {
    ...communityProfileDraft(
      {
        name: "Mira Example",
        affiliation: "Example Lab",
        country: "DE",
        oneLiner: "Sleep sensing",
        summary: "Wearable sensors for sleep.",
        focusAreas: ["biotech", "longevity", "space"],
        lookingFor: ["collaborators", "other"],
        lookingForOther: "A sleep clinic",
        linkedin: "https://www.linkedin.com/in/mira",
        openToIntros: true,
      },
      "mira@example.org",
    ),
    id: crypto.randomUUID(),
    slug: "mira-example",
    eligible_hq: true,
    completeness: 60,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    ...overrides,
  } as Profile
}

function hospital(overrides: Partial<Profile> = {}): Profile {
  return community({
    kind: "data_holder",
    challenge_id: "recoding_medicine",
    org_name: "Example Hospital",
    contact_name: "Private Contact",
    contact_email: "contact@example.org",
    datasets: [],
    focus_areas: [],
    updated_at: "2026-12-20T00:00:00.000Z",
    ...overrides,
  } as Partial<Profile>)
}

describe("atlasPerson", () => {
  it("carries a community profile over in Atlas words", () => {
    expect(atlasPerson([community()])).toEqual({
      email: "mira@example.org",
      fullName: "Mira Example",
      affiliation: "Example Lab",
      country: "Germany",
      tagline: "Sleep sensing",
      about: "Wearable sensors for sleep.",
      lookingFor: "Collaborators, A sleep clinic",
      profileUrl: "https://www.linkedin.com/in/mira",
      focus: ["Longevity Biotechnology", "Space"],
      hidden: false,
    })
  })

  it("lets the community profile speak before a newer programme listing", () => {
    expect(atlasPerson([hospital({ contact_email: "mira@example.org" }), community()])?.fullName).toBe("Mira Example")
  })

  it("keeps an organisation's contact private and sends no link", () => {
    const person = atlasPerson([hospital()])
    expect(person).toMatchObject({ fullName: "Private Contact", affiliation: "Example Hospital", hidden: true })
    expect(person?.profileUrl).toBeUndefined()
  })

  it("names the person on a mixer listing and leaves out the default country", () => {
    const person = atlasPerson([community({ challenge_id: "vision_mixer", country: "US", contact_name: "Someone Else" })])
    expect(person).toMatchObject({ fullName: "Mira Example", hidden: false })
    expect(person?.country).toBeUndefined()
    expect(person?.profileUrl).toBeUndefined()
  })

  it("respects a hidden profile and closed introductions", () => {
    expect(atlasPerson([community({ visibility: "hidden" })])?.hidden).toBe(true)
    expect(atlasPerson([community({ open_to_intros: false })])?.profileUrl).toBeUndefined()
  })
})

describe("atlasPeople", () => {
  it("counts one mailbox once and skips made-up seed contacts", () => {
    const people = atlasPeople([
      hospital({ contact_email: "MIRA@example.org" }),
      community(),
      hospital(),
      community({ contact_email: "seed@example.invalid" }),
    ])
    expect(people.map((person) => person.email)).toEqual(["contact@example.org", "mira@example.org"])
  })
})
