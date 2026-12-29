# Days Retold · UI overhaul

Status: visual implementation and offline verification, 28 December 2026. The owner explicitly prioritised the full approved design overhaul over the deferred live language checks. No paid testing belongs to this change.

## 1. Honest Verdict

The existing product journey was sound, but its presentation did not carry the approved illustrated journal direction consistently. The source audit found a narrow shared frame, fragmented typography and spacing, weak distinctions between primary and secondary actions, and plain reader artwork. These were presentation findings and expert judgments, not user-research results or measured conversion losses.

The implementation now uses the approved standalone artwork, one editorial type system, warm paper, forest and midnight actions, and consistent journal layouts across writing, retelling and reading. Every word and control is real HTML; none of the reference page images is used as an interface screenshot.

The four source documents and selected reference set in `docs/design/days-retold` governed the work. Existing storage, consent, generation, translation, narration and spending contracts remain authoritative. The generated references abbreviate some disclosures and show a Hindi reader with an English title; the implementation retains accurate consent, actual capability metadata, and the previously authorised translated-title behaviour. The prominent **Add to my book** action remains immediately after fantasy prose, as requested in the preceding reader review.

Inspection: source audit, packaged mock browser journeys, direct screenshot review at phone/tablet/desktop widths, native Chromium 200% zoom, existing browser regressions and packaged admission checks. Fictional disposable profiles only. This establishes the rendered mock UI and its local interactions; it does not establish live Hindi/translation quality, physical-device behaviour, microphone accuracy, audible quality, hosted operation or accessibility conformance.

Preview: <http://ui-overhaul-01a2b834.localhost:18507/>. Fictional reader: <http://ui-overhaul-01a2b834.localhost:18507/sample>. This preview uses a dedicated localhost subdomain, its own browser storage and session-cookie host, and a pinned mock JAR. It keeps the signed-in live workspace and the other thread’s server separate. Chromium resolution and a fixture story were observed on that hostname; synthetic localhost/127.0.0.1 session cookies stayed unchanged in a disposable context. The owner’s cookies were not inspected or changed.

## 2. What Already Works

- Writing saves drafts separately from committed originals; story review edits only the outgoing copy.
- The writer chooses when to transcribe, generate, translate and accept a chapter. Saving does not create a story.
- Fantasy previews become chapters only after explicit memory review. Comedy remains a separate retelling.
- Personal and sample workspaces, revisions, stale-write protection, cancellation and correction impact already have meaningful regression coverage.
- Narration uses matching saved clips and verified choices. An unavailable recording never becomes unrelated playback.
- The three destinations—Today, Diary and My Book—match the main tasks. Their scope and order are retained.

## 3. Feature & Navigation Map

The numbered rows correspond to the **selected** reference pages, including their v2 versions where listed in `reference-set.json`. Supporting states share the same tokens and control styles.

