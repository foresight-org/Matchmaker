"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { COMMUNITY_FOCUS, type CommunityFocus } from "@rmm/schema"
import { useT } from "@/lib/i18n/client"

/**
 * Basic community profile. The medical listing form is the wrong shape for
 * this directory, so this asks only for the fields the community match uses.
 */

const LOOKING = ["collaborators", "introductions", "not_looking"] as const

/** Codes Intl still names, but that are not current countries. */
const RETIRED_REGIONS = new Set(["AN", "BU", "CS", "DD", "DY", "FX", "HV", "NH", "RH", "SU", "TP", "VD", "YD", "YU", "ZR"])

function regionCodes(names: Intl.DisplayNames): string[] {
  const codes: string[] = []
  for (let a = 65; a <= 90; a++) {
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b)
      if (RETIRED_REGIONS.has(code)) continue
      const label = names.of(code)
      if (label && label !== code) codes.push(code)
    }
  }
  return codes.sort((left, right) => (names.of(left) ?? left).localeCompare(names.of(right) ?? right))
}

export function CommunityProfileForm({
  initial,
  profileId,
}: {
  initial?: {
    name: string
    affiliation: string
    country: string
    oneLiner: string
    summary: string
    website: string
    linkedin: string
    focusAreas?: string[]
    lookingFor?: string[]
    openToIntros?: boolean
  }
  profileId?: string
}) {
  const t = useT()
  const router = useRouter()
  const names = useMemo(() => new Intl.DisplayNames(["en"], { type: "region" }), [])
  const countries = useMemo(() => regionCodes(names), [names])

  const [name, setName] = useState(initial?.name ?? "")
  const [affiliation, setAffiliation] = useState(initial?.affiliation ?? "")
  const [country, setCountry] = useState(initial?.country ?? "")
  const [oneLiner, setOneLiner] = useState(initial?.oneLiner ?? "")
  const [summary, setSummary] = useState(initial?.summary ?? "")
  const [website, setWebsite] = useState(initial?.website ?? "")
  const [linkedin, setLinkedin] = useState(initial?.linkedin ?? "")
  const [focus, setFocus] = useState<CommunityFocus[]>(
    (initial?.focusAreas ?? []).filter((area): area is CommunityFocus =>
      (COMMUNITY_FOCUS as readonly string[]).includes(area),
    ),
  )
  const [looking, setLooking] = useState(initial?.lookingFor?.[0] ?? "collaborators")
  const [openToIntros, setOpenToIntros] = useState(initial?.openToIntros ?? true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function toggleFocus(area: CommunityFocus) {
    setFocus((current) => (current.includes(area) ? current.filter((item) => item !== area) : [...current, area]))
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      name,
      affiliation,
      country,
      one_liner: oneLiner,
      summary,
      website,
      linkedin,
      focus_areas: focus,
      looking_for: [looking],
      open_to_intros: openToIntros,
    }
    const response = await fetch(profileId ? `/api/v1/community-profile?id=${profileId}` : "/api/v1/community-profile", {
      method: profileId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    setSaving(false)
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null
      setError(body?.error ?? t("community.save_failed"))
      return
    }
    router.push(profileId ? "/me?saved=1" : "/me?created=1")
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 grid max-w-xl gap-4">
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.name")}
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.affiliation")}
        <input
          value={affiliation}
          onChange={(event) => setAffiliation(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.country")}
        <select
          required
          value={country}
          onChange={(event) => setCountry(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        >
          <option value="">{t("community.country_choose")}</option>
          {countries.map((code) => (
            <option key={code} value={code}>
              {names.of(code)}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.one_liner")}
        <input
          required
          maxLength={140}
          value={oneLiner}
          onChange={(event) => setOneLiner(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.summary")}
        <textarea
          maxLength={600}
          rows={4}
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          className="border border-ink bg-paper px-3 py-2 text-base font-normal normal-case tracking-normal"
        />
      </label>

      <fieldset>
        <legend className="text-sm font-semibold uppercase tracking-wide">{t("community.focus")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {COMMUNITY_FOCUS.map((area) => {
            const on = focus.includes(area)
            return (
              <button
                key={area}
                type="button"
                aria-pressed={on}
                onClick={() => toggleFocus(area)}
                className={`min-h-10 border px-3 text-sm font-semibold uppercase tracking-wide ${
                  on ? "border-ink bg-ink text-paper" : "border-rule-strong bg-paper"
                }`}
              >
                {t(`enum.focus.${area}`)}
              </button>
            )
          })}
        </div>
      </fieldset>

      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.looking")}
        <select
          value={looking}
          onChange={(event) => setLooking(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        >
          {LOOKING.map((item) => (
            <option key={item} value={item}>
              {t(`enum.looking_for.${item}`)}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.website")}
        <input
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold uppercase tracking-wide">
        {t("community.linkedin")}
        <input
          value={linkedin}
          onChange={(event) => setLinkedin(event.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 text-base font-normal normal-case tracking-normal"
        />
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={openToIntros}
          onChange={(event) => setOpenToIntros(event.target.checked)}
        />
        {t("community.open_to_intros")}
      </label>

      {error ? (
        <p role="alert" className="text-sm text-ink">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving || focus.length === 0}
        className="inline-flex min-h-12 items-center justify-center border border-ink bg-mark px-6 text-base font-semibold uppercase tracking-wide text-mark-ink hover:bg-ink hover:text-paper disabled:opacity-50"
      >
        {saving ? t("community.saving") : profileId ? t("community.save") : t("community.join")}
      </button>
    </form>
  )
}
