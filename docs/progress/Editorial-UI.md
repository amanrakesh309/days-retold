# Days Retold — editorial UI and saved storybook

28 December 2026 UTC. Implements the owner's correction to the supplied references: compact editorial typography and CTAs, minimal monochrome illustrations, fewer dividers and a physical spiral book only when an accepted chapter is opened in My Book.

## 1. Honest verdict

The earlier attempt applied binding and mounted colour images too broadly. The owner explicitly rejected that interpretation. Ordinary writing, Diary, story previews, library contents and Settings now use a flat ivory editorial canvas. Accepted My Book chapters alone use a bound spread, with Previous/Next chapter page turns and an actual page counter.

The reference site's live stylesheet identifies **GT Alpina** and **Messina Sans**. Neither was available locally. The owner approved an open-source match while the remaining work continued: **Instrument Serif** for headings and story prose, **DM Sans** for controls, helper text and ordinary writing. They are substitutes, not a claim to use the exact commercial fonts. The sources are [The Club reference](https://theclub.oldtomcapital.com/), [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) and [DM Sans](https://fonts.google.com/specimen/DM+Sans). Both font licences are included with the unmodified, self-hosted files.

The result is implemented and verified in a packaged app. No deployed or paid-provider behaviour was inferred from a concept image. The four source-of-truth documents remain unchanged; the owner's explicit presentation and page-turn requests supersede the earlier visual interpretation without changing diary ownership, book acceptance or live spending controls.

## 2. What already works

- Preserve local originals, staged drafts, chapters, audio, revisions and workspace identity guards. No repository, schema or server contract changed.
- Keep Save entry while writing, Done after saving, explicit sharing review and confirmed memory before accepting a chapter. One accepted fantasy chapter still starts a book; comedy remains in Diary.
- Keep the full recording, transcription, language, translation, Listen, correction and deletion features. Narration still requires matching audio; no fallback or paid access was added.
- Preserve the selected artwork IDs and three choices. Their new imagery is monochrome; the previous colour assets and design documents remain intact.

## 3. Feature and navigation map

| Surface | Verdict | Implemented presentation |
| --- | --- | --- |
| Welcome | Keep | Unframed ink landscape above a smaller serif headline; a compact gold-olive CTA with a circular arrow. |
| Today / saved original | Keep | A compact digital writing form and smaller sans text. No spiral, tape, photo frame or decorative caption panel. |
| Diary | Keep | Tinted date index with the selected original; no physical book shell. |
| Sharing review / fantasy preview / comedy | Keep | Minimal line art, smaller explanatory copy and fewer separators. No binding on an unaccepted story or standalone sample. |
| My Book contents | Keep | Plain library view with monochrome artwork and chapter links. No spiral on the contents page. |
| Accepted chapter | Keep and extend | A bound book spread, chapter/page counter and animated forward/backward navigation through accepted chapters. Reduced motion shows the destination immediately. |
| Settings / guide / confirmations | Keep | Smaller type, compact controls and quiet grouping. Existing routes, confirmations and functionality remain. |

## 4. Issues ranked by impact

| ID | Impact / effort | Resolution and evidence |
| --- | --- | --- |
| ED-1 | High / M | Restrict the binding to accepted `/book?...&chapter=N` routes. Automated checks assert its absence on writing, previews, sample reader, Settings and book contents. |
| ED-2 | Medium / M | Replace the colour/photo-mount interpretation with three original transparent monochrome ink assets. Remove frames, tape, rotations and colour-panel mounts. |
| ED-3 | Medium / S | Self-host the approved font substitutes, reduce supporting text to approximately 10–14 pixels, use 16-pixel sans writing text and keep 22–23-pixel serif story prose. |
| ED-4 | Medium / S | Use compact gold-olive CTAs with circular arrows; secondary actions stay quieter. Preserve 44-pixel interaction targets and keyboard focus. |
| ED-5 | Medium / S | Remove repeated idle recording notices. Retain concise action-time consent and an explicit sample result label; move clip-storage, multipart and transcript guidance into optional disclosures. No mock result is presented as real transcription. |
| ED-6 | Low / S | Remove header/date rules, decorative separators and repeated list dividers; retain useful field boundaries and book binding seams. |

These findings reflect the owner's explicit feedback and inspected UI. They do not imply measured conversion improvements or a completed accessibility audit.

## 5. Core journey and page turns

Writing and saving remain local. Done opens the saved original. Creating a fantasy still requires sharing review, and Add to my book still opens memory confirmation. Only accepted chapters appear in the bound reader.

Each accepted chapter is one folio in this implementation. Previous and Next chapter change the selected accepted chapter, preserve its title/scene and historical memory, and start a short page-turn animation. The URL remains a reloadable chapter deep link. This is chapter navigation presented as page turns, not text pagination, a swipe gesture or a physically simulated page curl. Returning to contents restores focus to the corresponding chapter link. Existing playback cleanup stops a departing passage; selecting another chapter does not generate a story or new audio.

The prepared sample's two accepted chapters demonstrate this through `/book?workspace=sample&chapter=1`. The standalone `/sample` reader stays unbound. Page turns were checked in both directions, after reload, by keyboard and with reduced motion; no processing POST was needed.

