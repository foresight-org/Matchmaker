import { describe, expect, it } from "vitest"

process.env.DATABASE_PATH = ":memory:"
process.env.SESSION_SECRET = "test-session-secret-not-for-real-use"

const { consumeToken, issueToken } = await import("./tokens")

describe("signed magic links", () => {
  it("round-trips an email with no listing", async () => {
    const token = await issueToken("ada@example.org")
    expect(token).toContain("~")
    expect(token).not.toContain(".")
    const result = await consumeToken(token)
    expect(result).toEqual({ ok: true, email: "ada@example.org", profileId: null, verified: true })
  })

  it("does not call the mailbox proven when the link was put on screen", async () => {
    const result = await consumeToken(await issueToken("ada@example.org", undefined, { shown: true }))
    expect(result).toMatchObject({ ok: true, verified: false })
  })

  it("refuses a second use on this instance", async () => {
    const token = await issueToken("ada@example.org", "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")
    const first = await consumeToken(` ${token} `)
    expect(first.ok).toBe(true)
    if (first.ok) {
      expect(first.email).toBe("ada@example.org")
      expect(first.profileId).toBe("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")
    }
    expect(await consumeToken(token)).toEqual({ ok: false, error: "used" })
  })

  it("rejects a forged payload", async () => {
    const token = await issueToken("ada@example.org")
    const [body] = token.split("~")
    expect(await consumeToken(`${body}~not-a-signature-value-pad`)).toEqual({ ok: false, error: "invalid" })
  })
})
