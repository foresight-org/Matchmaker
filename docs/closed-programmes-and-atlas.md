# Closed programmes, the community directory, and Atlas

## What changed on the matchmaker

Founder & Funder Mixer and Recoding Medicine are closed. A closed programme stays on the home page, faded, with its dates and the number of people who joined. The people and their contact details are visible only to someone who already has a listing in that programme, or to someone the operator has granted access.

Anyone can create an account with a magic link. The open programme is Foresight community matchmaking. A basic profile records name, country, a short description, and one or more of: neurotech, nanotech, biotech, longevity, space. People are matched when they share a focus area.

A mailbox that already joined a closed programme can also join the community directory. The earlier listing stays, and it is what keeps that closed directory open to them.

## Access requests

A signed-in person who did not join a closed programme can send a request from the programme page. The request is emailed to `ACCESS_REQUEST_EMAIL`, or to the privacy contact, which defaults to bradley@foresight.org. The operator grants or declines it on `/admin`. Granting lets that email see the closed directory. It does not add them to the list of people who joined.

## Atlas

The matchmaker and Atlas do not share a login. Both can send mail through the same Resend domain, but Atlas signs people in with its own roster and password. A matchmaker magic link does not open Atlas.

The next step, not done in this change:

1. Treat email as the shared key.
2. When someone saves a community profile, create or update an Atlas community row for that email, without touching an existing password hash.
3. Map matchmaker focus areas onto Atlas labels: Neurotechnology, Nanotechnology, Longevity Biotechnology, Space. Biotech and longevity both map to Longevity Biotechnology unless Atlas adds a separate biotech label.
4. After that sync is live, write to people who have used the matchmaker and tell them they can continue on Atlas. Do not send that note before the Atlas side can receive them.

## Notification

Do not mail the existing matchmaker list until the closed directories are confirmed live and the Atlas sync exists. The note should say the earlier programmes are closed, their own listing is still there, the community directory is open, and Atlas is where the wider community conversation continues.
