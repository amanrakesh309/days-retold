# Illustrated file cards, gallery/list and quick previews

29 December 2026 · Days Retold · local UI polish

All files now has Gallery and List controls and a Quick preview action on each saved file. Gallery retains the paper cards; List presents the same files as compact rows. The chosen view is scoped to the current diary in browser history state, preserving it through reload and a return from a reader alongside the existing filters. File titles still link directly to the existing full view.

Cards use smaller, regular-weight Instrument Serif titles, aligned metadata and restrained spacing. Diary headings are derived locally from the first line, limited at grapheme/word boundaries. The card excerpt starts after that heading rather than repeating it; an entry consisting only of its heading has no redundant excerpt. Full saved text remains intact and searchable. Intentional repetition later in the source is not globally removed.

Small decorative ink illustrations reuse the existing approved assets. Book and fantasy art follows the diary's artwork choice. Entries can use a doorway or kite drawing when those are explicitly mentioned, otherwise an open journal; comedy uses the journal. These are supporting illustrations, not generated depictions of a private event. There are no photo frames, new image generation or runtime remote image requests.

Quick preview is a side panel on desktop and a full-width page on phones. It reads the existing saved original or story; book previews show the recap and links to actual accepted chapters. Entry previews use a date heading so the original prose appears once. The original text, negation and names such as Blue Door remain exact. Open entry, Read story and Open book lead to the existing editor/reader flows. Previewing never generates or changes a file.

Closing a preview returns focus to its opener and retains the archive view, filters and search. A preview opened from Search temporarily makes that panel inactive without unmounting it, keeping its search and scroll state. Focus stays in the active panel, Escape closes it, and opening a full reader releases all scroll locks. If the selected file disappears, the preview clears the stale prose and offers a return to All files. Focus falls back to the archive heading or the retained tool panel if its old opener was removed.

The user's clarification selects gallery/list switching and quick previews as the desired workspace behaviour. This implements that flow in the existing app and vintage visual language. No new account, server persistence, storage migration or paid operation is introduced.

## Verification

- Isolated offline TypeScript, frontend tests, production Vite build and combined `check bootJar`: passed. 405 frontend tests across 54 suites; 247 JUnit tests across 40 suites; existing provider stub check passed.
- Full Chromium browser suite: 125 passed, zero failures, skips or retries. Covers Gallery/List, history and reload, quick preview over the archive and Search, full-reader navigation, exact original preservation, Hindi labels, 200% CSS zoom, tap targets and all existing diary/book flows.
- Thirteen packaged health/capabilities, routes/error and profile/startup scenarios passed, including unknown/conflicting profiles and missing live configuration. Six packaged admission checks passed. Zero paid requests and zero Sarvam credits used.
- Twenty-one fictional screenshots show Gallery, List and Quick preview at 320, 390, 430, 768, 1440 and 1920 CSS pixels, plus preview over retained Search and Hindi/zoom. Gallery/List capture waits for image decoding and paint after resizing so illustrations below the original viewport are included. A focused capture rerun passed on the same immutable JAR; final TypeScript checks passed after this test-only adjustment.
- Unit checks cover non-duplicated excerpts, grapheme-safe headings, retaining full searchable source, unchanged repository snapshots, real accepted chapter links, nested preview scroll-lock cleanup, and deletion while a preview is open in the archive or Search.

An existing diary page-turn test now waits for enabled controls before clicking them, matching asynchronous draft/library loading. This changes test synchronization only; the preceding page-turn implementation is untouched. Browser tests wait for the actual reader and completed cleanup instead of assuming that a URL update alone finishes rendering.

Verified immutable JAR SHA-256: `5e679a23c7660032b874b0640d8c1ed30568fafbda465a15377978af7361d7c8`.

[Verification and dependency versions](Illustrated-file-cards/verification.json), [browser scenarios](Illustrated-file-cards/browser-summary.json), [packaged checks](Illustrated-file-cards/packaged.json), [admission checks](Illustrated-file-cards/admission.json), [fictional screenshot gallery](Illustrated-file-cards/gallery.md).

## Commands and isolation

Implementation/builds ran in `/private/tmp/days-retold-cards-01a2b834/source` with separate HOME, Gradle home and offline npm cache. Environments were cleared for Java/test processes. No real API key was read. Shared build outputs and caches were not write targets.

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test e2e/file-cards.spec.ts --reporter=json
node node_modules/playwright/cli.js test --reporter=json
node node_modules/playwright/cli.js test e2e/file-cards.spec.ts --grep 'illustrated gallery and list' --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19608 --report /private/tmp/days-retold-cards-01a2b834/packaged.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19609 --report /private/tmp/days-retold-cards-01a2b834/admission.json
```

Browser tests used `PLAYWRIGHT_BASE_URL=http://127.0.0.1:19607`, the existing Chromium installation and native-browser sandbox permission. All new archive cases allow only same-origin GET/HEAD requests. The final JAR is `/private/tmp/days-retold-cards-01a2b834/release-final/app.jar`.

The baseline guards 6,538 public files, 67 retained private files and the shared packaged JAR. Only the reviewed archive implementation, affected tests and this report/evidence are transferred after checking destination hashes. The separate live process on port 18657, all reservations and the shared JAR remain untouched. Only the task's mock UI preview on 19367 is updated.

## Limits

Responsive evidence uses Chromium emulation. Physical phones, Safari and a complete screen-reader audition were not observed. Live transcription, translation and Flash narration were not retested. The existing Vite main-bundle size advisory remains; its limit was not raised. No publishing or deployment occurred. The view choice persists in browser history for return/reload; it is not a cross-device preference. The UI is ready for local review.

Final transfer check: 6,530 unrelated public files, all 67 retained private files and the shared packaged JAR match the starting hashes. All transferred application/test files match the isolated checkout. [Transfer result](Illustrated-file-cards/transfer.json), [preview metadata](Illustrated-file-cards/preview.json).

The [illustrated gallery preview](http://cards-review-01a2b834.localhost:19367/files?workspace=sample) is open in a fresh in-app browser tab using the fictional sample. Gallery/List and quick preview were exercised there; the gallery is left open. Existing user tabs were not read, reloaded or modified. This UI preview uses mock services.
