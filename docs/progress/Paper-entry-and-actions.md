# Days Retold — paper and action polish

The writing spread now uses a subtle bundled grain texture, warm paper edges and ruled text. The original words sit on the same line grid used while editing. Mobile keeps a compact six-line minimum; longer entries still grow and scroll within the existing limits. The vintage fonts, ink drawings, olive primary actions and saved My Book page-turn design remain.

## Changes

- The complete date stays on the left page. The rail has one Today shortcut with a diary icon; it no longer repeats today’s numeric date or adds a second saved-date item for today. Older saved dates remain browsable. A Today shortcut with saved entries opens the selected or newest original, never an uncommitted draft.
- The right page has one Saved entry heading. The duplicate green save notification is gone; an explicit save still has a quiet screen-reader status and heading focus.
- Done remains the primary action and is compact beside Edit in the header. New entry and Twist this are underlined words below the ruled page. Standard secondary actions, including confirmation Cancel, use the same borderless underlined treatment throughout the app. Selection controls keep their selected-state styling.
- Hovering an action shows a short What happens explanation and a white control background. Keyboard focus exposes the same explanation through `aria-describedby`, without replacing existing descriptions. Escape, activation and blur dismiss the help; moving away closes it, and the pointer can enter the help area to read it. It stays inside the viewport at CSS zoom and reopens correctly after scrolling.
- Help is catalogued for the standard writing, recording, story, reader, book, settings and confirmation actions in English and Hindi. Context-specific Done actions have separate descriptions. Arbitrary user text is not treated as help copy. Viewing help does not invoke an action or a service.

These are presentation changes authorised by the latest review. Done still returns to the same saved original; New entry still creates another draft; Twist this still opens the sharing review. Saving, editing, cancelling, chapter acceptance, speech permissions and provider requests keep their existing guards. The requested ruled page supersedes the earlier preference for fewer decorative rules on this writing surface.

## Implementation

The changes are in the shared action styles, writing layout, EntryEditor, DateRail and EntryRetellings. The shared ActionHints component owns hover/focus state and viewport positioning; its catalogue contains UI explanations only. A tiny procedural SVG supplies the grain locally. It contains no private entry content and makes no external request.

No dependency, Java/API contract, provider adapter, storage schema, spending rule, live launcher or paid-session configuration changed. Original words, including Blue Door and Hindi negation, remain exact. Existing date filters, book memory, translated titles and service-specific language choices remain available.

## Verification

The exact final JAR identity, test counts and isolation audit are in [verification.json](Paper-entry-and-actions/verification.json). [Fictional screenshots](Paper-entry-and-actions/gallery.md) show saved and edited paper at 320, 390, 430, 768, 1440 and 1920px, Hindi UI, and the white hover state with its explanation.

Commands used in the isolated checkout, with offline caches and no real API key:

```text
./gradlew --offline --no-daemon check bootJar --console=plain
node node_modules/playwright/cli.js test --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19579 --report <task-report>
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19580 --report <task-report>
```

The browser suite includes exact local saving, correction and reset guards, same-day date navigation, 2,000-character entry growth, 500-character worlds, two-minute recording simulations, reader/translation controls, underlined confirmations, 200% CSS zoom and keyboard focus. New help checks verify that hover makes no request, existing accessible descriptions survive, help can be dismissed/reopened, the pointer can enter it, and moving away closes it.

The first escalated build approval timed out before execution; the standard-permission offline build completed successfully. Standard sandbox permissions prevented Chromium from launching; the authorised browser run used the installed test browser outside that restriction. The first browser pass found a help-reopen issue, and the full suite caught a small phone-editor height regression. Both were corrected and the affected checks rerun. These were local test issues, not new live-service observations.

Versions are unchanged: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8 and Playwright 1.66.1 / Chromium 161.0.8219.4. Vite still reports the existing large-chunk advisory; no warning limit was raised.

## Isolation and limits

All edits and builds ran in `/private/tmp/days-retold-paper-01a2b834/source` with separate dependency copies, caches and fictional browser contexts. The guarded transfer preserves unrelated work, the shared JAR and all retained private reservations/session guards. Only this thread’s verified mock preview is refreshed; the live server is retained. Existing user tabs and browser-owned writing are not read, reloaded or edited for screenshots.

Observed evidence is local Chromium and packaged mock/stub behaviour. Native in-app preview observations are recorded separately after handoff. Real microphones, physical phones, new Sarvam transcription/translation/Flash calls, production deployment and a human Hindi-language review were not exercised in this styling pass. No Sarvam credits were used, and all reservations remain retained. This is ready for visual testing in the local mock preview; it adds no paid-processing phase or automatic provider fallback.

The [transfer record](Paper-entry-and-actions/transfer.json) confirms 6,403 unrelated public files, all 67 retained private guards and the shared build stayed unchanged. The [preview record](Paper-entry-and-actions/preview.json) records the refreshed detached mock server and the new fictional in-app example. The native walkthrough saved and reopened that original and displayed the Done explanation; no existing user tab was inspected or refreshed.
