# Days Retold · UX polish A

27 December 2026 · UX-01 and UX-02 from the [recorded review](checkpoint-3/UX-polish-review.md).

## Result

After saving, Today shows the date, a compact **Saved entry** heading, selectable read-only prose and a visible **Edit** control. **Twist this** is the filled primary action; **New entry** is outlined and **Done** is a text link. Opening Twist this still opens the existing sharing review and makes no processing request. The same primary action and saved heading appear when reopening an original in Diary. Existing retellings have a separate labelled navigation row.

Edit opens the existing staged editor. Cancel restores the exact original, including whitespace, Hindi and literal control-like text. Save errors keep the editor open, including an attempted save without changing the text. Focus moves to the saved heading after save, to the textarea on Edit, back to Edit after cancelling in Diary, and back to Twist this after returning from review.

Global clear is inside the native, keyboard-operable **Diary options** disclosure. The browser/shared-profile notice stays visible. Clear still opens the existing confirmation, explains the consequences and preserves the separate sample workspace. Entry deletion remains separated from the primary task by its existing rule and confirmation.

These presentation changes agree with the plan and UI brief. No material contract conflict was found. This pass implements review phase A only; phases B–D remain separate work.

## Protecting the other thread

Implementation and all builds ran in `/private/tmp/days-retold-saved-entry-01a2b834/source`, copied from the current working tree rather than an older commit. Dependencies, Gradle caches, browser binaries, browser profiles, logs and server ports were isolated. Real environment files, private configuration and runtime/ledger data were excluded. Server/build launchers inherited only PATH, HOME, TMPDIR and LANG, then supplied the Java and isolated Gradle locations.

The shared branch, index, existing build output, P7 reports/candidate and runtime configuration were not changed. Before transfer, all six existing destination files matched their captured baselines. After transfer, the copied files matched the verified source byte for byte, and all 314 other snapshotted source files were unchanged. See the [transfer verification](UX-A/transfer-verification.json). The pre-existing P5 browser-test changes are preserved; its only additional edit opens Diary options before Clear. No server, contract, storage, StoryFlow, reader, global stylesheet or dependency-file change belongs to this pass.

Changed implementation: `EntryEditor.tsx`, `EntryRetellings.tsx`, `Diary.tsx`, `WorkspaceControls.tsx` and two new component stylesheets. Added `saved-entry.spec.ts` and a fictional screenshot capture tool; adjusted the two existing clear-flow tests for the disclosure.

## Verification

| Check | Observed result |
| --- | --- |
| Combined Gradle check + packaged JAR | Passed |
| JUnit/MockMvc | 178 tests, 32 suites, zero failures/errors |
| Frontend type check and Vitest | Passed; 295 tests across 35 files |
| Production frontend and final JAR rebuild | Passed |
| Main Chromium suite | 72 passed, zero skipped/flaky/failed |
| Existing P7 translation workflows | 5 passed using intercepted fictional responses |
| Packaged runtime verification | 13 scenarios passed: health/capabilities, six UI deep links, safe JSON errors, profile conflicts/unknown profile, missing live configuration, CSRF/origin/mode admission and ignored environment-only enablement |
| Paid-client protection | Existing mock wiring/startup tests passed; packaged checks made zero paid-provider requests |
| New saved-entry checks | 10 passed: action hierarchy, exact originals, staged edit/cancel/save, failed save, New entry/Done, review/focus return, options/confirmation and five layout widths |
| Screenshots | 24 short-entry/native-zoom captures and 15 long-text captures |
| Paid traffic | Zero new provider calls to paid hosts; zero Sarvam credits |

Final isolated JAR SHA-256: `88b6b2e53910e2ffe2eae471af89fddfa1a6c498b3ed19ab3c308b9d11affe23`. The final packaged smoke report and visual captures identify this same artifact. JUnit/Vitest ran with the same application logic; the subsequent final rebuild changed only the Done link's minimum touch width to 44px. Browser checks and packaged smoke were rerun on that final build.

