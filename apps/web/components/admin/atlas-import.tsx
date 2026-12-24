"use client"

import { useState } from "react"

type Counts = Record<string, number>
interface Check {
  email: string
  name: string
  status: string
  onAtlas?: string
}
interface Batch {
  total: number
  counts: Counts
  check: Check[]
  next: number | null
}
interface Report {
  dryRun: boolean
  total: number
  counts: Counts
  check: Check[]
}

/** In the order an operator would ask about them. */
const LINES: Array<[key: string, preview: string, done: string]> = [
  ["created", "New community accounts, private", "Community accounts added, private"],
  ["updated", "Unopened accounts to refresh", "Unopened accounts refreshed"],
  ["filled", "Accounts in use, empty fields to fill", "Accounts in use, empty fields filled"],
  ["unchanged", "Already up to date", "Already up to date"],
  ["inner", "Fellows, grantees, and team, left alone", "Fellows, grantees, and team, left alone"],
  ["same_name", "Same name under another email", "Same name under another email, not added"],
  ["invalid", "Missing a name or a usable email", "Missing a name or a usable email, not added"],
]

/**
 * Bring everyone here into the Atlas community, after a look at what that
 * would do. No email is sent. The real run stays locked until a preview has
 * been read.
 */
export function AtlasImport() {
  const [report, setReport] = useState<Report | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(dryRun: boolean) {
    setError(null)
    setProgress(0)
    const sum: Report = { dryRun, total: 0, counts: {}, check: [] }
    try {
      for (let offset: number | null = 0; offset !== null; ) {
        const response = await fetch("/api/admin/atlas", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ dryRun, offset }),
        })
        const batch = (await response.json()) as Batch & { error?: string }
        if (!response.ok) throw new Error(batch.error)
        sum.total = batch.total
        sum.check.push(...batch.check)
        for (const [key, count] of Object.entries(batch.counts)) sum.counts[key] = (sum.counts[key] ?? 0) + count
        offset = batch.next
        setProgress(offset ?? batch.total)
      }
      setReport(sum)
    } catch (reason) {
      setReport(null)
      setError(reason instanceof Error && reason.message ? reason.message : "The import stopped. It is safe to run again.")
    } finally {
      setProgress(null)
    }
  }

  const busy = progress !== null
  return (
    <div className="px-3 py-3">
      <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">
        Prepares a community account on the Atlas for everyone with a profile here. Every new account is private:
        nobody on the Atlas sees it until that person opens the Atlas and chooses to be shown. No email is sent.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => run(true)}
          className="min-h-11 border border-ink px-4 text-sm font-semibold uppercase tracking-wide disabled:opacity-50"
        >
          Preview
        </button>
        <button
          type="button"
          disabled={busy || !report?.dryRun}
          onClick={() => run(false)}
          className="min-h-11 border border-ink bg-mark px-4 text-sm font-semibold uppercase tracking-wide text-mark-ink disabled:opacity-50"
        >
          Add to the Atlas
        </button>
        {busy ? <p role="status" className="tnum text-sm text-ink-soft">{progress} done</p> : null}
      </div>

      {error ? <p role="alert" className="mt-3 text-sm">{error}</p> : null}

      {report ? (
        <div role="status" className="mt-4">
          <p className="text-sm font-semibold">
            {report.dryRun ? "Preview. Nothing has been written." : "Done."} {report.total} people.
          </p>
          <dl className="mt-2 max-w-xl text-sm">
            {LINES.filter(([key]) => report.counts[key]).map(([key, preview, done]) => (
              <div key={key} className="flex justify-between gap-4 border-b border-rule py-1.5">
                <dt>{report.dryRun ? preview : done}</dt>
                <dd className="tnum font-semibold">{report.counts[key]}</dd>
              </div>
            ))}
          </dl>
          {report.check.length > 0 ? (
            <ul className="mt-3 grid gap-1 text-sm">
              {report.check.map((row) => (
                <li key={row.email} className="break-words">
                  <span className="font-semibold">{row.name || "No name"}</span> · {row.email}
                  {row.onAtlas ? ` · on the Atlas as ${row.onAtlas}` : ""}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
