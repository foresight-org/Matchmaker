# Closed programmes, the community directory, and the Atlas

## Closed programmes

Founder & Funder Mixer and Recoding Medicine are closed. Each stays on the home page, faded, with its dates and the number of people who joined. The people and their contact details are visible only to someone who already has a listing in that programme, someone the operator has granted access, and the operator. The same rule covers the directory, profiles, matches, room boards (`/live-feed`, `/here`), and contact clicks. Nobody new can join.

A signed-in person who did not take part can ask for access from the programme page. The request goes to `ACCESS_REQUEST_EMAIL`, or to the privacy contact. The operator grants or declines it on `/admin`.

## The open programme

Anyone can create an account with a magic link and join Foresight community matchmaking. A profile has a name, country, a short description, and one or more of neurotech, nanotech, biotech, longevity, and space. People match when they share a focus area. An earlier listing in a closed programme stays, and keeps that directory open to its owner.

## The Atlas

[Foresight Atlas](https://atlas.foresight.org) is a separate app with its own data. The two are joined by the verified email address. This app calls the Atlas from its server with `ATLAS_LINK_SECRET`; the same value has to be set in both projects, and without it nothing about the Atlas appears here.

| When | What happens |
|------|--------------|
| Someone saves a listing | An Atlas account they already have is refreshed after the reply is sent. None is created |
| Someone deletes their last listing | An Atlas account they never opened is emptied. One they use is kept |
| Someone presses "Open the Atlas" | Their community account is created if needed and shown, as the card says, then opens directly if this browser opened a mailed sign-in link. Otherwise it stays private and the Atlas emails a link |
| The operator uses "Foresight Atlas" on `/admin` | Everyone is previewed, then given a private account, in batches of 50. No email is sent. It is safe to repeat |

Everyone arrives as a community account. A fellow, grantee, or team member already on the Atlas is left alone. If the same name is there under another email, nobody is added and the desk lists the pair for a person to check.

One mailbox becomes one person. The community profile is used when there is one, otherwise the latest listing. Everyone brought in by the import is private until they choose to be shown on the Atlas. Organisation contacts and hidden profiles stay private even when they open it. The contact email is the key and is not displayed. A link is sent only from a community profile that is open to introductions.

Focus areas map to Neurotechnology, Nanotechnology, Space, and Longevity Biotechnology, which covers both biotech and longevity.

The mapping is in `apps/web/lib/atlas/person.ts`. The Atlas side is described in its `docs/MATCHMAKER_LINK.md`.

## Privacy

- "Show my email" starts unticked on a new community profile.
- `/account` has a download of everything held about the signed-in person (`/api/v1/account/export`).
- The app runs in Frankfurt (`regions` in `apps/web/vercel.json`), next to its database.
- The notice promises that profiles from closed programmes are deleted by 16 October 2027. Nothing does that automatically yet.

## Going live

1. Deploy the Atlas, then this app, with the same `ATLAS_LINK_SECRET` in both.
2. Set `DEMO_SECRET` here if `/demo` is still needed. `ADMIN_SECRET` is already required.
3. Open `/admin`, preview the import, check the names it lists, then add everyone.
4. Open the Atlas from your own account.
5. Write to people. After step 3 their account is waiting, private, and nobody is shown until they choose to be.
