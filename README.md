# LifeOS — Daily Command Center

A premium, dark-glassmorphism productivity app: daily routine with countdown
timers, a five-prayer tracker, permanent daily history, streaks, achievements,
rich analytics, multi-user accounts with cloud sync, and Excel export.

## Stack
React 18 · Vite · Tailwind CSS · React Router · Firebase Authentication ·
Cloud Firestore (with offline persistence) · SheetJS (xlsx) · React Icons ·
hand-built SVG charts (no external chart library to break)

## Getting started

```bash
npm install
npm run dev              # local dev server
npm run build              # production build -> dist/
npm run build:singlefile   # single self-contained HTML file -> dist-single/
npm run preview            # preview the production build
```

## Connect your Firebase project

1. [Firebase console](https://console.firebase.google.com) → create a project.
2. **Authentication → Sign-in method** → enable **Email/Password** (and
   **Google**, if you want that button to work).
3. **Firestore Database** → create a database.
4. **Project settings → General → Your apps** → add a Web app → copy the
   `firebaseConfig` values into a `.env` file (`cp .env.example .env`).
5. Publish `firestore.rules` (paste into **Firestore Database → Rules**, or
   `firebase deploy --only firestore:rules`).
6. (Optional) **Authentication → Templates → Password reset** → point the
   action URL at your deployed app's `/#/reset-password`.

Restart `npm run dev` after editing `.env`.

## Data architecture — why yesterday's data is now permanent

This was the core bug fixed in this pass. The previous version stored every
day inside **one Firestore document** — a single `days` field holding a JS
object keyed by date. Any change (even to just today) rewrote that entire
field. On a cold load — new device, cleared cache, a slow connection — the
app could construct "today" against locally-empty state and write it back
*before* the real history had finished loading, wiping out every prior date
in that single write.

The fix is structural, not a patch:

```
users/{uid}                          → profile doc (name, email, photo)
users/{uid}/meta/config              → ONE small doc: tasks, settings,
                                         active timer, unlocked achievements
users/{uid}/dailyRecords/{YYYY-MM-DD} → ONE Firestore document PER CALENDAR DAY
```

Every read/write for history is scoped to a single date's document. Writing
today's record can never touch, merge over, or delete any other date — the
overwrite bug is now impossible by construction, not just unlikely.

On top of that:
- `src/lib/storage.js` is the **only** file that talks to Firestore.
- `src/store/LifeOSContext.jsx` funnels every daily mutation through one
  function, `updateDay(date, updater)`, which always writes exactly one
  date's document.
- The whole `dailyRecords` collection is subscribed live (`onSnapshot`), so
  a second device sees new days appear automatically.
- The app blocks interaction behind a "Loading your data…" gate until the
  very first sync from Firestore completes, so it's structurally impossible
  to create "today" locally before confirming what already exists remotely.
- Firestore's **persistent local cache** (enabled in `lib/firebase.js`)
  handles offline writes automatically — they're queued on-device and
  flushed the moment connectivity returns. The TopBar shows a live
  Data synced / Saving… / Offline indicator with a last-saved timestamp.
- A day's `durationMin` per task is **snapshotted at creation time** and
  never re-synced from later edits to the live task list — editing today's
  Python duration never changes what August 18th shows it was.
- Category streaks (Python, Trading, AI Course, AI App Development,
  Prayer, Overall) are computed by walking the actual stored dates every
  time (`lib/calc.js`), matched by task **name** rather than id, so a
  streak survives a task being deleted and re-added. Nothing is stored as
  a bare incrementing counter.

## Excel export

Settings → **Export as Excel** generates a real, multi-sheet `.xlsx` file
with SheetJS (`src/lib/excelExport.js`) — never JSON/CSV/TXT. Pick a preset
(Today, Yesterday, Last 7/14/30 Days, This/Last Month, Last 3/6 Months, This
Year, All Data) or a custom start/end date, and the file downloads
immediately. Only sheets with actual data are included:

1. **Daily Summary** — progress %, score, focus time, task counts, prayer %, 
   per-category hours, running overall streak
2. **Tasks** — one row per task per day: planned vs actual duration, status,
   start/end time, notes
3. **Prayers** — one row per prayer per day: status, completion time
4. **Productivity** — score, progress, focus time, task/prayer completion
5. **Streaks** — the running streak value for every category, per date
6. **Achievements** — date unlocked, name, category, description

Filenames follow the spec exactly: `LifeOS_2026-08-18.xlsx` for a single
day, `LifeOS_2026-08-01_to_2026-08-18.xlsx` for a range, and
`LifeOS_All_Data.xlsx` for everything. A de-emphasized "Advanced technical
backup (JSON)" toggle remains at the bottom of Settings for raw recovery,
but it is never the primary export action.

## Data management

Settings → **Data Management**: delete a specific date range or wipe all
data, each behind a confirmation dialog that states exactly what will be
deleted. History → open any date → delete just that one record. Deletions
are the only way historical data is ever removed — nothing is deleted
automatically, ever, including when a new day starts.

## History page

Quick presets (Today / Yesterday / Last 7 / 14 / 30 Days / This Month /
Last Month / custom start–end), a monthly calendar with color-coded
productivity dots (green/amber/red/empty), and a full breakdown per date:
tasks with timer sessions, prayers, focus time, notes, and streak status as
of that day. A date with no record simply says "No data recorded for this
day" — nothing is fabricated.

## Accounts

Sign up / log in with email+password or Google, forgot/reset password,
change name/email/password, upload a profile picture — all per-user and
isolated by Firebase UID. Sessions persist until explicit logout. See
`firestore.rules`: every path is only readable/writable when
`request.auth.uid` matches the `{uid}` segment, so one account can never
read or write another's data.

## Notes on scope
- Timers persist across refresh/reopen/midnight: a running timer stores an
  absolute end timestamp and stays attributed to the calendar day it
  **started** on (not whatever day it happens to finish on), so a session
  that crosses midnight is still recorded correctly.
- Reordering tasks uses ↑ / ↓ controls rather than a drag library, for
  reliability across mouse, touch, and keyboard.
- Profile pictures are stored as compressed base64 in Firestore rather than
  Firebase Storage, so the app works with just Authentication + Firestore —
  no Storage bucket or billing plan required.
