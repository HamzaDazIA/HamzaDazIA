# Profile cards

Run `npm ci`, `npm run fetch`, `npm run render`, then `npm run check`.
Use Node.js 22 or newer. Run `npm run preview` and open http://127.0.0.1:4173.

Edit personal details, tools, project links and contact buttons in `profile/config.json`.
Replace `profile/avatar.jpg` to change the portrait; update or remove `avatarCrop` in config.json for a different photo. The current photo is your public GitHub avatar.
No location, career dates or social accounts have been invented.

The original README is preserved in `profile/README.previous.md`.
Existing assets remain available for restoring it.

Without GITHUB_TOKEN, fetching exits successfully and leaves cached data intact.
Missing data renders an explicit sample/unavailable state, never invented statistics.
With a token, fetching fails on API errors so an automated run cannot overwrite accurate cards with samples.
The daily workflow uses the built-in GITHUB_TOKEN; do not add a personal token to the repository.

Commits, pull requests, issues and the calendar cover the rolling past year.
Stars, repository counts and language bytes cover owned public repositories excluding forks.
Language percentages measure bytes across those repositories; they are not a measure of expertise.
Current streak permits today to be unfinished and checks yesterday when today has no contributions.
All calendar calculations use UTC dates.
Animations loop in 12 seconds; the resting state and reduced-motion state show complete cards.
Each SVG is self-contained with a subset of JetBrains Mono and inline logo paths.
JetBrains Mono is licensed under the SIL Open Font License; see fonts/OFL.txt.
Simple Icons artwork comes from simple-icons; see each brand's guidelines before reuse.

Run `node profile/contact-sheet.mjs` to export local light/dark PNG overviews (ignored by Git).
