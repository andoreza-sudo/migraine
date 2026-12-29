# Migraine journal

A voice journal for tracking migraines. Talk each morning and night, or during an attack. The app turns the words into entries, shows trends, and builds a report for the doctor.

It runs in the browser with no build step. Saved entries stay on the phone that made them, so no health data is ever in this repository.

## Files

- `index.html`: screens and styles
- `app.js`: check-in, trends, diary, doctor report, settings
- `core.js`: questions, speech parser, warning signs, statistics
- `api/read.js`: optional smart reading. Sends the words of a check-in to Claude Haiku 5.5 and returns the answers. Stores nothing
- `sw.js`, `manifest.json`, `icon2-*.png`, `icon2.svg`: home-screen install and offline use
- `tests/core.test.js`: tests for the parser, warnings and statistics

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000 in Chrome. Voice needs `localhost` or an `https` address.

## Test it

    node tests/core.test.js
    node tests/read.test.js

Each should end with `ALL PASS`.

## Put it online

In Vercel, choose Add New, then Project, and import this repository. Leave every setting as it is.

## Turn on smart reading

1. In Vercel, open the project's Settings, then Environment Variables. Add `ANTHROPIC_API_KEY` and `JOURNAL_PASSCODE`.
2. Redeploy, since new variables only reach new deployments.
3. In the app, open Settings, enter the passcode under Smart reading and tap Turn on.

Without this, the app uses simple word matching on the phone.

## Changing the address

Entries are tied to the web address. Before changing the address, save a backup in Settings and restore it at the new one.

## Limits

The journal finds patterns. It can't diagnose anything. It sometimes mishears, so check what it reads back. The emergency warnings only catch some phrases.
