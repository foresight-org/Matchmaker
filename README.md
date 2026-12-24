# Foresight Matchmaking

A directory where people in the Foresight community find collaborators. Live at [foresightmatchmaker.app](https://foresightmatchmaker.app).

![The Foresight Matchmaking home page](docs/images/home.png)

## What it does

- **One open directory.** Anyone can join Foresight community matchmaking with a short profile: name, country, focus areas, and a line about their work. People match when they share a focus area.
- **Closed programmes stay as archives.** Recoding Medicine and the Founder & Funder Mixer remain listed with their dates and how many people took part. Their people are visible to those who joined while the programme was open, to people granted access, and to the operator.
- **Contact is direct.** A signed-in member sees an email only when the profile is set to show it. On a community profile that starts off. Sending an introduction emails both people straight away, and that email includes both names, roles, and email addresses. The contact name and role stay off the directory.
- **Linked to the Atlas.** A member can open [Foresight Atlas](https://atlas.foresight.org) from their account. The account there starts private until they choose to be shown.
- **English, German, and French.**

![A closed programme, with its listing counts](docs/images/closed-programme.png)

## Run it locally

You need Node.js 20+ and pnpm.

```bash
pnpm install
pnpm db:seed      # synthetic demo profiles
pnpm dev          # http://localhost:3000
```

Without mail configured, sign-in links appear on screen. Sign in with any seed address, such as `a.voss@example.invalid`. In development, `/admin` opens with `local-admin` and `/demo` with `local-demo`.

```bash
pnpm test
pnpm typecheck
```

## How it is built

| Path | What lives there |
| --- | --- |
| `apps/web` | Next.js App Router app, the `/api/v1` routes, and SQLite through Drizzle |
| `packages/schema` | Profile schemas and the JSON Schema export |
| `packages/matching` | Deterministic matching rules |
| `seed/` | Fabricated demo data. No real person or organisation is in it |

Matching uses fixed rules, with no model in the path. Remmy, the optional profile helper, runs on Foresight's own servers and only fills in the form. Nothing is published until the person submits it.

`GET /api/v1/directory.json` is the machine-readable directory. It needs a signed-in session. It includes an email only when the profile is set to show it, and never a contact name or role. The full route list is in [`apps/web/public/openapi.json`](apps/web/public/openapi.json).

## Deploy

Production runs on Vercel from `main`. Storage, environment variables, and the Docker route for a Linux VM are in [`DEPLOY.md`](DEPLOY.md). Every variable is listed in [`.env.example`](.env.example).

The link to the Atlas needs the same `ATLAS_LINK_SECRET` in both apps. See [`docs/closed-programmes-and-atlas.md`](docs/closed-programmes-and-atlas.md).

## Privacy

Foresight Institute runs the directory. It collects only what people enter, uses no advertising trackers, and deletes a profile when its owner asks. Details are in [`PRIVACY.md`](PRIVACY.md) and on the [privacy page](https://foresightmatchmaker.app/privacy).
