import { after } from "next/server"
import { getProfilesByEmail } from "@/lib/db/profiles"
import { atlasLinked, removePerson, sendPeople } from "./client"
import { atlasPerson } from "./person"

/**
 * Keep the Atlas in step after someone saves or deletes a listing here.
 * Saving never makes an Atlas account. Asking to open the Atlas does.
 *
 * It runs once the reply has gone out. A slow or absent Atlas can never cost
 * a person the profile they just saved: the next save carries it, and so
 * does opening the Atlas from their account.
 */
export function followOnAtlas(email: string): void {
  if (!atlasLinked()) return
  after(async () => {
    try {
      const person = atlasPerson(getProfilesByEmail(email))
      if (person) await sendPeople([person], { knownOnly: true })
      else await removePerson(email)
    } catch (error) {
      console.error("[atlas] could not follow a profile change", error)
    }
  })
}
