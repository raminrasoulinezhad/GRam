# Handover — 2026-12-09

State of GRam at **v1.10.42**, live on https://grambygram.netlify.app.

## Deploy freeze until 2027-01-01

Netlify charges about **15 credits per production deploy**, and the free plan has 300 credits a
month. Serving the ~4 users costs under 5 credits a month, so the deploys are the whole bill.
If credits run out the site is **paused**, not billed — the users lose the app until the month
resets.

- Until January: commit and tag locally (patch bumps), **do not push** unless something is
  broken for users.
- Check Netlify → Billing → Usage before any push.
- Rates quoted from memory; confirm on Netlify's pricing page.

## What shipped this session

| Version | Change |
|---|---|
| 1.10.39 | Hands-free backup to the user's **own** Dropbox |
| 1.10.40 | A blocked `localStorage` can no longer crash the app root |
| 1.10.41 | Green/red "last saved to Dropbox" status and a **Save now** button |
| 1.10.42 | Compact Profile page (About+Share merged, bullet-point backup card, two-row Look, birth date/height/weight in one row) |

## Dropbox backup — how it works

- Dropbox app: https://www.dropbox.com/developers/apps, **App folder** access, app key
  `m6xppoogt4q9phg` (public by design — PKCE, no secret; the secret never goes in the repo).
- Redirect URIs registered in the Dropbox console, which must match exactly:
  `https://grambygram.netlify.app/dropbox` and `http://localhost:8081/dropbox`.
  A new domain needs adding there or sign-in fails with "Invalid redirect_uri".
- Scopes: `files.content.write`, `files.content.read`, `files.metadata.read`.
- Code: `src/lib/dropbox.ts` (OAuth, upload, status), `src/ui/useDropboxBackup.ts` (root hook,
  uploads `gram-backup.json` 2 s after any change), `app/dropbox.tsx` (sign-in return page),
  `src/ui/DropboxBackup.tsx` (card section).
- The refresh token and last-save time live in `localStorage` (`gram-dropbox*`), **outside** the
  persisted store, so they never end up in an exported backup. No schema change.
- `netlify.toml` CSP `connect-src` allows `api.dropboxapi.com` and `content.dropboxapi.com`;
  remove those and uploads silently fail on the live site.
- Verified by Ramin on iPhone: sign-in returns to the home-screen app and connects.

## Open items

1. **Retry on open.** A failed save (offline) only retries on the next change, not when the app
   is reopened. Suggested fix: save on launch if the last save failed or is over a day old.
2. **Restore from Dropbox** inside the app is not built; today, save the file to Files and Import.
3. **Profile row on narrow phones.** Birth date, height and weight share one row; check on an
   iPhone SE/mini. If the date clips, shorten its format.
4. The "Saved 3m ago" text refreshes on re-render, not on a timer.

## Uncommitted work in the tree (deliberately)

The 3D exercise-avatar project — `experiments/`, `public/avatar3d/`, `src/avatar/`,
`src/ui/AvatarPane*.tsx`, `src/ui/TopBanner.tsx`, and edits to ~20 tracked files (Profile media
chips, safe-area banners, auto-backup and wake-lock fixes). It stays uncommitted until Ramin
decides the image series. The suite is green with it in the tree.

`experiments/avatar3d/tools/` (a 1.5 GB Blender install) is now in `.gitignore`, so an
accidental `git add -A` cannot sweep it in.

When committing anything else while that work is in the tree, stage only your own hunks, and
never commit a file that imports something uncommitted (see AGENTS.md, "A blank screen is a
crash while the route is loading").
