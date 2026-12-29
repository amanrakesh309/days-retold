# Diary binding, page turns and actions

29 December 2026 · local UI polish · public product: Days Retold

The diary now has Previous and Next controls at the bottom. Pages follow the saved local date and creation order, including recoverable written drafts. Next after the latest written page opens a blank writable page, reusing an existing empty page where possible. A blank final page cannot multiply empty drafts. Turning a page stages pending words without committing an original; Save entry remains explicit. Draft links use `?draft=…`; calendar and saved-entry links continue to use `?entry=…` and cannot open an uncommitted original.

Secondary actions stay as underlined text with transparent backgrounds, including on hover. Primary actions have a restrained translucent olive finish with an inset highlight and blur, with usable forced-colors styling. Hover/focus help uses a rounded rectangular panel and remains dismissible with Escape. The writing spread uses a raised metal spine, six rings in two groups and punched holes, following the supplied binder reference. The approved monochrome illustration, Instrument Serif / DM Sans fonts, paper texture and ruled text remain.

The redundant Today shortcut is removed from the date rail; the main navigation keeps Today. The current date appears on the left page, and the rail offers other saved dates only. With no other dates, the spread uses the available width. The quoted “Kept in this browser, in your own words…” paragraph is removed from the saved-entry screen. Storage disclosures remain in the existing privacy/settings surfaces.

The latest explicit requests supersede the older UI document's three-destination layout and earlier hover-white treatment. This change adds no provider operation, server diary persistence or paid feature. There is no storage migration.

## Draft and recording protection

Page turns wait for the queued staged writes. Storage failure or revision conflict leaves the current words visible. Double clicks cannot start two page turns. The repository validates that the workspace still exists before reading its pages or creating a draft; a reset rejects late writes without recreating the old workspace. Staged corrections preserve the saved original until Save changes. Opening a new page focuses the writing field, while a saved page focuses its heading.

Page controls wait while a temporary recording or transcript is active. Finishing the entry or discarding the clip releases them. This is verified with a simulated capture, not a real microphone recording. No microphone blobs are added to persistence.

## Verification

- Combined isolated `check bootJar`: passed. Java 21.0.13.0.3, Spring Boot 4.2.1 and Gradle 9.8.2; 247 JUnit tests across 40 suites.
- Frontend TypeScript check and Vitest: passed, 394 tests across 51 suites. A final type check also passed after test-only screenshot/expectation adjustments.
- Production Vite build and combined packaged JAR: passed. The existing main-bundle size advisory remains; its warning limit was not raised.
- 118 unique Chromium browser scenarios passed across the full suite and affected reruns. The full run passed 117/118; the remaining test still expected the former flat primary color. Its glass expectation was corrected and both limit tests passed. The five paper/hover scenarios were rerun for final screenshots. No application code changed after the verified build.
- Thirteen packaged health, capabilities, deep-link, JSON error and profile/startup scenarios passed, including missing live configuration and conflicting profiles.
- Six packaged live-admission checks passed. The provider stub test and JUnit factory guards passed. Zero paid provider requests and zero Sarvam credits used.
- Nineteen fictional screenshots cover saved, editing and Hindi-interface pages at 320, 390, 430, 768, 1440 and 1920 CSS pixels, plus rounded hover help. Horizontal overflow, minimum action targets, keyboard help, Escape, 200% CSS zoom, underlined/transparent secondary actions and glass primary actions are covered. Long Unicode limits remain 500 for world descriptions and 2,000 for diary entries/excerpts.

The browser scenarios additionally verify chronological page turns across date gaps, draft recovery after reload, archive counts excluding drafts, returning to a staged correction, double Next, a failed staged write, a workspace reset during a pending write, and exact preservation of Blue Door and the supplied fictional prose.

The screenshot helper captures long pages in one compositor frame at the same CSS width after the 900-pixel viewport layout checks; this avoids a beyond-viewport tiling artifact in software Chromium. These images are responsive browser evidence, not physical-device screenshots.

Verified immutable JAR SHA-256: `291605336637d6d9362e0929927d09ed3fc7c6a0b7891cc1d9fe0ce7eec8b14c`.

[Verification JSON](Binder-pages-and-controls/verification.json), [browser scenarios](Binder-pages-and-controls/browser-summary.json), [packaged checks](Binder-pages-and-controls/packaged.json), [admission checks](Binder-pages-and-controls/admission.json), [screenshot gallery](Binder-pages-and-controls/gallery.md).

## Reproduction

All work/builds ran in `/private/tmp/days-retold-binder-01a2b834/source` with a separate Gradle home, HOME and offline npm cache. The shared checkout's dependency caches and build outputs were not used as write targets. The environment was cleared before starting Java and test processes. No real API key was read.

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
cd web
node node_modules/playwright/cli.js test --reporter=json
node node_modules/playwright/cli.js test e2e/entry-limits.spec.ts --reporter=json
node node_modules/playwright/cli.js test e2e/paper-actions.spec.ts --reporter=json
cd ..
node web/node_modules/typescript/bin/tsc --noEmit --project web
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19588 --report /private/tmp/days-retold-binder-01a2b834/packaged-final.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19589 --report /private/tmp/days-retold-binder-01a2b834/admission-final.json
```

The browser commands used `PLAYWRIGHT_BASE_URL=http://127.0.0.1:19587` and the existing Chromium browser installation. Chromium required native-browser sandbox permission. Packaged verification used separate loopback ports; these are offline admission fixtures only.

## Isolation and limits

The initial snapshot guards 6,465 public files and 67 retained private files, plus the shared packaged JAR. Only the reviewed UI/navigation source, affected tests and this report/evidence are transferred. Destination hashes are checked before replacement; other thread changes are never overwritten. The shared JAR remains `287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc`. The existing live process on port 18657 and every reservation are retained. Only this task's mock preview on port 19367 is updated from an immutable copy of the verified JAR.

Physical phones, Safari, hosted HTTPS, acoustic transcription, live Hindi/translation quality and Flash narration were not retested in this UI pass. There was no publishing or deployment. The local UI is ready for visual review; live-session testing remains separate from this mock preview.

Final transfer check: 6,447 unrelated public files, all 67 retained private files and the shared packaged JAR match the starting hashes. All transferred application and test files match the isolated checkout. [Transfer result](Binder-pages-and-controls/transfer.json) and [preview process](Binder-pages-and-controls/preview.json).

A fresh in-app browser tab is open at [the fictional saved-entry preview](http://binder-review-01a2b834.localhost:19367/today?entry=b1341a4c-5f59-4275-9451-ac3c7495d005). The original user tabs were not read or modified. The preview is mock; live transcription and narration remain in the separate live session.