## 6. Shared UI and asset rules

- Flat ivory `#f8f7ee`, ink `#332f27`, gold-olive CTA `#ada163`, muted supporting text and no global paper-edge shadow or brass rings.
- Self-hosted regular/italic Instrument Serif and variable DM Sans. No runtime Google Fonts connection. Existing Indic fallbacks remain available for language coverage.
- Small uppercase navigation/CTA labels, circular arrow detail on primary buttons, quiet secondary actions and visible focus. Form, helper and subtitle sizes remain subordinate to titles and stories.
- Monochrome sketches sit directly on the canvas. No photo borders, tape, rasterised words or generated private-entry imagery. Illustration choice still costs no app credits.
- Recording's idle surface contains Record, status, Save and Recording options. A prepared clip retains local playback and one clear action-time sharing notice. Optional details explain storage and multipart behaviour. Auto-transcription still requires its existing opt-in and never sends an old clip merely because a preference changes.

New artwork was generated with the **built-in imagegen tool**, not the Sarvam app adapters. Final saved assets: [garden doorway](../../web/src/assets/ink/garden-doors.png), [open journal](../../web/src/assets/ink/open-journal.png), [courtyard and kite](../../web/src/assets/ink/city-of-kites-ink.png). [Full prompts](Editorial-UI/art-prompts.json) and [source/hash provenance](Editorial-UI/asset-provenance.json) accompany the assets. The original generated outputs remain in the tool's default directory; project references use the workspace copies.

Font licences: [Instrument Serif OFL](../../web/src/assets/fonts/instrument-serif-OFL.txt), [DM Sans OFL](../../web/src/assets/fonts/dm-sans-OFL.txt). The commercial reference font binaries were not copied from the reference site.

## 7. Execution and verification

Implementation and verification used `/private/tmp/days-retold-editorial-01a2b834/source` with separate offline build/dependency caches. Nineteen existing frontend/test files changed, with twelve new application/test/font/artwork/licence files; the new report/evidence directory is additional. The earlier storybook stylesheet is retained but no longer imported. No unrelated source file, pinned live bundle, credit reservation or other-thread process was changed. [Preservation and preview receipt](Editorial-UI/isolation-receipt.json) records the final transfer and observed process boundary.

| Check | Result | Evidence |
| --- | --- | --- |
| Java / MockMvc | 247 passed, 40 suites | [Unit summary](Editorial-UI/unit-summary.json) |
| Frontend type checks / Vitest | Passed; 369 tests in 43 files | [Final build](Editorial-UI/final-build.log) |
| Production frontend / combined JAR | Passed | [Final build](Editorial-UI/final-build.log) |
| Browser suite | 107 passed, no skips, flaky or unexpected results | [Browser report](Editorial-UI/browser-tests.json) |
| Packaged routes / profiles / safe JSON | 13 cases passed | [Packaged checks](Editorial-UI/packaged-verification.json) |
| Missing/unapproved live admission | Six cases passed, zero paid requests | [Admission checks](Editorial-UI/admission-verification.json) |
| Visual inspection | 53 fictional screenshots, including four widths, accepted book spreads and Hindi at 200% CSS zoom | [Gallery](Editorial-UI/gallery.html) |

The browser suite also covers landscape, additional widths through 1,920 pixels, long inputs, workspace separation, image failures, matching audio, confirmation/cancellation and saved translations. Screenshot capture disables animation only for stable evidence; the application retains the page-turn animation and honours reduced motion. CSS zoom is not a claim of observed native browser zoom. Physical phones, real microphones, live multilingual quality and newly generated audible Flash output were not tested in this visual pass.

Commands used a sanitised environment, task-specific HOME/Gradle/npm caches and offline dependencies:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:19367 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 19468 --report /private/tmp/days-retold-editorial-01a2b834/release-packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 19469 --report /private/tmp/days-retold-editorial-01a2b834/release-admission-verification.json
```

Java 21.0.13.0.3; Spring Boot 4.2.1; Gradle 9.8.2; Node 26.12.1; React 19.3.1; TypeScript 7.1.2; Vite 8.4.6; Vitest 5.1.2; Dexie 4.4.7; Router 7.18.8; Playwright 1.66.1 / Chromium 161.0.8219.4. Dependencies and lockfiles are unchanged. Final JAR SHA-256: `ef3a7508a5f20128a2499366fe4defe3a0e5c7bc6fa9001c93194287094db560`. Both OFL files were also fetched successfully from this running standalone JAR.

The existing visual preview was updated on port 19367 only after verifying that its process belonged to the previous storybook task. The prior immutable JAR is retained. The paid server on 18657 and its ledger are untouched. Preview mode remains fictional; no API key was read, paid grant created, Sarvam credit used, cap changed, reservation released, deployment performed or other-thread message sent. The original browser tab's personal writing was not opened, copied or reloaded by the agent; the same origin preserves browser storage. A new, separate review origin seeded only the prepared fictional sample. The in-app browser visibly opened chapter 1, followed Next chapter to chapter 2 and returned to chapter 1; that book tab remains available for review.
