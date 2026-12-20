# SIA TV Mode

A public, responsive presentation site for SIA (Study Intelligence Assistant), a local-first UPSC study productivity platform. The site is static and can be hosted with GitHub Pages.

## What is shown

- Siddharth's approved public profile identity and avatar.
- SIA features, local architecture and product direction.
- A live India Standard Time clock, full-screen mode and automatic screen rotation.
- Public repositories and recent public GitHub events fetched directly from GitHub's unauthenticated API.
- An allowlisted aggregate study snapshot from `stats.json`.

The GitHub activity panel shows recent **public events**, not the complete contribution graph. The browser does not use a GitHub token and does not request private repository data.

## Public statistics schema

`stats.json` contains only:

- `schema_version`, `last_updated` (Asia/Kolkata) and `timezone`.
- `summary`: all-time and current-week study seconds, completed/total topics, completion percentage and streak days.
- `subjects`: approved subject labels and aggregate study seconds. Unrecognized labels are grouped as `Other`.
- `weekly_progress`: Monday start date and seven daily aggregate totals.

Individual study sessions, notes, activity IDs, exam settings, daily routine, database contents, backups and credentials are not published. The initial file intentionally contains no statistics; the local SIA publisher fills it after the next normal SIA startup.

## Publishing

The local SIA application reads its canonical activity ledger in read-only mode and uses the user's authenticated GitHub CLI to update only this repository's `stats.json`. Publishing runs in a background thread, is skipped when aggregate values have not changed, and cannot block local SIA startup. Internet or authentication failures do not expose credentials or study records.

GitHub Pages is served from the repository root. No build tool or frontend package installation is required.

## Privacy note

This repository and its contents are public. The profile/avatar, project details, GitHub public activity and the fields in `stats.json` are intentionally visible to anyone. Review the public snapshot schema before using the site.
