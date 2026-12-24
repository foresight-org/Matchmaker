import type { Profile } from "@rmm/schema"
import { atlasLinked } from "@/lib/atlas/client"
import { atlasPerson } from "@/lib/atlas/person"
import { contactEmail } from "@/lib/contact"
import type { T } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const NOTICES = ["emailed", "review", "unavailable"] as const

/**
 * The way from a matchmaking profile to the Atlas.
 *
 * It says what other people will see there before the person decides to go,
 * and it is absent whenever the two apps are not linked.
 */
export function AtlasCard({
  listings,
  t,
  notice,
  className,
}: {
  listings: readonly Profile[]
  t: T
  notice?: string
  className?: string
}) {
  const person = atlasLinked() ? atlasPerson(listings) : null
  if (!person) return null
  const said = NOTICES.find((known) => known === notice)

  return (
    <section
      id="atlas"
      aria-labelledby="atlas-title"
      className={cn("scroll-mt-24 border-2 border-rule-strong bg-paper-shade p-5 sm:p-6", className)}
    >
      <h2 id="atlas-title" className="font-listing text-2xl font-bold uppercase leading-tight tracking-tight">
        {t("atlas.title")}
      </h2>
      <p className="mt-2 max-w-2xl leading-relaxed">{t("atlas.body")}</p>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
        {t(person.hidden ? "atlas.shown_private" : "atlas.shown")}
      </p>

      {said ? (
        <p role="status" className="mt-4 border border-ink bg-paper px-3 py-2 text-sm leading-relaxed">
          {t(`atlas.${said}`, { email: person.email, contact: contactEmail() })}
        </p>
      ) : null}

      <form action="/api/v1/atlas/open" method="post" className="mt-5">
        <button
          type="submit"
          className="inline-flex min-h-12 w-full items-center justify-center border border-ink bg-mark px-6 text-base font-semibold uppercase tracking-wide text-mark-ink hover:bg-ink hover:text-paper sm:w-auto"
        >
          {t("atlas.open")}
        </button>
      </form>
    </section>
  )
}
