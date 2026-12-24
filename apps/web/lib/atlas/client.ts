/**
 * The line to the Foresight Atlas.
 *
 * Two apps, two databases, one shared key: the email address a person has
 * verified. Calls go server to server with `ATLAS_LINK_SECRET`, which both
 * deployments hold and no browser ever sees. Without it the link is off and
 * nothing about the Atlas appears.
 */

const DEFAULT_ORIGIN = "https://atlas.foresight.org"
const MIN_SECRET_LENGTH = 32

/** What a community card on the Atlas is made from. */
export interface AtlasPerson {
  /** The shared key. Kept on the Atlas account and never displayed there. */
  email: string
  fullName: string
  affiliation?: string
  country?: string
  tagline?: string
  about?: string
  lookingFor?: string
  profileUrl?: string
  focus: string[]
  /** Hidden here, so the Atlas keeps them private whatever else happens. */
  hidden: boolean
}

export type AtlasStatus = "created" | "updated" | "filled" | "unchanged" | "inner" | "same_name" | "absent" | "invalid"

export interface AtlasSyncResult {
  dryRun: boolean
  counts: Record<AtlasStatus, number>
  results: Array<{ email: string; status: AtlasStatus; atlasId?: string; onAtlas?: string }>
}

export type AtlasOpenResult =
  | { status: "open" | "sign_in"; url: string }
  | { status: "emailed" | "review" }

function secret(): string | null {
  const value = process.env.ATLAS_LINK_SECRET?.trim() ?? ""
  return value.length >= MIN_SECRET_LENGTH ? value : null
}

function origin(): string {
  return (process.env.ATLAS_ORIGIN?.trim() || DEFAULT_ORIGIN).replace(/\/+$/, "")
}

export function atlasLinked(): boolean {
  return secret() !== null
}

async function call<Result>(action: string, body: object, timeoutMs: number): Promise<Result> {
  const key = secret()
  if (!key) throw new Error("ATLAS_LINK_SECRET is not set.")
  const response = await fetch(`${origin()}/api/member-matchmaker`, {
    method: "POST",
    cache: "no-store",
    // A redirect would replay the secret to wherever it points.
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ action, ...body }),
  })
  if (!response.ok) throw new Error(`Atlas answered ${response.status} to ${action}.`)
  return (await response.json()) as Result
}

/** New people arrive private. `knownOnly` refreshes accounts and never makes one. */
export function sendPeople(
  people: AtlasPerson[],
  opts: { dryRun?: boolean; knownOnly?: boolean } = {},
): Promise<AtlasSyncResult> {
  return call("sync", { people, dryRun: opts.dryRun === true, knownOnly: opts.knownOnly === true }, 45_000)
}

/** `verified` means this browser opened a link from the person's own inbox. */
export function openAtlas(person: AtlasPerson, verified: boolean): Promise<AtlasOpenResult> {
  return call("open", { person, verified }, 20_000)
}

export function removePerson(email: string): Promise<{ status: string }> {
  return call("remove", { email }, 20_000)
}
