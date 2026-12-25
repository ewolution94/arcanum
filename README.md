# Arcanum

Send a password once. The secret is locked in the sender's browser, the key rides in the link's
fragment (the part after `#`, which browsers never send to a server), and the first open hands the
block over and deletes it in the same step. The server holds a locked block of bytes, a deadline and
nothing else.

Live at [arcanum.ewolution.cloud](https://arcanum.ewolution.cloud). Making a secret is behind
Cloudflare Access; opening one needs nothing at all — whoever holds the link, holds it.

## How a secret travels

1. **The browser makes the key.** 32 random bytes. If the sender adds a passphrase, PBKDF2
   (600 000 rounds, SHA-256) turns it into a second half; both halves go through HKDF-SHA256 into
   one AES-256-GCM key. The salt rides in the link too, so the server holds no part of either half.
2. **The browser locks the secret** and posts the block, the IV and a span (hour, day, week). It
   gets back an id and an owner token, and builds `…/s/<id>#k=<key>[.<salt>]` locally. Nothing in
   the app can send that link for anyone: the moment the server handled the whole link, it would be
   handling the key.
3. **The first open** runs `SELECT` then `UPDATE … SET blob = NULL` inside one immediate
   transaction, so of two readers racing exactly one gets the block. Everyone after that, and
   everyone past the deadline, gets the same `{ state: 'gone' }` — the page cannot be used to work
   out which happened.
   Only an answer that got lost can be asked for again: the page names itself (`reader`, random), and
   until it confirms (`/got`), a minute at most, the server keeps the block in memory for that name.
   It never goes back to the disk, and a restart forgets it.
   Afterwards the write-ahead log is emptied, so the block is off the disk too. The page calls a secret
   gone only when the server says so; a dropped line or a restart is asked again.
4. **The browser unlocks it.** A wrong passphrase is retried against the block already in that tab:
   the one copy left is on the open page, which is why it says not to close it.

What this does *not* protect against: we serve the JavaScript that does the locking, so a tampered
server could serve different JavaScript. The explainer in the app says so in those words. Every tool
of this kind sits in the same spot.

## Stack

Svelte 5 (runes) + Vite for the page, a dependency-free Node server with `node:sqlite` for the
blocks, [Folio](https://folio.ewolution.cloud) for the elements and tokens (vendored into
`vendor/ewo`). The look is "Siegel": paper, ink and a wax seal, light and dark, English and German.

```
src/lib/crypto.ts     seal / unseal, the fragment format, the password generator
src/lib/strings.ts    every string, en and de
server/store.mjs      the SQLite store: put, head, take (clearing), status, drop, sweep
server/api.mjs        the routes, the owner-token hashing, the rate limiter
server/server.mjs     static files, CSP, the Access guard, the sweep every 10 minutes
```

## Commands

```bash
npm install
npm run dev      # the page on :8110, the API in the same process
npm run check    # svelte-check
npm test         # unit tests: the store, the API, the crypto round trip
npm run build    # dist/
node ../folio/e2e/run.mjs arcanum   # Folio's shared browser checks and tests/e2e/app.mjs (local only)
npm run vendor   # re-vendor Folio (run `npm run vendor -- arcanum` in folio/ instead)
```

## Deploy

A push to `release` is the whole deploy: CI typechecks, tests, builds, smoke-tests the production
server, then publishes `ghcr.io/ewolution94/arcanum:latest`, and the shared Watchtower pulls it into
the NAS stack. The stack is `deploy/portainer-stack.yml` (port 8100, the `ewolution` network, the
`/data` volume).

Cloudflare Access guards the **whole host**, and a second "Arcanum icons" application lets the
reader's paths through: `/s/*`, `/api/s/*`, `/assets/*`, `/how`, `/healthz` and the static files at
the root (`boot.js`, `icon.svg`, `manifest.webmanifest`, `og.png`, `icons/*`, `favicon.svg`). It is
that way round on purpose: the owner meets the login on the page they came for, and a path nobody
remembered to open is a path nobody can reach without signing in. **A new file served from the root,
or a new route a reader needs, has to be added to that bypass** (`cloudflare.mjs bypass`), or
readers will meet a login instead of their secret. Owner-only routes must stay out of `/api/s/`,
which is why taking a secret back is `POST /api/withdraw`.

`ACCESS_TEAM` and `ACCESS_AUD` come from the stack's environment, never from git. Without both of
them the create side answers 503 rather than opening itself to the internet; `ARCANUM_OPEN=1`
is the deliberate way around that, for a laptop.

## What the server never sees

No IP address or user agent leaves the request handler — not into the database, the logs, an error
or a response. The rate limiter keys on a hash of the address with a salt that only exists in
memory, and forgets it when the process restarts. A secret's path is never logged either: the id is
a capability.
