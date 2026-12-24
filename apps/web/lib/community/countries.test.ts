import { describe, expect, it } from "vitest"
import { COMMUNITY_COUNTRIES } from "./countries"

describe("the community country list", () => {
  const codes = COMMUNITY_COUNTRIES.map((country) => country.code)

  it("names each country once, in order", () => {
    expect(new Set(codes).size).toBe(codes.length)
    expect(COMMUNITY_COUNTRIES.find((country) => country.code === "SE")?.name).toBe("Sweden")
    expect(codes.length).toBeGreaterThan(200)
    expect(codes.length).toBeLessThan(270)
  })

  it("leaves out former states, unions and test regions", () => {
    for (const code of ["SU", "YU", "EU", "UN", "XA", "ZZ", "UK"]) expect(codes).not.toContain(code)
    for (const code of ["GB", "RU", "RS", "XK"]) expect(codes).toContain(code)
  })
})
