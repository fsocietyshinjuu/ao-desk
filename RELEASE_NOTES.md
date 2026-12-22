# AO Desk v1.1.0

This release adds a **DepEd account gate** and a **Windows desktop app**.

## New
- **Sign up / sign in with @deped.gov.ph.** AO Desk now asks you to create an account with your DepEd email address before opening the workspace. The account stays on your device; the password is stored as a salted SHA-256 hash and no email is sent.
- **Desktop app for Windows.** Download `AO-Desk-Setup-1.1.0.exe` below, run the installer, and AO Desk opens in its own window with a desktop shortcut.
- **Account controls in Settings:** see the signed-in DepEd email, sign out, or reset the local sign-in if you forget your password (workspace records are kept).
- **PNG app icons** for installs on Chrome, Edge, Android, and iOS.

## Notes
- The installer is not code-signed. Windows SmartScreen may warn on first run: choose **More info → Run anyway**.
- The web app (GitHub Pages) and the ZIP release work as before, now with the account gate.
- Records are still local-first: nothing is uploaded anywhere.

## Getting started
1. Open <https://fsocietyshinjuu.github.io/ao-desk/> (or run the desktop installer).
2. Sign up with your `@deped.gov.ph` email address.
3. Set up your workspace, or explore with the sample school.
4. Export a backup from Settings whenever you add important records.
