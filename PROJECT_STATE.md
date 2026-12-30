# PROJECT_STATE: Visual Academy / KuvaAkatemia

Updated: 2026-12-30 · Version on `main`: 0.7.1 (0.8.0 in review, waits for Teemu's play test) · Rules: `AGENTS.md` · Product spec: `APP-SPEC.md`

## What it is

Mobile-first, program-independent PWA for learning photo editing by doing: short lessons with real cause and effect, measured feedback, and a game layer. Teemu (2026-12-15) wants it gamified and educational; he does not know the field, so Claude makes the design calls and explains briefly. Brand name and commercial model intentionally undecided. EN default, FI optional.

## Architecture and files

- Plain HTML/CSS/JS, no framework: `index.html`, `app.js` (lessons, Module 01 "Light", i18n strings), `trainer.js` (Silmätreeni game), `path.js` (learning path / Polku, home screen), `studio.js` (My photo / Oma kuva), `lessons/00a.html` (Module 00 composition lesson), `styles.css`, `sw.js`, `manifest.webmanifest`. Bump the `?v=` query in `index.html` and `sw.js` CORE plus the cache name together.
- Pages: Quality gate → `.github/workflows/pages.yml`, which copies an explicit file list. A new runtime file must be added there AND in `tests/deploy-gate.test.mjs` AND `sw.js` CORE.
- Storage is local only: lesson progress, and Silmätreeni under its own key `visual-academy-trainer-01`. Manual JSON backup export/import; no account.
- Tests: `npm install --no-audit --no-fund` (no lockfile), `npm test` (node --test + Playwright `tests/e2e/`). In the cloud container use an untracked root wrapper config with `launchOptions.executablePath` = `/opt/pw-browsers/chromium`.

## Done (live on Pages)

- Module 01 Light: three lessons (hidden alley details, histogram, forest tones) on real canvas pixels, 8-bit luminance, before/after histograms, reasoning questions, display visibility check.
- Silmätreeni (v0.3.0, PR #10): split-view "match the edit" game for exposure, contrast, temperature and saturation; 7 levels, unlock at 7/15★, XP, streak, hint button capping at 2★, snapped targets and gentle scoring.
- Module 00A composition lesson (v0.3.1, PR #12): card above Module 01. Fixed a service-worker bug that cached every navigation as `index.html`.

## In review (0.8.0): Light direction lesson (Valon suunta)

- Teemu's brief 2026-12-30: separate lesson, real photos of one subject from one camera position with front, side and back light; see → recognise → build → one unseen photo that measures understanding. Under 5 minutes, picture feedback, 360/390 px, offline, old progress untouched. No exposure-slider quiz, no faked shadows, no 3D engine, no paid assets, no release before the play test.
- `lessons/light-direction.html` + `.js`, opened from the Light unit (`extras`). Own key `visual-academy-light-01` (`done`, `first` = first measured result, `seen` final subjects). Nothing else is read or written.
- Photos: `assets/light/<subject>-<angle>.webp`, from OpenIllumination (CC BY 4.0, one lamp per photo), 72 files, 2 MB, all in SW CORE. Processing, lamp numbers and credits: `assets/light/CREDITS.md`. Subjects with a known character or logo in the dataset were left out on purpose.
- Angles: 0 = at the camera, 90 = right in the picture, 180 = behind. Final subjects and angles must not appear earlier in the lesson (tested). The final counts as understood when the lamp is within 30° and the reason is right.
- The shadow overlay is computed from the photos (a spot under 30 % of its own brightest value), not drawn.
- Teemu 2026-12-30 on the first version: "No ihan ok osio. Vähän jäykkä." The lamp now follows the finger and the picture blends between neighbouring photos (`drawLive`); at rest it is always one photo at a 30° stop, and only stops count as answers. Reduced-motion settings turn the animations off.
- Not checked: real Android phone, and how long a person takes (the result screen shows the time).

## Done in 0.7.1 (merged 2026-12-24, PR #32): teach before asking

- Teemu 2026-12-24 on a flat-photo question: "Opetettiinko tämä jossain. Minulta meni ohi?" It was only half a sentence, and two of the options were taught later. Nearly every lesson now has two learn cards, and quiz questions about a look show the picture (`show`).
- `tests/path.test.mjs` "nothing is asked before it is taught" fails if a glossary word in a question, an answer or a term exercise is missing from the learn cards so far in that module. It only sees glossary words: check other facts by hand.
- Five CC0 photos from Codex PR #31 (flowerbed, street, cup, dog, mountain), its `*-ennen` versions cropped to 960×540. The 30 ready-made edits are not used: the engine makes edits live. #31 is not the pack of issue #30.
- "Opetus" button in a lesson (`openRecall`) reopens the learn cards during the exercises.

## Done in 0.7.0 (merged 2026-12-24, PR #29): readable path, picture feedback, new exercise kinds

- Teemu 2026-12-24: wants better UI/UX and more variation for learning and understanding; more picture material is welcome (photo pack 3 = Codex issue, not done: Commons and Openverse rate-limited the cloud container).
- Path: hero card with the next lesson, list rows with a one-line `goal`, compact module tabs (`short`), glossary button. A lesson fills the screen (`body.pl-focus` hides header, tabs, footer); the phone's back button closes it through `history.pushState`/`popstate`. The language menu is therefore only on the path.
- Exercise kinds added: `compare` (draggable before/after, tool + direction), `predict` (what if; pictures or `as: 'hist'`; the change plays after the answer), `order` (tap 3–4 pictures into order), `fix` (repair without a target; symptom named on level 1, two sliders on level 2, two faults on level 3), and `term` (glossary quiz). Drawing lives in the `DRAW` table in `path.js`, one function per kind.
- After an answer: `evidence()` shows why in pictures (histograms, clipped areas marked, average colour, enlarged detail, or what the wrong answer would have done). Quiz items may carry `demo: pathDemo(photo, a, b)`.
- Match and fix are scored by the share of the starting error removed (`pathFixed`). The old similarity score passed small contrast edits untouched.
- A wrong answer returns as a new exercise of the same spec (`pathRetry`). Lessons run recognise → reason → do (`PATH_STAGE`) and avoid repeating a photo.
- `PATH_TERMS`: 23 glossary words; `re` finds inflected Finnish forms, `pathGloss` splits text, `rich()` makes them tappable. `short` must never name the term (tested), because it is also the quiz question.
- Big pictures are 480 px wide, options 320 px. `pathBoxBlur` uses a running sum, so radius no longer costs time.
- `studio.spec.mjs` "picker opens from the keyboard" fails now and then in the Claude cloud container, on `main` too (no filechooser event).
- The hero photo is `loading="lazy"` so that it is not fetched while another tab is open.

## Done in 0.6.1: photo pack 2 in the path, Eye trainer practice

- Codex photo pack 2 (#26, issue #25): 12 real CC0/Pexels/CC BY/CC BY-SA photos in `assets/trainer/`, metadata in `docs/photo-pack-2.md`. Wired into `PATH_PHOTOS`, flaw/level generators, `PATH_PHOTO_COLOURS` and `PATH_SUBJECT`; all 18 photos in SW CORE (offline). CC BY/BY-SA attribution is shown in-app (`.photo-credits` in the footer); keep it when adding photos.
- Eye trainer "Fix it yourself" (`vtPractice`) after locking in (Teemu: frustrating to see something was off but not what). Gemini pilot accepts one exact Claude trigger (app 1236702) but only reviews small PRs (≤8 allowed files, ≤16 KB).

## Done in 0.6.0 (merged 2026-12-22, PR #24): modular learning path

- Teemu 2026-12-22 ~22:58: many exercises with variations and a learning curve, a real game + learning platform, modular with "photography and editing" as the core package, plus colour isolation and other techniques; curriculum is Claude's call.
- Content in `path-content.js` (loaded before `path.js`): `PATH_MODULES` core (Light, Contrast, Colour, Framing), shooting (aperture, shutter, ISO, triangle), colour (hue wheel, isolate one colour, adjust one colour). Lessons = learn cards + quiz bank + generator specs (`gens`). Add a module by adding an entry; engine needs no change unless a new exercise kind.
- Engine `path.js`: generators (`PATH_GEN`: pick, hist, which, match, flaw, crop, level, isolateName/Pick, muteName) build new exercises every play from the 6 photos. 3 levels per lesson (`PATH_GRADED` 4/5/6 exercises; closer options, tighter tolerances); level 1 opens the next lesson; 👑 at level 3. Review button builds 6 exercises from started lessons weighted by `weak` (mistake counts). Simulated camera effects in `pathApply`: subject-masked blur (aperture), motion smear (shutter), seeded noise (ISO), hue isolate/mute.
- State v2 `{v:2, level, weak, xp, streak, module}`; v1 `done` migrates to level 1. e2e reads the current exercise from `#plBody.vaExercise`. Range sliders snap to their step, so answers are checked with tolerance.

### 0.5.0 base (same PR)

- Teemu 2026-12-22: "the app should teach like Duolingo, tools and the rest". Home is now **Polku** (first tab): 4 units (Light, Contrast, Colour, Framing), 10 lessons of 5 exercises on the six photos. Exercise kinds: learn (explain + try a slider), pick, hist, which (which tool), quiz, match (one-tool slider, pass ≥60 vtScore), crop, level (straighten). Duolingo mechanics: progress bar, check → instant feedback, a wrong exercise returns at the end, +10 XP (+5 perfect, repeat +5), daily streak, lessons unlock in order. Extras per unit (tone lessons, Eye trainer, My photo, 00A) are always open and never block.
- Storage `visual-academy-path-01` (done, xp, streak). Trainer state `mode` now defaults to `path`; a returning player whose stored home was `lessons` is moved to the path once. The tone lessons have no tab any more; they open from the Light unit (`[data-open="lessons"]`), and the Path tab stays lit there. Path nodes use `data-path-lesson` because app.js `refreshTabs` walks every `[data-lesson]`.
- Content is tested in `tests/path.test.mjs` (both languages, answers in range, crops share one aspect); `tests/e2e/path.spec.mjs` completes every lesson.

## Done in 0.4.0 (merged 2026-12-22, PR #21)

- Codex photo pack (#13, closes #11): six AI-generated photorealistic Silmätreeni scenes in `assets/trainer/` (WebP 960×540) + four tool icons, merged with main (00A + photos both in Pages and SW CORE).
- My photo (Oma kuva), third mode tab: open a phone photo or one of the six samples, edit with the same four tools (`vtApply`), live histogram with red clip marks, hold-to-compare, save a JPEG copy (long side max 4096). Coach = `stAnalyze` + `stAdvice`: up to three measured tips (clipping, dark/bright, flat, warm/cool cast, loud/pale colours), each naming the tool and direction and highlighting its slider. The photo is never uploaded or stored. Mode is stored in the trainer state (`mode: lessons|trainer|studio`).
- Teemu 2026-12-22: wants the app ready for him to actually use and learn with; 3D building is a separate interest, not part of this app.

## Open work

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
