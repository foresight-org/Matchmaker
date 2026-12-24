import Link from "next/link"
import { atlasLinked } from "@/lib/atlas/client"
import type { T } from "@/lib/i18n"

/**
 * The way on from a closed programme.
 *
 * Its own people stay private, but anyone may join the open community and
 * meet people on the Atlas. Absent while the two apps are not linked.
 */
export function ClosedProgrammeAtlas({ t, signedIn }: { t: T; signedIn: boolean }) {
  if (!atlasLinked()) return null
  return (
    <section className="mt-6 max-w-xl border-2 border-rule-strong bg-paper p-4 sm:p-5" aria-labelledby="closed-atlas-title">
      <h2 id="closed-atlas-title" className="font-listing text-xl font-bold uppercase">
        {t("access.atlas_title")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("access.atlas_body")}</p>
      <Link
        href={signedIn ? "/account#atlas" : "/register?challenge=foresight_community"}
        className="mt-4 inline-flex min-h-11 items-center border border-ink bg-mark px-4 text-sm font-semibold uppercase tracking-wide text-mark-ink hover:bg-ink hover:text-paper"
      >
        {t(signedIn ? "access.atlas_open" : "access.atlas_join")}
      </Link>
    </section>
  )
}
