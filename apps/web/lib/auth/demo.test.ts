import { afterEach, describe, expect, it, vi } from "vitest"
import { resolveDemoCity, resolveDemoEmail, verifyDemoSecret, DEMO_EMAIL } from "@/lib/auth/demo"

afterEach(() => vi.unstubAllEnvs())

describe("verifyDemoSecret", () => {
  it("has a local default that production refuses", () => {
    vi.stubEnv("DEMO_SECRET", "")
    expect(verifyDemoSecret("local-demo")).toBe(true)
    vi.stubEnv("NODE_ENV", "production")
    expect(verifyDemoSecret("local-demo")).toBe(false)
    expect(verifyDemoSecret("")).toBe(false)
  })

  it("accepts only the configured secret, with stray spaces forgiven", () => {
    vi.stubEnv("DEMO_SECRET", "rotated-secret")
    expect(verifyDemoSecret("  rotated-secret  ")).toBe(true)
    expect(verifyDemoSecret("local-demo")).toBe(false)
    expect(verifyDemoSecret("FSRM")).toBe(false)
  })
})

describe("resolveDemoEmail / resolveDemoCity", () => {
  it("defaults blank email to the operator demo account", () => {
    expect(resolveDemoEmail("")).toBe(DEMO_EMAIL)
    expect(resolveDemoEmail("  ")).toBe(DEMO_EMAIL)
    expect(resolveDemoEmail("Robin.Wilkening@opening.science")).toBe("robin.wilkening@opening.science")
  })

  it("only accepts known room cities", () => {
    expect(resolveDemoCity("")).toBeNull()
    expect(resolveDemoCity("paris")).toBe("paris")
    expect(resolveDemoCity("PARIS")).toBe("paris")
    expect(resolveDemoCity("lyon")).toBeNull()
  })
})
