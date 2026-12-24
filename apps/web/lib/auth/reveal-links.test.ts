import { afterEach, describe, expect, it, vi } from "vitest"
import { revealLinksAllowed } from "./mail"

afterEach(() => vi.unstubAllEnvs())

describe("revealLinksAllowed", () => {
  it("never shows a sign-in link on a live site that sends mail", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("RESEND_API_KEY", "re_test")
    vi.stubEnv("AUTH_REVEAL_LINKS", "true")
    expect(revealLinksAllowed()).toBe(false)
  })

  it("still shows one in development", () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("RESEND_API_KEY", "")
    vi.stubEnv("AUTH_REVEAL_LINKS", "")
    expect(revealLinksAllowed()).toBe(true)
  })
})
