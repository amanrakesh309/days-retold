# Diary action hierarchy

29 December 2026 · Days Retold · local UI polish

Diary now groups Edit (or Resume edit), Twist this and Delete beside the saved-entry heading. They remain quiet underlined actions. The chapter action comes after the original and saved retellings, aligned to the bottom right as the primary glass CTA. Its existing state-dependent labels and routes remain: Make a book chapter, Add to my book, Update book preview or Read chapter. Supporting copy precedes the button. The secondary + control replaces the large Write today button and keeps its localised accessible label and hover explanation.

The original is unchanged. Twist still opens review before processing; chapter creation and acceptance remain explicit. Delete still previews its impact and requires confirmation, and cancellation returns focus to Delete in its new position. Returning from story review restores focus to the correct opener. Today’s saved page and its New entry action are preserved. The UI source-of-truth Diary row reflects this authorised hierarchy.

Implementation is limited to the Diary/retelling presentation, a small plus icon, one translated group label and scoped CSS. Builds ran in `/private/tmp/days-retold-diary-actions-01a2b834/source` with separate HOME, Gradle home and offline npm cache, and cleared environments for Java/test processes. No real key was read; no live processing or credits were used.

## Verification

- Offline TypeScript, all 405 frontend tests in 54 suites, production Vite and combined `check bootJar` passed. All 247 JUnit tests in 40 suites and the provider-stub check passed.
- The full Chromium suite passed 131/133 scenarios. One new test matcher incorrectly matched `quiet-button` as a primary button; it was replaced by a check of the secondary appearance. An older return-scroll case assumed Twist this sat below a long original; it now uses the bottom chapter action’s stable opener ID, retaining the nonzero-scroll check while its label changes after generation. All three Diary action cases and that Hindi return-scroll case then passed. All 133 unique scenarios have passing latest results; this is not a single green full-suite run.
- Thirteen packaged health/capabilities, deep-link, safe API/error and profile/startup checks passed. Six admission checks passed, including offline zero-provider requests and missing live configuration failing closed.
- Seven fictional captures show 320, 390, 430, 768, 1440 and 1920 CSS pixel layouts and Hindi/200% CSS zoom. New checks cover action grouping, one Twist link, 44px targets, transparent secondary +, the primary chapter action’s bottom/right alignment, no horizontal overflow, exact original preservation, review-only navigation and return focus after Edit/Delete cancellation and story review.

[Verification and dependency versions](Diary-actions/verification.json), [browser results](Diary-actions/browser-summary.json), [packaged checks](Diary-actions/packaged.json), [admission checks](Diary-actions/admission.json), [fictional screenshots](Diary-actions/gallery.md).

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test --reporter=json
node node_modules/playwright/cli.js test diary-actions.spec.ts --reporter=json
node node_modules/playwright/cli.js test p2-story.spec.ts --grep T24 --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19628 --report /private/tmp/days-retold-diary-actions-01a2b834/packaged.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19629 --report /private/tmp/days-retold-diary-actions-01a2b834/admission.json
```

Chromium used the loopback mock JAR on port 19627, with the existing cached browser. New action/layout tests permit only same-origin GET/HEAD requests. The existing Hindi story-return check uses the mock story endpoint. JAR SHA-256: `8676cc899077b92bfb053f8af23ad7380cd451c45f9c7eb3996984ffb62f3be8`.

## Isolation and limits

The starting guard covers 6,606 public files, 67 retained private files and the shared packaged JAR. Transfer checks compare destination hashes before replacing only reviewed files. The separate live server on 18657 and every existing reservation remain untouched. Only this thread's mock UI preview on 19367 is updated after verifying its previous PID, command and immutable JAR hash. [Transfer metadata](Diary-actions/transfer.json) and [preview metadata](Diary-actions/preview.json) record the final state.

Responsive checks are Chromium emulation, not physical device or Safari verification. The existing header brand wraps tightly at 200% CSS zoom; the changed Diary controls remain accessible without horizontal overflow. No microphone, live language quality or Flash audio was retested. The existing Vite bundle-size advisory remains. No publishing or deployment occurred. This local UI change is ready for review.

Final verification: all 6,600 unrelated public files, all 67 retained private files and the shared packaged JAR match their starting hashes. Transferred code and tests match the isolated checkout. Native browser inspection confirmed the grouped secondary actions, bottom-right chapter CTA and + control in a fresh [mock Diary preview](http://diary-actions-review-01a2b834.localhost:19367/diary) with fictional content. That page is left open. Existing user tabs were not read, reloaded or modified.
