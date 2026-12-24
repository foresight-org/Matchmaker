import Link from "next/link"
import type { ChallengeDef } from "@/lib/challenges/catalog"
import type { T } from "@/lib/i18n"

/** What a room's QR code opens once its programme has closed. */
export function ClosedRoom({ challenge, t }: { challenge: ChallengeDef; t: T }) {
  const button = "inline-flex min-h-12 items-center justify-center border border-ink px-5 text-sm font-semibold uppercase tracking-wide"
  return (
    <>
      <p className="mt-8 text-lg leading-relaxed">{t("onsite.closed_lead")}</p>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{t("onsite.closed_body")}</p>
      <div className="mt-6 grid gap-3">
        <Link
          href="/register?challenge=foresight_community"
          className={`${button} bg-mark text-mark-ink hover:bg-ink hover:text-paper`}
        >
          {t("community.join")}
        </Link>
        <Link href={`/challenges/${challenge.slug}`} className={`${button} hover:bg-paper-shade`}>
          {t(`challenge.${challenge.id}.name`)}
        </Link>
      </div>
    </>
  )
}
