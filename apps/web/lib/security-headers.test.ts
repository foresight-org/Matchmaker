import { describe, expect, it } from "vitest"
import nextConfig from "../next.config.mjs"

describe("security headers", () => {
  it("refuses framing and asks browsers not to guess content types", async () => {
    const rules = await nextConfig.headers?.()
    const headers = Object.fromEntries((rules?.[0]?.headers ?? []).map((header) => [header.key, header.value]))
    expect(headers["X-Frame-Options"]).toBe("DENY")
    expect(headers["X-Content-Type-Options"]).toBe("nosniff")
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin")
    expect(headers["Permissions-Policy"]).toContain("camera=()")
  })
})
