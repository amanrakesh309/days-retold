# Diary writing flow and notebook polish

29 December 2026 · Days Retold · authorised local UI changes

Writing now autosaves a recoverable draft and shows its actual persistence state. **Save** is the single explicit commit: it preserves the original through the existing revision-checked Dexie repository and opens the same saved page with **Edit**. There is no second Done action. The saved URL survives reload. A two-step Draft → In Diary indicator shows the distinction; failed writes never mark the second step complete. Save does not request a story, transcription or narration.

This follows the user's latest change to the earlier Done-primary design. `docs/Twisted-Diary-UI.md` has been updated accordingly. The plan's separation between staged drafts and explicit original commits is preserved. No storage migration or server content persistence was added.

The notebook keeps a consistent frame at a given viewport size. It uses warm grained paper, a full-height central crease and metal binding, and more space between the rings and the text. Long writing, saved prose and recording reviews scroll within the page as necessary. Focused writing retains its ruled lines without a rectangle or resize handle; keyboard focus is indicated at the prompt. The writing page no longer shows View all files or From your last chapter. Existing story review/book continuity remains available in its own flow.

Actual saved dates appear as right-edge index tabs, including English ordinals such as 26th and 27th. No empty dates are fabricated. A tab waits for the current draft to be preserved, checks that the target original still exists in the same workspace, and refuses a page turn while a voice note or save is active. Previous/Next and New entry retain the existing explicit draft/page navigation.

Record and its settings now form one divided capsule. Recording options open in a compact rounded popover with language, transcript format and the after-stop preference. It stays within the viewport, contains keyboard focus, closes on Escape/outside click, and returns focus to its opener. Opening it does not increase the notebook height or issue a processing request. Existing persisted preferences and explicit transcription review/insertion remain intact. The Auto badge appears when the after-stop setting is enabled. Service/fixture disclosures remain where they are necessary to identify a stopped clip or transcript; idle-page explanations are kept out of the page.

A temporary voice note must be inserted or discarded before saving the original. This prevents silently losing the clip as the editor changes to its saved state. Raw recordings remain memory-only. The two-minute recording and 2,000-character writing limits are unchanged.

## Verification

- Offline combined `check bootJar`, production Vite build, TypeScript and all 405 frontend tests in 54 suites passed. All 247 JUnit tests in 40 suites and the provider-stub check passed.
- The full Chromium suite passed 129 of 130 scenarios. Its sole failure asserted the manual resize handle that this request removes. After updating that expectation, all eight affected scenarios passed. Two final capture cases passed after adding a correctly sized date-tab screenshot and Hindi zoom evidence. All 130 unique scenarios therefore have a passing latest result; this is not reported as a single green full-suite run. There were no skips or retries.
- Thirteen packaged health/capabilities, deep-link, API/error, profile and startup scenarios passed. Six admission checks passed, including zero paid requests in offline profiles and missing/unapproved live configuration failing closed.
- Twenty-one fictional screenshots cover writing, saved paper and recording options at 320, 390, 430, 768, 1440 and 1920 CSS pixels, with dated tabs and Hindi/200% CSS zoom evidence. Browser checks assert no horizontal page overflow, full-height binding, at least 24 pixels between the ring edge and writing area, unchanged notebook dimensions when options open, a compact options panel, and keyboard return focus.
- Tests inspect local persistence: draft autosave leaves no committed original, one Save commits the exact words, reload reopens that original, quota failures retain the words, edits stay staged until confirmed, and date navigation preserves an unfinished draft. Existing recording cancellation, multi-part transcription, stale-workspace and revision/conflict checks remain passing. Simulated 90-second transcription and Flash Listen use fictional intercepts, not live Sarvam.
- Native in-app browser inspection confirmed the paper/binding, draft status, settings panel and saved state with fictional text. No real microphone or paid provider was used.

Verified immutable JAR SHA-256: `68abbeef790b02e3f743f98f9b07d849ca824c210957fc536f3c9a2dd991449e`.

[Verification and versions](Diary-writing-flow/verification.json), [browser results](Diary-writing-flow/browser-summary.json), [packaged checks](Diary-writing-flow/packaged.json), [admission checks](Diary-writing-flow/admission.json), [fictional screenshot gallery](Diary-writing-flow/gallery.md).

## Commands and isolation

Implementation and builds ran in `/private/tmp/days-retold-writing-flow-01a2b834/source`, with separate HOME, Gradle home and offline npm cache. Java and test processes used cleared environments. No real API key was read and no credits were spent.

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test --reporter=json
node node_modules/playwright/cli.js test composer-review.spec.ts writing-flow.spec.ts --reporter=json
node node_modules/playwright/cli.js test writing-flow.spec.ts --grep 'real saved dates|200 percent zoom' --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19618 --report /private/tmp/days-retold-writing-flow-01a2b834/packaged.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19619 --report /private/tmp/days-retold-writing-flow-01a2b834/admission.json
```

Browser checks used loopback mock builds on 19617 (initial) and 19620 (final), the existing cached Chromium and native-browser sandbox permission. All new writing-flow cases permit only same-origin GET/HEAD requests. The immutable final JAR is `/private/tmp/days-retold-writing-flow-01a2b834/release-final/app.jar`. Only this task's mock preview on 19367 is replaced after matching its old PID, command and JAR hash; the separate live process on 18657 is preserved.

The starting snapshot guards 6,573 public files, all 67 retained private files and the shared packaged JAR. Only reviewed diary/recording UI changes, directly affected tests, the UI document and new report/evidence are transferred after checking each destination hash. Every existing reservation and the other thread's files remain retained. Final results are recorded in [transfer metadata](Diary-writing-flow/transfer.json) and [preview metadata](Diary-writing-flow/preview.json).

## Limits and readiness

Responsive checks use Chromium emulation. Physical phones, Safari and a full screen-reader audition were not observed. Live Hindi generation, title/scene translation, microphone recognition quality and Flash audio were not retested in this UI task. The existing Vite bundle-size advisory remains unchanged. There was no publishing, deployment or new paid authorisation. The UI is ready for local review.

Final transfer verification: all 6,552 unrelated public files, all 67 retained private files, every existing reservation and the shared packaged JAR match their starting hashes. Transferred source/test files match the isolated checkout. The updated [mock diary preview](http://writing-review-01a2b834.localhost:19367/today?entry=92ceffa4-f1e7-4984-8655-274ba03f94d2) is open in a fresh in-app browser tab with explicitly fictional words. The final compact recording panel, Save-to-Edit flow and reload of the exact saved page were observed there. Existing user tabs were not read, reloaded or changed.
