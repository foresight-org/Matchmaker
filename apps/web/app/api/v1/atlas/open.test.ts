import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

process.env.DATABASE_PATH = ":memory:"
process.env.SESSION_SECRET = "test-session-secret-not-for-real-use"

const cookieJar = new Map<string, string>()
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined),
    set: (name: string, value: string) => void cookieJar.set(name, value),
    delete: (name: string) => void cookieJar.delete(name),
  }),
}))

vi.mock("@/lib/db/durable", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/db/durable")>()),
  ensureOwnedListing: vi.fn(async () => null),
  hydrateListings: vi.fn(async () => {}),
  hydrateEvents: vi.fn(async () => {}),
}))

const { NextRequest } = await import("next/server")
const { createSession } = await import("@/lib/auth/session")
const { communityProfileDraft } = await import("@/lib/community/profile")
const { saveProfile } = await import("@/lib/db/profiles")
const { POST: open } = await import("@/app/api/v1/atlas/open/route")
const { POST: importPeople } = await import("@/app/api/admin/atlas/route")
const { GET: feed } = await import("@/app/api/v1/onsite/feed/route")

const EMAIL = "mira@example.org"
const atlas = vi.fn()
let profileId: string

beforeAll(() => {
  const draft = communityProfileDraft(
    { name: "Mira Example", country: "DE", oneLiner: "Sleep", summary: "Sleep", focusAreas: ["space"], lookingFor: ["collaborators"], openToIntros: true },
    EMAIL,
  )
  profileId = saveProfile({ ...draft, slug: "mira-example" }, { isNew: true }).id
})

beforeEach(() => {
  vi.stubEnv("ATLAS_LINK_SECRET", "a-shared-secret-of-enough-length-1234")
  vi.stubGlobal("fetch", atlas)
  atlas.mockResolvedValue(Response.json({ status: "open", url: "https://atlas.foresight.org/claim?token=t" }))
})

afterEach(() => {
  cookieJar.clear()
  atlas.mockReset()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const press = () => open(new NextRequest("http://localhost:3000/api/v1/atlas/open", { method: "POST" }))
const sent = () => JSON.parse(atlas.mock.calls[0]![1].body as string)

describe("POST /api/v1/atlas/open", () => {
  it("sends a stranger to sign in without calling the Atlas", async () => {
    expect((await press()).headers.get("location")).toContain("/signin")
    expect(atlas).not.toHaveBeenCalled()
  })

  it("vouches for the mailbox only when a mailed link was opened", async () => {
    await createSession(profileId, EMAIL, undefined, true)
    expect((await press()).headers.get("location")).toBe("https://atlas.foresight.org/claim?token=t")
    expect(sent()).toMatchObject({ action: "open", verified: true, person: { email: EMAIL } })

    atlas.mockClear()
    await createSession(profileId, EMAIL, undefined, false)
    await press()
    expect(sent().verified).toBe(false)
  })

  it("keeps the proof through a cookie rewrite, and never lends it to another address", async () => {
    await createSession(profileId, EMAIL, undefined, true)
    expect((await createSession(profileId, EMAIL)).verified).toBe(true)
    expect((await createSession(null, "other@example.org")).verified).toBeUndefined()
  })

  it("returns to the account page when the Atlas emails a link or fails", async () => {
    await createSession(profileId, EMAIL)
    atlas.mockResolvedValue(Response.json({ status: "emailed" }))
    expect((await press()).headers.get("location")).toContain("/account?atlas=emailed")
    atlas.mockRejectedValue(new Error("down"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect((await press()).headers.get("location")).toContain("/account?atlas=unavailable")
  })
})

describe("what stays closed", () => {
  it("refuses the import to anyone but the operator", async () => {
    await createSession(profileId, EMAIL, undefined, true)
    const res = await importPeople(new NextRequest("http://localhost:3000/api/admin/atlas", { method: "POST", body: "{}" }))
    expect(res.status).toBe(403)
    expect(atlas).not.toHaveBeenCalled()
  })

  it("takes down a closed programme's wall for people who were not there", async () => {
    const wall = () => feed(new NextRequest("http://localhost:3000/api/v1/onsite/feed?city=berkeley"))
    expect((await wall()).status).toBe(410)
    await createSession(profileId, EMAIL)
    expect((await wall()).status).toBe(410)
  })
})
