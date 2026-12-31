# Family One v18

Design A dark teal/gold. Family first. Android + iPhone.
Live: https://seenukaniappan.github.io/Family-One/?v=18

Installable PWA (offline, home-screen install). Data stays on the phone
(localStorage) plus optional Google Drive backup of everything
(Family-One-Backup.json, drive.file scope) and JSON export/import
(import merges, never deletes current data). No seeded/hardcoded data —
new users start empty with a start-here guide.

## Modules
Home (all cards, start-here checklist, backup status, install guidance),
Money (income/expense/EMI, month + total balance, filters, edit/delete),
Family, Documents (predefined Indian document types, upload from phone to
Drive, import from Drive, search, Open/Print/Share/Download/Edit/Delete),
Reminders, Medical, School, Settings (family name, Drive backup/restore,
install & data safety, version).

## Install
- iPhone Safari: Share → Add to Home Screen
- Android Chrome: ⋮ → Install app / Add to Home screen

## Known setup limits
- Google sign-in needs this site origin in the OAuth client's Authorized
  JavaScript origins, or it shows an origin error.
- Import-from-Drive choosing any file needs a Google Picker API key in
  Settings → Advanced; without it, app-uploaded files + paste-link import.

## Master Excel import (v16)
Settings → Master Excel import: download Family-One-Master-Template.xlsx,
fill sheets (Family, Documents, Medical, School, Homework, Money, Bills,
Reminders), upload .xlsx/.csv, check preview, Execute Import. Merge only,
duplicates skipped, EXAMPLE rows skipped, auto backup after import.
Embedded Excel images are not extracted — use the Image / Document Link
(Google Drive) column or upload the image in the app after import.

## Family Sync (v17, sign-in fixed v18)
Settings/Home → Family Sync (Firebase Spark free project family-one-seenu,
Firestore asia-south1). Share the app link; each family member signs in
with their OWN Google account and joins with the invite code/link.
One master admin only (whoever creates the family): members can
view/add/edit on any phone and it syncs to all, but members can NEVER
delete — delete buttons hidden, delete functions blocked, and Firestore
rules (firestore.rules) reject member tombstones/deletes. Only the
master can delete, restore from Trash, remove members, and rotate the
invite code. Sync is additive: app works fully offline/local signed out;
local data + Drive auto-backup unchanged; joining merges, never deletes
local data; conflict = last-write-wins; master deletes propagate as
tombstones. Photos/documents stay in Google Drive — the record + Drive
link sync; the uploader must share the Drive file with family/master so
others can open it (file stays in uploader's Drive).

Console setup still needed once: publish firestore.rules
(Firebase Console → Firestore → Rules) and add seenukaniappan.github.io
to Authentication → Settings → Authorized domains.

v18 iPhone sign-in fix: Firebase auth initialises on every load,
getRedirectResult is always processed (v17 skipped it for first-time
sign-in, so iPhone users looped back to "Sign in with Google"),
browserLocalPersistence is set, iOS/Safari uses signInWithRedirect with
a popup fallback if the redirect returns without a result, and sign-in
errors are shown visibly with their error code.
