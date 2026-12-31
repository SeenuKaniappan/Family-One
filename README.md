# Family One v16

Design A dark teal/gold. Family first. Android + iPhone.
Live: https://seenukaniappan.github.io/Family-One/?v=16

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
