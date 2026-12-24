import { beforeEach, describe, expect, it, vi } from "vitest"

process.env.DATABASE_PATH = ":memory:"
process.env.SESSION_SECRET = "test-session-secret-not-for-real-use"

const records = new Map<string, { usedAt: string | null; expiresAt: string }>()

vi.mock("@/lib/db/durable-store", () => ({
  durableEnabled: () => true,
  getDurableStore: () => ({
    async putJson(key: string, body: string) {
      records.set(key, JSON.parse(body) as { usedAt: string | null; expiresAt: string })
    },
    async getJson(key: string) {
      return records.get(key) ?? null
    },
    async takeUnused(key: string, usedAt: string) {
      const current = records.get(key)
      if (!current) return "missing"
      if (current.usedAt) return "used"
      records.set(key, { ...current, usedAt })
      return "taken"
    },
  }),
}))

const { consumeToken, issueToken } = await import("./tokens")

describe("durable magic links", () => {
  beforeEach(() => records.clear())

  it("accepts a link once", async () => {
    const token = await issueToken("ada@example.org")
    expect(await consumeToken(token)).toMatchObject({ ok: true, email: "ada@example.org" })
    expect(await consumeToken(token)).toEqual({ ok: false, error: "used" })
  })

  it("refuses a signed link that was never recorded", async () => {
    const token = await issueToken("ada@example.org")
    records.clear()
    expect(await consumeToken(token)).toEqual({ ok: false, error: "invalid" })
  })

  it("accepts only one of two simultaneous uses", async () => {
    const token = await issueToken("ada@example.org")
    const results = await Promise.all([consumeToken(token), consumeToken(token)])
    expect(results.filter((result) => result.ok)).toHaveLength(1)
    expect(results.filter((result) => !result.ok && result.error === "used")).toHaveLength(1)
  })
})
