# PROJECT_STATE: Visual Academy / KuvaAkatemia

Updated: 2026-12-22 · Version on `main`: 0.3.1 (0.4.0 in Claude's PR) · Rules: `AGENTS.md` · Product spec: `APP-SPEC.md`

## What it is

Mobile-first, program-independent PWA for learning photo editing by doing: short lessons with real cause and effect, measured feedback, and a game layer. Teemu (2026-12-15) wants it gamified and educational; he does not know the field, so Claude makes the design calls and explains briefly. Brand name and commercial model intentionally undecided. EN default, FI optional.

## Architecture and files

- Plain HTML/CSS/JS, no framework: `index.html`, `app.js` (lessons, Module 01 "Light", i18n strings), `trainer.js` (Silmätreeni game), `studio.js` (My photo / Oma kuva), `lessons/00a.html` (Module 00 composition lesson), `styles.css`, `sw.js`, `manifest.webmanifest`. Asset version query `?v=0.3.1` in `sw.js` CORE.
- Pages: Quality gate → `.github/workflows/pages.yml`, which copies an explicit file list. A new runtime file must be added there AND in `tests/deploy-gate.test.mjs` AND `sw.js` CORE.
- Storage is local only: lesson progress, and Silmätreeni under its own key `visual-academy-trainer-01`. Manual JSON backup export/import; no account.
- Tests: `npm install --no-audit --no-fund` (no lockfile), `npm test` (node --test + Playwright `tests/e2e/`). In the cloud container use an untracked root wrapper config with `launchOptions.executablePath` = `/opt/pw-browsers/chromium`.

## Done (live on Pages)

- Module 01 Light: three lessons (hidden alley details, histogram, forest tones) on real canvas pixels, 8-bit luminance, before/after histograms, reasoning questions, display visibility check.
- Silmätreeni (v0.3.0, PR #10): split-view "match the edit" game for exposure, contrast, temperature and saturation; 7 levels, unlock at 7/15★, XP, streak, hint button capping at 2★, snapped targets and gentle scoring.
- Module 00A composition lesson (v0.3.1, PR #12): card above Module 01. Fixed a service-worker bug that cached every navigation as `index.html`.

## In review (0.4.0, Claude's PR, includes Codex PR #13)

- Codex photo pack (#13, closes #11): six AI-generated photorealistic Silmätreeni scenes in `assets/trainer/` (WebP 960×540) + four tool icons, merged with main (00A + photos both in Pages and SW CORE).
- My photo (Oma kuva), third mode tab: open a phone photo or one of the six samples, edit with the same four tools (`vtApply`), live histogram with red clip marks, hold-to-compare, save a JPEG copy (long side max 4096). Coach = `stAnalyze` + `stAdvice`: up to three measured tips (clipping, dark/bright, flat, warm/cool cast, loud/pale colours), each naming the tool and direction and highlighting its slider. The photo is never uploaded or stored. Mode is stored in the trainer state (`mode: lessons|trainer|studio`).
- Teemu 2026-12-22: wants the app ready for him to actually use and learn with; 3D building is a separate interest, not part of this app.

## Open work

- Kuvapaketti 2 (#25): 12 lisensoitua 960×540 WebP-opetuskuvaa ja [kohde-/väri- ja lähdemetadata](docs/photo-pack-2.md) valmiina erilliselle katselmoinnille. Kuvia ei vielä käytetä koodissa: Claude kytkee ne polun generaattoriin ja lisää vasta silloin Pages-, SW- ja testilistat sekä attribuutiot sovellukseen.

- PR #5 (00B image comparison, October) and #7 (old docs refresh, superseded by this file) are stale.
- Real phone testing by Teemu is still the main gate.

## Decisions and findings

- Drawn scenes feel cheap except for intro explanations; Teemu wants photographic images.
- Teemu's "hankalaa" (2026-12-15) meant building it is hard for him to judge, not that the tasks were too hard; the easier tuning stays.
- CI is pinned to ubuntu-24.04 (ubuntu-latest broke the Playwright install).

## Later

Adaptive review that verifies understanding before skipping basics; volunteer testing; optional Google Drive appDataFolder sync after the learning UX is validated (closed-PWA background sync cannot be promised).

## Gemini review pilot

Visual-Academy only, disabled until the owner confirms a non-billed API project. See [setup and acceptance test](docs/gemini-pilot.md). Codi may independently request a review with an exact PR conversation command via the verified owner-authorized ChatGPT Codex Connector; the owner can also request one. Unrelated apps and bots remain blocked. Codi evaluates feedback. Live smoke PR #22 proved the delegated trigger and Gemini model reply; comment publication initially failed (GitHub POST 403 with issues: write). Publish-only PR-specific write permission is the proposed fix; confirm a new live comment. No changes to app, release or review gates.
