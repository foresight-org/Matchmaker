import { afterEach, describe, expect, it, vi } from "vitest"
import { verifyAdminSecret } from "@/lib/auth/admin"

afterEach(() => vi.unstubAllEnvs())

describe("verifyAdminSecret", () => {
  it("has a local default that production refuses", () => {
    vi.stubEnv("ADMIN_SECRET", "")
    expect(verifyAdminSecret("local-admin")).toBe(true)
    vi.stubEnv("NODE_ENV", "production")
    expect(verifyAdminSecret("local-admin")).toBe(false)
    expect(verifyAdminSecret("")).toBe(false)
  })

  it("accepts only the configured secret, with stray spaces forgiven", () => {
    vi.stubEnv("ADMIN_SECRET", "rotated-secret")
    expect(verifyAdminSecret("  rotated-secret  ")).toBe(true)
    expect(verifyAdminSecret("local-admin")).toBe(false)
    expect(verifyAdminSecret("FSRM")).toBe(false)
  })
})
