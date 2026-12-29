# Migraine journal

A voice journal for tracking migraines. Talk each morning and night, or during an attack. The app turns the words into entries, shows trends, and builds a report for the doctor.

It runs in the browser with no server and no build step. Entries stay on the phone that made them, so no health data is ever in this repository.

## Files

- `index.html`: screens and styles
- `app.js`: check-in, trends, diary, doctor report, settings
- `core.js`: questions, speech parser, warning signs, statistics
- `sw.js`, `manifest.json`, `icon-*.png`, `icon.svg`: home-screen install and offline use
- `tests/core.test.js`: tests for the parser, warnings and statistics

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000 in Chrome. Voice needs `localhost` or an `https` address.

## Test it

    node tests/core.test.js

It should end with `ALL PASS`.

## Put it online

In Vercel, choose Add New, then Project, and import this repository. Leave every setting as it is.

Entries are tied to the web address. Before changing the address, save a backup in Settings and restore it at the new one.

## Limits

The journal finds patterns. It can't diagnose anything. It sometimes mishears, so check what it reads back. The emergency warnings only catch some phrases.