Evidence: [verification summary](UX-A/verification.json), [72 browser results](UX-A/browser-tests.json), [five P7 browser results](UX-A/p7-browser-tests.json), [packaged scenarios](UX-A/packaged-verification.json), [capture metadata](UX-A/browser-capture.json), and [visual inspection](UX-A/visual-review.json).

Representative screenshots: [390px saved](UX-A/screenshots/390-saved.png), [320px saved](UX-A/screenshots/320-saved.png), [desktop saved](UX-A/screenshots/1440-saved.png), [reopened original](UX-A/screenshots/1440-diary.png), [edit state](UX-A/screenshots/390-editing.png), [320px clear confirmation](UX-A/screenshots/320-clear-confirmation.png), and [native 200% actions](UX-A/screenshots/zoom-200-saved-actions.png).

## Commands and versions

Observed: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle wrapper 9.8.2, Node 26.12.1, npm 11.20.0, React/React DOM 19.3.1, React Router 7.18.8, Dexie 4.4.7, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Playwright 1.66.1 and Chromium 161.0.8219.4. Existing pins were retained; compatibility was exercised by the type checks, tests and production/combined builds.

Build commands ran in the isolated source with the allowlisted environment described above:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
./gradlew --offline --no-daemon webBuild bootJar --console=plain
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 18128 --report /private/tmp/days-retold-saved-entry-01a2b834/packaged-verification.json
```

Browser commands ran with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:18127` and `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/days-retold-saved-entry-01a2b834/browsers`:

```sh
# From web; JSON reporter destinations were isolated alongside the source copy.
./node_modules/.bin/playwright test e2e/foundation.spec.ts e2e/p1.spec.ts e2e/p2-story.spec.ts e2e/p3.spec.ts e2e/p4.spec.ts e2e/p5.spec.ts e2e/p6.spec.ts e2e/p7-offline-book.spec.ts e2e/saved-entry.spec.ts --workers=1 --reporter=list,json
./node_modules/.bin/playwright test e2e/p7-translation.spec.ts e2e/p7-local-translation.spec.ts --workers=1 --reporter=list,json --output=/private/tmp/days-retold-saved-entry-01a2b834/p7-test-results
# From the source root.
node tools/capture-saved-entry-polish.mjs
```

For local reproduction after building, launch mock explicitly and use the same loopback origin for checks:

```sh
/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=mock --server.address=127.0.0.1 --server.port=18127
```

The initial forced-offline npm install lacked a cached `xmlchars` archive; normal registry installation in the isolated cache resolved it. Initial browser attempts found no global Chromium, then encountered the macOS sandbox launch restriction. Final browser runs used downloaded isolated binaries and authorised execution outside the sandbox. The first layout run found a 37.8px-wide Done target; the final 44px minimum passed at every width. Confirmation captures use actual viewports because full-page captures of fixed dialogs produce stitching artifacts. These attempts are not counted as passing application checks.

Build warnings remain: the existing frontend bundle exceeds Vite's 500kB warning threshold; existing Java tests use deprecated APIs and the JVM reports its test instrumentation warning. They did not fail the checks.

## Limits and next pass

Observed browser layouts: 320, 390, 430, 768 and 1440 CSS pixels, including short and long fictional text and Hindi. Native Chromium 200% page zoom was selected in browser settings and verified through viewport/device-pixel-ratio changes. Keyboard focus and dialog cancellation were exercised. No physical phone, screen-reader session, live model, real transcription, hosted deployment or audio-quality evaluation is claimed. P7 translation provider results were intercepted simulations; virtual microphone tests are not physical-device evidence.

A fresh tester has not repeated the review, so improved discoverability is a design outcome rather than a measured usability result. Phase B can proceed with composer and story-review density/sharing polish; phase C covers honest mock recording expectations and reader action order. Existing live/P7 readiness remains governed by its own report. No commit, push, publishing or paid session was performed.

Suggested commit: `Polish saved entry state and make Twist this primary`.
