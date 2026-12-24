import { afterEach, beforeEach, expect, it, vi } from "vitest"

let work: Promise<void> | undefined
vi.mock("next/server", () => ({ after: (task: () => Promise<void>) => void (work = task()) }))
vi.mock("@/lib/db/profiles", () => ({ getProfilesByEmail: () => [{}] }))
vi.mock("./person", () => ({ atlasPerson: () => ({ email: "mira@example.org" }) }))

const { followOnAtlas } = await import("./sync")
const atlas = vi.fn(async (_url: string, _init: RequestInit) => Response.json({}))

beforeEach(() => {
  vi.stubEnv("ATLAS_LINK_SECRET", "a-shared-secret-of-enough-length-1234")
  vi.stubGlobal("fetch", atlas)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it("refreshes an Atlas account after a save, and never asks for a new one", async () => {
  followOnAtlas("mira@example.org")
  await work
  expect(JSON.parse(atlas.mock.calls[0]![1].body as string)).toMatchObject({ action: "sync", knownOnly: true })
})
