# AO Desk

**A calm, local-first workspace for DepEd Administrative Officers.**

AO Desk brings the three workloads of an Administrative Officer into one place: **Personnel Administration**, **Property & Supply Management**, and **Financial Management** — with printable reports, deadline tracking, and offline support. Sign up with your `@deped.gov.ph` email address, then everything stays on your device. No server, no build step.

[![Deploy to GitHub Pages](https://github.com/fsocietyshinjuu/ao-desk/actions/workflows/pages.yml/badge.svg)](https://github.com/fsocietyshinjuu/ao-desk/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/fsocietyshinjuu/ao-desk)](https://github.com/fsocietyshinjuu/ao-desk/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Live app:** <https://fsocietyshinjuu.github.io/ao-desk/>

![AO Desk dashboard](docs/screenshot-dashboard.png)

## What it does

### Personnel Administration
- **201 files** with a per-employee checklist (Complete / Missing / N/A) and automatic completion stats
- **DTR consolidation** by employee and month, with stage tracking (For Consolidation → For Signature → Submitted)
- **Leave tracker** with automatic day counts (working days for regular leave, calendar days for maternity/paternity), approval actions, and a pending queue
- **Benefits & retirement planners** for maternity leave (RA 11210), step increments, and GSIS retirement estimates (BMP, lump sum, pension options), plus benefit case tracking
- **GSIS / PhilHealth / Pag-IBIG** coordination log with follow-up dates and statuses

### Property & Supply Management
- **Procurement pipeline** aligned with the approved SIP/APP, from Planned to Completed
- **Inventory** of supplies and equipment with stock levels, reorder alerts, and stock-in history
- **Issuances** (ICS / PAR / RIS) that automatically deduct from stock and restore it when a record is deleted or edited

### Financial Management
- **MOOE budgets** per category and fiscal year, with live utilization
- **Disbursements** tracked from Obligated → Disbursed → Liquidated → Submitted, with liquidation due dates
- **Liquidation queue** sorted by deadline so overdue records rise to the top
- **SDO submission tracker** for reports filed with the Schools Division Office

### Workspace extras
- **DepEd account gate:** sign up / sign in with an `@deped.gov.ph` email; local account with hashed password, sign-out and reset in Settings
- Dashboard with KPIs and a "Needs attention" feed
- Tasks & deadlines across all modules
- Printable **AO Situation Report** and a CSV summary export
- JSON backup and restore, workspace settings, sample workspace, and a fully blank start
- Command palette (`Ctrl` + `K` or `/`), keyboard support, and a responsive, print-friendly layout
- Installable PWA that works offline once loaded

![Financial management](docs/screenshot-finance.png)

## Getting started

### Use the hosted app
Open <https://fsocietyshinjuu.github.io/ao-desk/> in any modern browser. On first run you will:
1. **Sign up** with your `@deped.gov.ph` email address and a password (the account is stored on your device only).
2. Then choose to **set up my workspace** with your school details, **explore with sample data**, or **start with a blank desk**.

Records are stored in your browser's `localStorage` under `aodesk.workspace.v1`; the account is stored under `aodesk.account.v1` with a salted SHA-256 password hash. Nothing is uploaded anywhere and no email is sent.

![AO Desk sign-up](docs/screenshot-signup.png)

### Desktop app (Windows)
Download `AO-Desk-Setup-<version>.exe` from [Releases](https://github.com/fsocietyshinjuu/ao-desk/releases/latest) and run the installer. It installs AO Desk with a desktop shortcut and opens in its own window (Electron).

The installer is built by GitHub Actions and is **not code-signed**, so Windows SmartScreen may show a warning on first run: choose **More info → Run anyway**. The desktop source lives in [`desktop/`](desktop).

### Download a release
Grab `ao-desk-<version>.zip` from [Releases](https://github.com/fsocietyshinjuu/ao-desk/releases/latest), extract it, and open `index.html`. The web app works directly from disk (`file://`) too; PWA installation and the offline service worker require `http(s)`.

### Install as an app
From the hosted app in Chrome or Edge, choose **Install app** in the address bar or browser menu (or the Install button inside AO Desk). It then runs in its own window and works offline.

## Development

No build tools are required. AO Desk is plain HTML, CSS, and JavaScript loaded with global scripts, so the same files work from GitHub Pages, a release ZIP, or the local filesystem.

```
index.html                  App shell and script order
manifest.webmanifest        PWA manifest
sw.js                       Offline service worker
assets/
  css/styles.css            Design system, responsive and print styles
  icons/                    SVG and PNG app icons
  js/
    config.js               Version, repository URLs, storage key
    icons.js  utils.js  constants.js  sample.js  store.js  insights.js
    components.js  forms.js  auth.js
    views/                  dashboard, personnel, property, finance, tasks, reports, settings
    app.js                  Shell, router, modals, command palette, actions
desktop/                    Electron wrapper for the Windows desktop app
  main.js                   Desktop window and external-link handling
  scripts/prepare-app.js    Copies the web app into desktop/app before packaging
```

To run locally, just open `index.html` in a browser. To test the service worker or install prompt, serve the folder over `http` (for example with any static file server). To run the desktop app you need Node.js: `cd desktop && npm install && npm start`.

### Versioning
`assets/js/config.js` holds the app version, `desktop/package.json` holds the desktop version, and `sw.js` holds the matching cache name. When releasing:
1. Update the version in `assets/js/config.js` (e.g. `1.1.1`) and `desktop/package.json`.
2. Update the cache name in `sw.js` (`ao-desk-v1.1.1`) so installed clients pick up the new files.
3. Add a [CHANGELOG](CHANGELOG.md) entry.
4. Commit, then tag and push: `git tag v1.1.1 && git push origin v1.1.1`.

The release workflow checks that the tag matches both versions, builds `ao-desk-<version>.zip` with checksums, builds the Windows installer, and publishes a GitHub Release. Pushing to `main` deploys the Pages site.

## Data & privacy
- All records stay in your browser or on this device. There is no backend, analytics, or tracking; the DepEd account is local only.
- Use **Settings → Export backup** regularly, and import it on another device if needed.
- Clearing browser data erases the workspace and local account; the backup is your safety net.

## License

[MIT](LICENSE) © 2026 Shinjuu

Not affiliated with the Department of Education. AO Desk is an independent tool for administrative workflows; always verify figures against official records before submission.
