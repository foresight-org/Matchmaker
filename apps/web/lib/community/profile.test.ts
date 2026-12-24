import { describe, expect, it } from "vitest"
import { parseCommunityInput } from "./profile"

const basics = { name: "Mira Example", country: "de", one_liner: "Sleep", focus_areas: ["space"] }

describe("parseCommunityInput", () => {
  it("shows an email only after a clear yes", () => {
    expect(parseCommunityInput(basics)?.openToIntros).toBe(false)
    expect(parseCommunityInput({ ...basics, open_to_intros: "yes" })?.openToIntros).toBe(false)
    expect(parseCommunityInput({ ...basics, open_to_intros: true })?.openToIntros).toBe(true)
  })
})
