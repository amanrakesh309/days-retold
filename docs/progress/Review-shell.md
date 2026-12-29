# Days Retold · Story review, book memory and the shared web frame

Local implementation and verification, 28 December 2026. Public product: **Days Retold — Your days, another way.**

Preview: [isolated mock build](http://review-shell-01a2b834.localhost:18557/). [Before/after gallery](Review-shell/index.html). [Build evidence](Review-shell/build-verification.json). [Preservation receipt](Review-shell/isolation-verification.json).

## 1. Honest verdict

The disconnected feeling came mainly from the surrounding application frame and uneven use of the approved art. The previous journal was a content-height floating card: a short empty state, writing page and populated reader produced visibly different page extents. The public sample also removed the primary navigation. Individual screen polish did not resolve those shared differences.

This pass makes the paper canvas fill at least the browser viewport, keeps the same masthead and three destinations throughout, and integrates the existing Blue Door, City of Kites and Quiet Book artwork into welcome, setup, writing and review. Longer content still scrolls naturally. Reading and writing retain appropriate line lengths; the outer application frame remains consistent.

Story review now has clear selected choices, a quieter sharing summary and one primary **Create story** action. Book memory uses a compact review sheet with a scrolling body and a persistent **Cancel / Confirm chapter** row. On phones the sheet fills the viewport. First-chapter title and alias share a row on desktop and stack on phones. The full approval snapshot remains available under **Review complete memory**.

Observed evidence includes source inspection, the supplied references in the Codex browser, a fictional first-use journey in a separate localhost origin, automated packaged-browser journeys, saved screenshots and native Chromium 200% zoom. There was no physical-device, screen-reader-output, live-model, live-microphone or hosted deployment verification.

The supplied references were inspected as visual references, without activating demos, playback, calls or uploads:

- [APNA](https://apna-home-radio.vercel.app/): a coherent cream/green illustrated card, family selection and a clear dominant action. Its desktop intro is itself narrow; width alone does not explain polish.
- [Bolbo Books](https://bolbo.mfd-thetwok.workers.dev/books): consistent horizontal navigation, an illustrated featured book and orderly shelves on one full-width canvas.
- [Pukaar](https://pukaar-production.up.railway.app/): stable header, restrained accent, a clear task surface and consistent supporting sections.

The transferable principles were consistent framing, deliberate artwork placement and clear action hierarchy. Their branding and content were not copied. The web fetch tool could not open these URLs; the observations above came from the browser.

## 2. What already works

- Browser-owned originals remain separate from reviewed excerpts and generated takes. Saving an entry makes no AI request.
- **Done** remains primary after saving; **New entry** and **Twist this** remain secondary.
- Fantasy and voluntary dry comedy keep separate request contracts. Comedy excludes world and book memory.
- Accepted chapters establish approved continuity. First identity, three-detail capacity, explicit replacement/skip, recap/thread edits, stale revisions, retry and repeated-confirmation guards are retained.
- The Diary spread, My Book contents and illustrated readers from prior passes remain in place. Source-entry navigation and historical chapter memory retain their existing behavior.
- Settings retains its existing location, scoped clearing confirmation and privacy copy. The authorised 500-character world, 2,000-character entry/excerpt and 120-second capture limits are retained.
- Missing art has a decorative icon fallback. Missing matching audio remains unavailable.

The four source-of-truth documents matched their previously read hashes. The original concept and design sheets 07 and 12 were inspected. No material behavior conflict was introduced. Older reference wording about recording duration does not override the user's later approved two-minute capture requirement.

## 3. Feature and navigation map

| Surface / feature | Verdict | Result | Trade-off |
|---|---|---|---|
| Shared frame, masthead, Today / Diary / My Book | KEEP | One viewport-height paper canvas, consistent navigation on every route | Short content has intentional breathing room; long pages grow normally |
| Welcome | KEEP | Desktop introduction and illustrated example form two balanced columns | Mobile retains the original reading order |
| World setup | KEEP | Form and City of Kites art share the desktop page | Art follows the controls at smaller widths |
| Today / saved entry / recording | KEEP | Existing editor sits beside Quiet Book art on desktop, with a smaller flourish below on mobile | Recording, consent, limits and persistence are unchanged |
| Diary originals and retellings | KEEP | Existing dated spread within the shared frame | Its contextual two-column layout is preserved |
| Story review | KEEP | Excerpt, style/language choices, context disclosures and sharing sidebar share a consistent grid | Secondary context and exact outgoing JSON require expansion |
| Fantasy / comedy readers and translations | KEEP | Existing readers use the same outer shell | No model-quality or translation change is claimed |
| Book memory review | KEEP | Compact first identity, existing/proposed details, editable recap/thread, concise approval and reachable confirmation | Long forms scroll inside the modal; complete memory is expandable |
| My Book contents / accepted chapter reader | KEEP | Prior book and reader behavior retained | Reading columns stay narrower than the outer application frame |
| Fictional sample | KEEP | Same primary navigation, persistent sample banner and isolated storage | Prepared sample content remains distinct from personal work |
| Settings / local data controls | KEEP | Existing settings route and confirmations retained | No new preferences or destructive action added |
| Operator access | KEEP | Existing route and fail-closed server controls retained | Live sign-in and paid processing were not exercised |

Navigation remains **Today → Diary → My Book**, with Settings in the masthead. No dashboard, new account model or migration was introduced.

## 4. Issues ranked by impact

| ID | Evidence and consequence | Severity / effort | Implemented fix | Observable acceptance |
|---|---|---|---|---|
| RF-1 | Source and browser: content-height card and missing sample navigation made route changes feel like different applications | Medium / M | Shared viewport minimum, stable width/header and persistent three destinations | Empty, populated, sample and reader pages have matching frame bounds and all three destinations at 320–1920 px |
| RF-2 | Browser and approved sheets: supporting art was concentrated in readers; writing/review lacked the visual continuity | Medium / S | Reuse approved artwork on welcome, setup, Today and story/memory review, with decoration-only fallbacks | The journey shows the same visual language; aborted PNG requests leave text and actions usable |
| RF-3 | Browser: sharing copy and selected context competed with choices and the story CTA | Medium / S | Shortened sharing copy, expandable context/exact fields and visible selected-choice borders | Edited excerpts persist across style choices; comedy sends no fantasy context; generation requires Create story |
| RF-4 | Browser: full duplicate approval fields lengthened memory review and pushed confirmation down the form | Medium / M | Compact approval recap with expandable complete memory; scrollable body and persistent actions | Cancel restores focus without accepting; reviewed memory saves once; footer and editable fields remain reachable on short viewports and at 200% zoom |

These are observed layout and interaction improvements, not measured retention or usability-study outcomes.

## 5. Core journey after the change

First use: **Welcome → Start my diary → choose/skip a world → Today → Save entry → Done**. The original stays local. **New entry** begins another entry; **Twist this** opens a separate review.

Story creation: review the excerpt, choose style and language, inspect the selected settings and sharing destination, then **Create story**. The current take remains until an explicitly confirmed replacement succeeds. The fantasy reader offers **Add to my book** after the scene.

Acceptance: inspect proposed memory, edit identity for the first chapter, keep/omit or replace a detail, and edit recap/thread. The concise approval recap updates with these choices. **Review complete memory** exposes the exact identity, recurring details and thread. **Confirm chapter** commits the chapter and memory together through the existing Dexie repository. **Cancel** or Escape saves no chapter and returns focus to Add to my book.

Returning use: Today retains draft behavior and the last approved chapter note; Diary opens originals and saved takes; My Book opens only accepted chapters. Sample navigation remains in its own labelled workspace. Existing conflict, stale-review, quota failure and scoped-reset behavior remain covered by the regression suite.

## 6. Shared UI rules and verification

- The paper canvas is at least `100dvh`, with a maximum outer width of 1440 px. It has no content-driven floating-card height. Content may extend below the viewport; buttons do not cover reading text.
- Writing lines remain near 760 px. Wider review and Diary spreads use the available desktop space. Phone gutters retain 20–24 px.
- Existing paper/ink/rust/forest/midnight tokens and serif/system-sans pairing are retained. Headings are regular weight 400; controls use the established weight 500. Computed browser inspection confirmed the writing heading is Georgia at weight 400.
- **Create story** is forest; **Confirm chapter** is midnight. **Cancel** is an outlined peer. Controls retain visible focus, meaningful labels and minimum touch targets.
- Art has fixed dimensions, empty decorative alternatives and an icon fallback. No UI labels are baked into images and no remote image service was introduced.
- The memory sheet has a fixed header/footer and one scrollable body. Background scroll is locked while open and restored on dismissal. The existing focus trap, Escape and return focus remain operative.
- Normal navigation and existing reduced-motion handling remain in place. No autoplay, animation, reward mechanics or new provider requests were added.

Final build: `add3c21f527f9e3af37848972539d36d7c7c58f3726f013579e263b95a099f64`.

| Verification | Observed result | Evidence |
|---|---|---|
| Java / JUnit / MockMvc | 239 tests; zero failures, errors or skips | [build verification](Review-shell/build-verification.json) |
| TypeScript, Vitest, frontend production and combined JAR | Type check pass; 355 tests in 40 files; both builds pass | [build verification](Review-shell/build-verification.json) |
| Packaged Chromium suite | 93 passed; zero failures, flakes or skips, including two new frame/memory checks | [browser results](Review-shell/browser-tests.json) |
| Packaged runtime/profile checks | 13 scenarios pass: routes, safe JSON, CSRF, profile conflicts, unknown profiles, absent local service and restricted live configuration | [runtime evidence](Review-shell/packaged-verification.json) |
| Live admission using synthetic local stubs | 6 fail-closed cases pass; zero paid-client/provider traffic and no real ledger provisioning | [admission evidence](Review-shell/admission-verification.json) |
| Responsive screenshots | 42 final captures plus 2 native-zoom captures; 8 baseline captures. Reviews cover 320, 390, 430, 768, 1024, 1440 and 1920 px | [gallery](Review-shell/index.html), [capture metrics](Review-shell/after/captures.json) |
| Short landscape / focus / cancel | 320×568, 844×390 and 1440×900: confirmation reachable, Tab wraps, Escape restores focus and no extra processing occurs | [browser results](Review-shell/browser-tests.json) |
| Native browser zoom | 200%, 1280→640 CSS px, device ratio 1→2; editable Hindi recap scrolled into view, confirmation in viewport, no horizontal overflow | [zoom evidence](Review-shell/zoom/verification.json) |
| Separate browser origin | New localhost subdomain resolves; only its own host cookie is set; seven synthetic other-host session cookies remain intact | [host proof](Review-shell/preview-host-proof.json) |
| Served artifact | Served HTML equals `BOOT-INF/classes/static/index.html` in the pinned JAR | [build verification](Review-shell/build-verification.json) |

Versions: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8 and Playwright 1.66.1. The installed lockfile and dependencies were retained. No network dependency upgrade was performed.

Commands ran in `/private/tmp/days-retold-review-shell-01a2b834/source`, with an empty task HOME, private Gradle/npm caches and sanitised environment:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18557 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18547 CAPTURE_STAGE=before node tools/capture-review-shell.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18557 node tools/capture-review-shell.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18557 node tools/verify-review-zoom.mjs
node tools/check-review-shell-host.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18558 --report docs/progress/Review-shell/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18559 --report docs/progress/Review-shell/admission-verification.json
```

The final density correction was followed by the complete affected build/browser/runtime checks. During an intermediate copy edit, a case-sensitive assertion for the live credit warning failed; the established explicit warning was restored and the final suite passed. The inherited mobile dialog padding was corrected after browser inspection. No routine verification failure remains unresolved.

Limits: Chromium responsive layouts simulate screen sizes, not physical devices. Hindi editing and translation fixtures are offline checks, not renewed live language-quality approval. The prior live quality stop, all spending reservations and existing ledger state remain retained. Existing PNG sizes and the established frontend bundle warning were not changed in this presentation pass. No publish, push or deployment occurred.

## 7. Execution and readiness

This authorised pass completed RF-1 through RF-4 together: shared frame, art integration, story review, then memory review. The implementation and builds were isolated before targeted transfer. Existing illustrations, design references, source-of-truth documents, server/domain/provider/ledger code and prior reports were not replaced.

The [preservation receipt](Review-shell/isolation-verification.json) records exact transferred files, unrelated public file hashes and 23 retained private guards, including three H2 ledger files. The shared server build and every earlier preview artifact remain unchanged. No other-thread process or owner tab was operated. Only this task's own preview process was restarted.

The final UI is ready for review at the separate mock preview. Its JAR and metadata live in `runtime/review-shell-preview` with private permissions. The other thread's running application continues using its existing artifact. Deferred live Hindi/title/scene checks remain a separate task under their existing budget and reservation controls.