| Reference / screen | Decision | Implemented treatment / evidence |
|---|---|---|
| 01 Welcome | KEEP, RESTYLE | Open-book masthead, larger headline, illustrated fictional example, strong Start my diary; `390-welcome` / `1440-welcome` |
| 02 World setup | KEEP, RESTYLE | Labelled optional field, kite-city vignette, primary Use my world and quiet Skip; `390-world-setup` |
| 03 Today writing | KEEP, RESTYLE | Compact paper composer; Record stays inside the writing area with Save; `320-writing` / `390-writing` |
| 04 Today saved | KEEP, EMPHASISE | Bordered original, clear saved state, dominant Twist this, secondary Done/New entry; `390-saved` |
| 05 Record / transcript | KEEP, RESTYLE | Real recording states and default Hindi/English/Hinglish selection; `390-recording`, `390-transcribe-ready`, `390-transcript` |
| 06 Diary | REORGANISE PRESENTATION | Dated list beside original on desktop; vertical list above original on phone; `390-diary` / `1440-diary` |
| 07 Story review | SIMPLIFY PRESENTATION | Native style/language radios, editable copy first, collapsed optional settings, explicit sharing panel; `768-story-review` / `1440-story-review` |
| 08 Fantasy preview | KEEP, RESTYLE | Approved Blue Door hero, readable prose, midnight Add to my book, folded source/audio-unavailable details; `390-fantasy-preview` |
| 09 Dry comedy | KEEP DISTINCT | Plain paper reader, no fantasy acceptance action; `390-dry-comedy` |
| 10 Hindi reader | KEEP, RESTYLE | Native text and title, generous line height, original/translation actions; `390-hindi-reader` / `390-sample-hindi` |
| 11 Translation editor | SIMPLIFY PRESENTATION | Back action, source title, compact editable fields and source/preview spread; quiet reader extras hidden while editing; `390-translation-editor` / `1440-translation-editor` |
| 12 Memory review | KEEP CONSEQUENCES | Paper dialog, labelled fields and actual consolidated memory before confirmation; `320-memory-review`, `zoom-200-memory` |
| 13 My Book | REORGANISE PRESENTATION | Illustrated cover, real title/alias/recap, chapter contents with generated-scene teasers; `430-my-book` / `1440-my-book` |
| 14 Chapter reader | KEEP, RESTYLE | Same illustrated reading frame and previous/next routes; `390-chapter-reader` |
| 15 Fictional sample | REORGANISE PRESENTATION | Clearly labelled separate workspace, real chapter tabs, local voice provenance and Start my own diary; `1440-fictional-sample` |
| 16 Correction / deletion | KEEP CONSEQUENCES | Shared readable confirmation style; actual cascade descriptions retained; `390-correction-impact` / `390-delete-impact` |
| 17 Privacy / reset | KEEP, QUIET | Local-storage footer and contextual reset confirmation; `390-privacy-reset` / `390-sample-reset` |
| 18 Operator access | KEEP SEPARATE | Consistent form/action styles; mock unavailable state observed, form availability explicitly simulated; `390-operator-unavailable` / `390-operator-form` |
| 19 Recovery / empty | KEEP, RESTYLE | Consistent errors, retained text, Retry/Copy actions and empty states; `390-save-recovery`, `390-empty-diary`, `390-empty-book`, `390-missing-chapter` |
| 20 Audio / narrator | KEEP CAPABILITY BOUNDARY | Proper narrator control, local voice caption, readable sheet, loading/retry/offline states; `390-narrator`, `390-audio-loading`, `390-partial-audio`, `390-offline-replay` |

All screenshot names resolve under [the capture gallery](UI-overhaul/index.html). The map is a coverage record, not a claim that every substate received equal manual inspection.

## 4. Ranked Issues and Resolution

| ID | Finding and consequence | Resolution / source anchor |
|---|---|---|
| U01 · high | A narrow generic frame and uneven type scale weakened the illustrated-journal identity. | Shared palette/type/gutters in `web/src/tokens.css:1`; journal, masthead and readable column in `web/src/styles.css:27`. |
| U02 · high | Competing action styles made the next step less clear. | Forest primary actions, midnight book acceptance, outlined secondary actions and rust links; `web/src/styles.css:55`, `web/src/diary/saved-entry.css:1`, `web/src/player/reading/reader-polish.css:1`. |
| U03 · high | Review choices were hidden in selects while setup/detail controls competed with the copy. | Real radio fieldsets and a copy-first form with an explicit sharing sidebar; `web/src/diary/StoryFlow.tsx:135`, `web/src/diary/story-review.css:1`. Reviewed fields and request assertions remain intact. |
| U04 · medium | Diary and book layouts did not make originals and accepted chapters feel distinct. | Journal spread for dated originals; cover and contents for chapters; `web/src/diary/Diary.tsx:85`, `web/src/book/Book.tsx:39`. |
| U05 · medium | The translation editor inherited a large reader opening and an oversized text field. | Focused editor with source/preview comparison, title editing, compact textarea and a back action; `web/src/player/reading/TranslationEditor.tsx:36`, `web/src/player/reading/reading.css:22`. Available active playback controls remain mounted and visible. |
| U06 · medium | Narrator wording repeated local-source information; the opener inherited quiet-link styles. | One actual provenance caption and a scoped bordered opener; `web/src/player/reading/ReaderExperience.tsx:203`, `web/src/player/reading/reading.css:14`. No new voice or provider choice. |
| U07 · medium | The sample's chapter selection and path to a personal diary were too quiet. | Native chapter links and an explicit Start my own diary action; `web/src/book/SampleReader.tsx:34`. |
| U08 · medium | Small utility actions and supporting forms lacked consistent spacing and touch targets. | Minimum 44-pixel actions, focus rings, shared fields/dialogs and reduced-motion styles; `web/src/styles.css:12`, `web/src/styles.css:64`, `web/src/access/operator.css:1`. The browser pass caught and fixed Edit's undersized width. |

