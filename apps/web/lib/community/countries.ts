/**
 * The country list for the community form.
 *
 * Node and the browser each carry their own country names, and the two do not
 * always agree. So the names are read once, on the server, and handed to the
 * form as data: what the page renders is what the browser keeps.
 */

export interface CountryChoice {
  code: string
  name: string
}

/** Codes Intl still names that nobody can live in: former states, unions and test regions. */
const NOT_COUNTRIES = new Set(
  "AN BU CS DD DY FX HV NH NT PZ QO QU RH SU TP UK VD XA XB YD YU ZR EU EZ UN ZZ".split(" "),
)

const LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index))

function readCountries(): CountryChoice[] {
  const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" })
  return LETTERS.flatMap((first) => LETTERS.map((second) => first + second))
    .filter((code) => !NOT_COUNTRIES.has(code))
    .flatMap((code) => {
      const name = names.of(code)
      return name ? [{ code, name }] : []
    })
    .sort((left, right) => left.name.localeCompare(right.name, "en"))
}

export const COMMUNITY_COUNTRIES: readonly CountryChoice[] = readCountries()
