# All files · compact tools and full-page panels

29 December 2026 · Days Retold · local UI polish

All files now puts the saved pages first. The always-visible search/date/style/language/sort form is replaced with three 44-pixel icon controls. Search, Filters and Sort each open a full-page paper panel inside the app, with tabs between them. The approved typefaces, warm palette, glass primary actions and underlined secondary actions are retained. No new illustrations or photo frames are introduced.

Search shows matching saved pages as the writer types. Filter and sort panels show a live local preview, with View results returning to the compact archive. Active search/sort dots and a filter count make the current state visible. File-type navigation remains available; narrow screens use a horizontal category strip. Date, style and saved-language choices still depend on actual saved metadata and the selected file type. Sort offers Newest first and Oldest first.

The panels focus the relevant field, contain keyboard focus, support arrow/Home/End navigation between tabs, close with Escape and return focus to their opening icon. Clearing the search returns focus to the search field; clearing all filters focuses View results. English and Hindi interface copy is included. Titles, scenes and originals are never translated by these controls.

Search words remain in browser history state; they never enter a URL or network request. The existing library filtering, local repository, original records, chapter rules and service contracts are unchanged. The user's latest request replaces the former visible filter grid; “full tab” is implemented as an in-app full-page panel, retaining the current archive and workspace.

## Regression fix

Verification exposed a page-turn timing edge case from the preceding diary polish: a render-time session reference could be absent while the actual editor session had a failed staged write. Page turns now look up the current session at click time and fail closed unless the staged queue has completed safely. The reset test also waits for the page navigation control to finish loading. No server or provider behaviour changed. Tests verify that failed words stay on the current page and a reset cannot recreate the removed workspace.

Browser archive tests now wait for the actual reader URL before navigating back. A story title already appears in search results, so title visibility alone was not evidence that navigation had completed.

## Verification

- TypeScript and combined offline `check bootJar`: passed. 397 frontend tests across 52 suites, 247 JUnit tests across 40 suites, provider stub test, production Vite build and packaged Spring application.
- Full Chromium browser suite: 121 passed, zero skipped, failures or retries. Covers the compact toolbar, live search, applicable filter choices, chronological sort, Enter/Escape, keyboard tabs/focus trap, returning from a reader with selections retained, Hindi interface text, 200% CSS zoom and existing diary/book flows.
- Packaged verification: 13 health/capabilities/routes/error/profile/startup scenarios passed, including conflicting profiles and missing live config. Six live-admission scenarios passed. Zero paid provider requests and zero credits used.
- Twenty-six fictional screenshots cover the compact archive, Search, Filters and Sort at 320, 390, 430, 768, 1440 and 1920 CSS pixels, plus Hindi search and zoomed Hindi filters. Responsive width checks start at a 900-pixel viewport height; long archive captures expand the viewport height for a single compositor frame. The panel itself fits the viewport and scrolls its content, with completion controls kept visible.
- Search, filter and sort browser cases allow only same-origin GET/HEAD traffic. Repository snapshots verify that using these tools does not alter saved originals, takes or accepted chapters. Blue Door and the fictional story titles remain exact.

Artifact SHA-256: `e26460a5aef705bb334e696e26bfeee49171129751cff97d0c44a8bcb3f1869f`.

[Verification and versions](All-files-tools/verification.json), [browser scenarios](All-files-tools/browser-summary.json), [packaged checks](All-files-tools/packaged.json), [admission checks](All-files-tools/admission.json), [fictional screenshot gallery](All-files-tools/gallery.md).

## Commands and isolation

Implementation and builds ran in `/private/tmp/days-retold-files-01a2b834/source`, with separate HOME, Gradle home and offline npm cache. Java and tests used cleared environments. No real key was read. Shared build outputs and caches were not write targets.

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test e2e/file-tools.spec.ts e2e/journal-workspace.spec.ts --reporter=json
node node_modules/playwright/cli.js test --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19598 --report /private/tmp/days-retold-files-01a2b834/packaged.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19599 --report /private/tmp/days-retold-files-01a2b834/admission.json
```

Browser checks used the isolated mock JAR on `http://127.0.0.1:19597`, the existing Chromium installation and native-browser sandbox permission. The final immutable copy is `/private/tmp/days-retold-files-01a2b834/release-final/app.jar`; browser-test navigation waits were the only changes after the application build, and final TypeScript checks passed.

The initial snapshot guards 6,495 public files, 67 retained private files and the shared packaged JAR. A guarded transfer checks destination hashes immediately before replacement. Only the reviewed archive UI, affected tests, page-turn safety correction and this report/evidence are transferred. The live server on port 18657, all reservations and the shared JAR remain untouched. The existing mock UI preview on 19367 is updated from the immutable tested JAR.

## Limits

These are Chromium responsive browser checks. Physical phones, Safari, real microphone capture, live transcription/translation/narration quality and hosted HTTPS were not retested. The existing Vite main-bundle size advisory remains; its limit was not raised. No publishing or deployment occurred, and no live grant was opened or extended. The archive is ready for local visual review.

Final transfer verification: 6,487 unrelated public files, all 67 retained private files and the shared JAR match the starting hashes; every transferred source/test file matches the isolated checkout. [Transfer result](All-files-tools/transfer.json), [preview metadata](All-files-tools/preview.json).

The [compact archive preview](http://archive-review-01a2b834.localhost:19367/files) is open in a fresh in-app browser tab with one fictional saved original. Existing user tabs and their local content were not read or modified. This preview uses mock services.