No feature cuts, server changes, dependency upgrades, new storage schema, automatic provider fallback, new generation mode or new spending scope were introduced.

## 5. Redesigned Journey

A first-time writer sees an illustrated, clearly fictional example and **Start my diary**. They may choose a world or skip. Today prioritises a short writing area and **Save entry**, with recording controls inside that area. After saving, the original is visually separate and **Twist this** is the clear next step.

Review begins with the exact editable copy, then visible style/language choices. Optional continuity and advanced requests stay available in disclosures; the sharing panel remains explicit before **Create story**. A fantasy scene opens with the approved illustration, readable prose and **Add to my book** immediately after the story. Confirmation still requires the actual memory review. The resulting chapter appears in My Book's contents; its source original stays in Diary.

A returning writer sees the same navigation, local-storage disclosure, entry selection and readable hierarchy. A reader can choose a saved translation, edit it locally, return to the story, change among verified narrators or use matching cached sample audio. The sample remains labelled and separate, with direct chapter links and a clear path into their own diary.

Observed mock results: saved originals remained exact through generation, translation, local correction and chapter acceptance. Sample browsing kept two prepared chapters separate from the personal chapter. Delete/reset/correction dialogs were opened and cancelled during capture; the existing regression suite separately verifies committed destructive changes and cross-tab protection.

## 6. Shared UI Rules

- **Palette:** paper `#fff8ea`, ink `#2a221d`, rust `#8a3d22`, forest `#293d2c`, midnight `#152843`, brass `#ab6a2e`. No external font or image service.
- **Type:** local Georgia/Devanagari serif stack for headings and prose; system sans for factual utility text. Body prose 20–22 px; responsive editorial headings; Hindi line height preserves marks.
- **Spacing:** 4/8/12/16/24/32/48 rhythm; 20–24 px phone gutters; wider desktop journal with a constrained reading column. Mobile navigation stays in document flow, below content.
- **Actions:** one dominant action per task. Primary forest; book acceptance midnight; secondary outlines; contextual rust links. At least 44 px for actions, with labelled radio hit areas and visible keyboard focus.
- **Artwork:** exact copies of the three approved standalone PNGs. Blue Door for welcome/readers/book, City of Kites as a setup vignette, Quiet Book for the empty book. No design originals edited, no generated text baked into the UI, no runtime artwork generation.
- **States:** saved/proposed/accepted distinctions remain explicit; errors keep the user's text; source and unavailable-audio explanations remain accessible in disclosures. Active audio controls are not hidden by the editor layout.
- **Access:** semantic buttons/links, real labels and legends, image dimensions and decorative alt text, focus return/Escape, reduced motion, safe-area spacing and normal document scrolling. This is verification of specific checks, not a WCAG certification.

Web-guidelines review fixes are included in U02, U05, U06 and U08. Remaining broader items—physical keyboard/IME behaviour, VoiceOver/TalkBack and other browser engines—are unverified, not inferred passes.

## 7. Execution Order and Verification

Implementation order: shared frame/tokens → writing and saved entry → diary and review → readers/book/sample → translation/narrator/forms → browser visual corrections → full verification → guarded transfer. Work was built in `/private/tmp/days-retold-ui-overhaul-01a2b834/source` using isolated Gradle/npm caches and a sanitised environment.

