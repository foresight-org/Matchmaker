"use client"

import { useState } from "react"
import { useT } from "@/lib/i18n/client"

/**
 * Ask the operator for access to a closed programme's people.
 * The request is stored and emailed. Nothing is revealed until it is granted.
 */
export function AccessRequestForm({
  challengeId,
  returnPath,
  signedIn,
  defaultName,
}: {
  challengeId: string
  returnPath: string
  signedIn: boolean
  defaultName?: string
}) {
  const t = useT()
  const [name, setName] = useState(defaultName ?? "")
  const [message, setMessage] = useState("")
  const [status, setStatus] = useState<"idle" | "saving" | "sent" | "error">("idle")

  if (!signedIn) {
    return (
      <p className="mt-3 text-sm leading-relaxed">
        <a href={`/signin?next=${encodeURIComponent(returnPath)}`} className="font-semibold underline underline-offset-2">
          {t("access.sign_in")}
        </a>
      </p>
    )
  }

  if (status === "sent") {
    return <p className="mt-3 text-sm leading-relaxed">{t("access.sent")}</p>
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setStatus("saving")
    const response = await fetch("/api/v1/access-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ challenge_id: challengeId, name, message }),
    })
    setStatus(response.ok ? "sent" : "error")
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 grid max-w-xl gap-3">
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("access.name")}
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("access.message")}
        <textarea
          required
          rows={4}
          maxLength={800}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="border border-ink bg-paper px-3 py-2 text-base font-normal normal-case tracking-normal"
        />
      </label>
      {status === "error" ? <p role="alert">{t("access.failed")}</p> : null}
      <button
        type="submit"
        disabled={status === "saving"}
        className="inline-flex min-h-11 items-center justify-center border border-ink bg-mark px-4 text-sm font-semibold uppercase tracking-wide text-mark-ink hover:bg-ink hover:text-paper"
      >
        {status === "saving" ? t("access.sending") : t("access.send")}
      </button>
    </form>
  )
}
