# Changelog

All notable changes to AO Desk are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] — 2026-12-23

First public release of AO Desk.

### Added
- **Workspace shell** with sidebar navigation, command palette (`Ctrl` + `K` or `/`), quick-add menu, onboarding, sample workspace, and blank start.
- **Personnel Administration**
  - Employee records with 201 file checklists (Complete / Missing / N/A) and completion stats.
  - DTR records with monthly consolidation and stage progression.
  - Leave applications with automatic day counts, approval workflow, and pending queue.
  - Benefit cases plus maternity (RA 11210), step increment, and retirement planners with GSIS pension estimates.
  - GSIS / PhilHealth / Pag-IBIG coordination log.
- **Property & Supply Management**
  - SIP-aligned procurement pipeline from Planned to Completed.
  - Inventory with stock levels, reorder alerts, and stock-in history.
  - ICS / PAR / RIS issuances that adjust stock automatically.
- **Financial Management**
  - MOOE budget allotments per category and fiscal year with live utilization.
  - Disbursements tracked from obligation to liquidation and SDO submission.
  - Liquidation queue sorted by deadline.
  - SDO submission tracker.
- **Workspace tools**
  - Dashboard with KPIs and a Needs attention feed.
  - Tasks & deadlines, printable AO Situation Report, CSV summary export.
  - JSON backup/restore, workspace settings, and local-only storage.
  - Installable PWA with offline support via service worker.
  - Responsive layout and print stylesheet.

[1.0.0]: https://github.com/fsocietyshinjuu/ao-desk/releases/tag/v1.0.0