Final candidate SHA-256: `1660fae7249ba01f781ba3df732128c9349b6ebc70bbd510f1ae235fc11bea93`.

| Check | Evidence / result |
|---|---|
| JUnit / MockMvc | 238 tests, zero failures/errors; including provider loopback stubs and zero paid-client creation checks |
| TypeScript / Vitest | Type check and 341 tests in 36 files pass |
| Frontend production + combined JAR | `./gradlew --offline --no-daemon check bootJar --console=plain` passes |
| Existing browser regressions | 84 pass, zero skipped/flaky/unexpected on final isolated run; [verification](UI-overhaul/verification.json) |
| Packaged boundary checks | 13 scenarios; health/capabilities, deep links, unknown API/auth errors, profile conflicts and missing live configuration; [results](UI-overhaul/packaged-verification.json) |
| Packaged live admission | 6 fictional admission cases, fail closed, no paid client/request or live-ledger provisioning; [results](UI-overhaul/admission-verification.json) |
| Responsive captures | 102 views at 320, 390, 430, 768 and 1440 CSS px, reduced motion; no page overflow in recorded states; [capture data](UI-overhaul/browser-capture.json) |
| Native browser zoom | Real Chromium setting at 200%, verified halved CSS viewport and doubled pixel ratio; writing/review/Create/Add/memory/Hindi and keyboard radio focus captured |
| Privacy and isolation | Guarded per-file transfer; source design files, other thread assets, prior reports/build, retained reservations and scope markers preserved; [guard](UI-overhaul/isolation-verification.json) |
| Paid traffic | Zero paid requests and zero Sarvam credits. Capture blocks external requests and unexpected POSTs. Mock fixture POSTs are explicitly counted. |

Reproduce against a **mock-only** loopback build:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
java -jar server/build/libs/twisted-diary.jar --server.address=127.0.0.1 --server.port=18507 --spring.profiles.active=mock
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18507 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18507 node tools/capture-ui-overhaul.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18508 --report docs/progress/UI-overhaul/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18509 --report docs/progress/UI-overhaul/admission-verification.json
```

The actual runs used `env -i`, Java 21 and task-specific HOME/Gradle/npm directories, with the previously installed Playwright Chromium cache. [Verification metadata](UI-overhaul/verification.json) records installed versions and the exact commands. No dependency or provider compatibility was inferred from an untested version upgrade.

Corrections during verification: unsupported test-query options were fixed during type checking; an ambiguous book assertion was scoped to its actual disclosure; browser tests were updated from select controls to radios without dropping request/privacy assertions; native radio remounting follows the URL style and responds immediately; the Edit target was enlarged. The advanced-options assertion now waits for the rendered outgoing payload rather than the browser URL, which updates before React's transition completes. One cross-tab chapter test timed out during concurrent capture/package load; the final full suite was run alone and all 84 passed. The capture tool also waits for loaded memory fields instead of photographing their initial loading state. A final native-zoom keyboard check reproduced focus below the 450-pixel CSS viewport after a style change: route focus previously forced the page to scroll to zero. Explicit focus restoration now preserves the viewport; the native ArrowRight/ArrowLeft sequence verifies the selected radio stays visible.

Simulations are labelled in the capture manifest: fake Chromium microphone/fixed transcript, quota failure, service 503, operator form availability, delayed/missing bundled audio and unavailable artwork. Offline replay means matching saved audio in an already loaded page, not a claim of offline navigation/reload. Sample speech playback state was exercised in Chromium; no physical speaker audition or speech-quality evaluation occurred.

The deferred live Hindi past-tense negation and title/scene translation quality checks remain unresolved by this visual change. The prior quality-stop state, every reservation and all one-use scope markers remain retained. Resuming paid tests requires their existing controlled workflow; the preview cannot enable paid processing. Frozen P8/P9 artifacts were not rebuilt or replaced, and no publishing, pushing, deployment or submission was performed.
