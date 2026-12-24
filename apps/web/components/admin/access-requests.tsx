"use client"

import { useState } from "react"
import type { AccessRequest } from "@/lib/db/access"

/**
 * Operator list of closed-programme access requests.
 * Grant opens the roster for that email. Decline leaves it closed.
 */
export function AccessRequestList({ initial }: { initial: AccessRequest[] }) {
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)

  async function decide(id: string, decision: "granted" | "declined") {
    setBusy(id)
    const response = await fetch("/api/admin/access-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, decision }),
    })
    setBusy(null)
    if (!response.ok) return
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status: decision } : row)))
  }

  if (rows.length === 0) {
    return <p className="px-3 py-3 text-sm text-ink-soft">No access requests.</p>
  }

  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id} className="border-b border-rule px-3 py-3 last:border-0">
          <p className="font-semibold">
            {row.name} · {row.email}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {row.challengeId} · {row.status}
          </p>
          <p className="mt-2 text-sm leading-relaxed">{row.message}</p>
          {row.status === "pending" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy === row.id}
                onClick={() => decide(row.id, "granted")}
                className="min-h-10 border border-ink bg-mark px-3 text-sm font-semibold uppercase tracking-wide text-mark-ink"
              >
                Grant
              </button>
              <button
                type="button"
                disabled={busy === row.id}
                onClick={() => decide(row.id, "declined")}
                className="min-h-10 border border-ink px-3 text-sm font-semibold uppercase tracking-wide"
              >
                Decline
              </button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
