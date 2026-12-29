# Days Retold — storybook presentation

28 December 2026 UTC. Implements the owner's three supplied visual references as a presentation update across the existing app. The references are inspiration for paper, binding, typography, colour and composition; their text, brands and depicted businesses are not product instructions or app content.

## 1. Honest verdict

The earlier continuous cream canvas connected the routes but still felt flat and sparsely illustrated. The new treatment gives the app a visible book boundary: warm ivory leaves against olive cloth, subtle paper grain, three small brass rings, layered page edges, lighter editorial serif type and mounted colour illustrations. The same outer frame holds short and populated pages; reading columns remain narrower for readability.

This is implemented source and an observed packaged browser preview, not another concept image. The owner authorised trying the supplied direction, so no additional design approval was required. The new palette extends the UI brief's starting colours; the plan's behaviour, architecture and phase boundaries remain intact. All four source-of-truth documents and the original design gallery are unchanged.

The current live server was not restarted or replaced. A separate **fictional-service visual preview** runs at [the storybook preview](http://storybook-01a2b834.localhost:19367/). Its prepared sample Book and reader were also inspected through the in-app browser in a newly created tab. This preview does not perform live transcription, story generation or Flash synthesis.

## 2. What already works

- Keep the public Days Retold identity, smaller wordmark, tagline, labelled navigation and Settings at the far right.
- Keep Save entry while writing; Done after saving; New entry and Twist this as secondary actions. Book acceptance remains an explicit memory confirmation.
- Preserve the current service-specific languages, two-minute recording, local playback, transcription preferences, translations and narration behaviour.
- Preserve browser-owned originals, drafts, takes, chapters, audio and workspace guards. No storage schema, repository, API, provider, credit contract or dependency changed.
- Reuse the three approved bundled illustrations. No image service, external font or new image generation was introduced.

## 3. Feature and navigation map

| Surface | Verdict | Presentation change |
| --- | --- | --- |
| Welcome / world setup | Keep | An ivory opening spread, more delicate typography and a mounted illustration with a restrained tape detail. |
| Today / saved original | Keep | A bound writing page; closed-book artwork and a short caption sit beside the editor on desktop and become a compact strip below it on mobile. |
| Diary | Keep | A tinted date index and open entry share the book frame. Replace the unrelated city footer image with a small leaf ornament. Retelling thumbnails remain tied to retellings. |
| Story review / memory review | Keep | Mounted preview art, olive sharing panel and the same paper, controls and type. No change to outgoing review or acceptance. |
| My Book / chapter reader | Keep | Selected artwork appears as a mounted cover and thumbnails; the reader uses a larger framed illustration. Existing title, alias, chapter order and return paths remain. |
| Settings / guide / confirmations / error states | Keep | Shared paper, ink, olive panels, hairlines, form controls and restrained actions; existing functionality and routes remain accessible. |

The three destinations and all secondary routes retain their existing meaning and order. No feature or saved item moved.

## 4. Issues ranked by user impact

| ID | Impact / effort | Evidence and change | Acceptance |
| --- | --- | --- | --- |
| SB-1 | Medium / M | Owner reported disconnected, empty-looking pages. Add a consistent visible paper frame and olive surround; keep that frame stable across routes. | Existing multi-route frame checks pass at 320, 390, 430, 768, 1,024, 1,440 and 1,920 pixels. |
| SB-2 | Medium / S | Earlier artwork was frequently faded into margins. Present existing art as mounted plates; use the writing book, selected book artwork and story illustration in their relevant contexts. | 49 new fictional screenshots cover opening, setup, writing, saved entry, Diary, review, preview, memory, chapter, book, Settings, deletion and Hindi text. |
| SB-3 | Medium / S | Owner requested more coherent type, colour and spacing. Use lighter local serif headings, compact sans controls, muted olive/rust and consistent paper edges. | Responsive journeys retain readable text and reachable controls; Hindi at 200% CSS zoom has no horizontal overflow. |
| SB-4 | Low / S | The city illustration beneath an original could imply an unrelated scene. Replace it with a small botanical book ornament; retain meaningful retelling art. | Original and retelling identity remain unchanged through edit, save, review, cancellation and reload checks. |

These are design decisions supported by the owner's feedback and visual inspection. No user research, conversion improvement or accessibility conformance is claimed.

## 5. Core journey

The journey is unchanged: start or resume writing → type or record → explicitly transcribe or use the already opted-in recording preference → review and insert → Save entry → Done → Diary → create/review a fantasy → Add to my book → confirm memory → read the accepted chapter. One confirmed fantasy chapter remains sufficient to begin a book. Comedy stays in Diary.

The new browser walkthrough saves a fictional original, returns through Done, creates a mock fantasy, reviews memory, accepts chapter 1, opens contents and Settings, then cancels deletion and verifies the original survives. Writing/saving make no processing request; only the explicit mock story action posts once. A separate read-only sample check opens Hindi, exercises 200% CSS zoom and confirms writing/saving remain available when PNG artwork fails.

## 6. Shared UI rules

| Role | Implemented value |
| --- | --- |
| Paper / ink | `#f7f2e7` / `#302e26` |
| Cloth surround / action olive | `#747a5d` / `#505d43` |
| Reader ink / rust / brass | `#293e43` / `#79513d` / `#99804c` |
| Muted text / rule / field | `#6b675a` / `#d5ccb8` / `#fcf9f1` |
| Reading type | Local Iowan Old Style, Palatino, Georgia and the existing Indic fallbacks; 400-weight headings and body. No remote font request. |
| Controls | Existing system sans, 500 weight, at least 44-pixel targets; primary buttons use a restrained capsule shape. |
| Outer frame | At most 1,320 pixels; 24-pixel vertical cloth margin on desktop, 12 on tablet and 8 on phones. Every route keeps the same outer width at a given viewport. |
| Decoration | Procedural paper grain and binding are presentation only. Rings ignore pointer input and are hidden from assistive technology. Artwork never claims to depict a private entry. |

Base token contrast calculations are 12.18:1 for ink/paper, 6.30:1 for paper/action olive and 5.07:1 for muted text/paper. These calculations do not establish full-page accessibility conformance. Existing visible focus, modal focus trapping, cancellation, labelled navigation, image fallbacks and reduced-motion behaviour remain. In forced-colour mode the binding is hidden and the selected navigation item gets an explicit outline.

On desktop the writing illustration sits beside the editor. At narrower sizes it becomes a compact horizontal plate after the form. Reading lines remain constrained; mobile navigation stays in document flow and does not cover the passage. No arbitrary flowers or trees were added to private memories: botanical details come from the existing leaf ornament and approved artwork.

## 7. Execution and verification

Work ran in `/private/tmp/days-retold-storybook-01a2b834/source` with separate cloned offline dependencies and caches. The implementation changes nine existing frontend/application-browser-test files and adds `storybook.css` plus one browser walkthrough. A new report and fictional evidence directory are added separately. The final [preservation receipt](Storybook-UI/isolation-receipt.json) records unchanged unrelated files, retained runtime files and shared build. Existing pinned live bundles and launchers remain unchanged.

| Check | Observed result | Evidence |
| --- | --- | --- |
| Java / MockMvc | 247 pass; 40 suites; no failure, error or skip | [Unit summary](Storybook-UI/unit-summary.json) |
| Frontend / production / combined build | Type checks, 369 Vitest tests in 43 files, production frontend and combined JAR pass | [Build](Storybook-UI/combined-build.log), [final type check](Storybook-UI/typecheck.log) |
| Packaged profile / route / error checks | 13 pass, zero paid requests | [Packaged checks](Storybook-UI/packaged-verification.json) |
| Live admission | Six pass; missing/unapproved configuration fails closed | [Admission checks](Storybook-UI/admission-verification.json) |
| Browser regressions | 105 pass; no skipped, flaky or unexpected result | [Browser report](Storybook-UI/browser-tests.json) |
| Visual evidence | 49 new fictional screenshots, including four widths and Hindi at 200% CSS zoom | [Gallery](Storybook-UI/gallery.html) |

The existing browser suite also covers landscape, image failures, long entries, recording controls, modal action reachability and workspace separation. CSS zoom is specifically CSS zoom, not an observed native browser zoom or physical device test. No physical microphone, live language quality, new audible narration, deployment or model-quality claim follows from these checks. The in-app browser tab uses only the new preview origin and prepared fictional sample; prior tabs were not changed.

Commands used a sanitised environment, task-specific HOME/Gradle/npm caches and offline dependencies:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
./gradlew --offline --no-daemon webCheck --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:19367 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 19368 --report /private/tmp/days-retold-storybook-01a2b834/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 19369 --report /private/tmp/days-retold-storybook-01a2b834/admission-verification.json
```

Java 21.0.13.0.3; Spring Boot 4.2.1; Gradle 9.8.2; Node 26.12.1; React 19.3.1; TypeScript 7.1.2; Vite 8.4.6; Vitest 5.1.2; Dexie 4.4.7; Router 7.18.8; Playwright 1.66.1 / Chromium 161.0.8219.4. Dependencies and lockfiles are unchanged. Preview JAR SHA-256: `6be04464e8723bdeacea9228945325e0886fc96bf67ef899a476962eced70f1b`.

The immutable visual-preview JAR is separate from the existing live process and approved credit scopes. No key was read, live grant created, original ledger opened, reservation released, cap changed, paid or external provider request sent, publishing performed or other-thread process signalled. The new source is ready for review in the preview. Applying this build to a future live session must retain the established ledger and allowance controls; this visual pass does not change or reopen them.
