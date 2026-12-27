# Days Retold · Compact editor and story review

27 December 2026 · Review phase B (UX-04–UX-06), plus the requested recording placement and UX-03 demo clarification. Follows the [review](checkpoint-3/UX-polish-review.md) and [saved-entry pass](UX-A-report.md).

## What changed

The composer starts at a 150px writing area instead of the former 300/310px minimum. It grows with writing, retains vertical resizing and scrolls internally for long entries without limiting local original length. Record, draft status and Save are inside the writing border. Recording and transcript controls expand only while that task is active. The selected task gets the filled action while the ordinary Save action becomes secondary during recording/review. Today’s collapsed Story settings now follows the editor.

An actual Chromium pointer drag expanded the writing area from **150px to 222px**; typing afterwards preserved 222px. Short fictional writing and Save fit together at 320, 390, 430, 768 and 1440px. The storage-unavailable writing path also uses the compact field while retaining its warning and unsaved buffer.

Story review uses one row of labelled native style/language selects. **Words to retell** says “Edit or shorten this copy. Your saved entry will not change.” It grows within a compact bound, supports manual resize and has Expand/Compact controls. World/memory controls live under **Story settings**; optional name correction and required named details live under **Advanced story options**. Closing either disclosure preserves its choices. The actual world, selected continuity scope, name correction and named requirement remain visible in the sharing summary. **Create story** sits beside **Sharing details**, which exposes the exact outgoing fields. Comedy still sends no fantasy context.

The existing named-detail contract, omission checks, revision guards, prior-preview preservation and explicit chapter acceptance are retained. Correct a name opens the advanced disclosure and focuses the correction field. Reader presentation and book-action ordering belong to the remaining polish pass.

## Why Transcribe returned unrelated text

The owner confirmed that Transcribe always returned the same unrelated example. The fixed mock transcriber returns the bundled fictional transcript for every valid clip. This is configured demo behaviour, not evidence of a failed live recognition request.

Read-only capabilities checks during diagnosis found:

| Existing app | Observed mode | Transcription |
| --- | --- | --- |
| Loopback 8093 | mock | Enabled fixed fictional example; independent of recorded speech |
| Loopback 8087 | sarvam / restricted | Not allowed; operator login unavailable and unauthenticated |

The UI now explains **Demo: fixed transcript** before Record and states that speech is not transcribed in this mode. The existing mixed Hindi/English/Hinglish mode is selected by default in a **Speech language** dropdown; the alternative is **One language (auto-detect)**. These map to the existing `codemix` and `transcribe` modes, without introducing an unsupported language-forcing parameter. Choosing a mode sends nothing. Transcribe still explicitly sends only the clip after the destination/cost explanation; insertion and saving remain separate choices.

A non-retryable API failure now removes the failed clip and shows its safe error without offering Retry transcription for that clip. Retryable failures retain the explicit retry path. Typed words stay intact in both cases.

Real speech transcription still requires a separately enabled, authorised Sarvam session. This pass did not enable or reuse a live grant, read a real key file, change the two existing apps, or make a paid call. [Diagnosis evidence](UX-B/transcription-diagnosis.json) contains only non-secret capabilities metadata and source references.

## Verification

| Check | Observed result |
| --- | --- |
| Combined Gradle check + production frontend + JAR | Passed on final application source |
| JUnit/MockMvc | 178 tests in 32 test-result files; zero failures/errors |
| Frontend type check / Vitest | Passed; 297 tests across 35 files |
| Full Chromium suite | 80 passed; zero skipped, flaky or failed |
| Packaged runtime verifier | All 13 scenarios passed: health/capabilities, known deep links, safe JSON for unknown APIs, profile conflicts/unknown profiles, missing live config, security/mode admission and environment-only enablement protection |
| Capture/transcription | Browser virtual microphone, real WAV preparation, explicit consent, editable fixture insertion, cancellation, timeout, stale source and changed mode exercised; no physical microphone or live accuracy claim |
| Reviewed sharing | Exact originals, native choices, comedy isolation, hidden-choice summaries, omitted memory, named-detail enforcement, stale requests and prior-preview preservation passed |
| Other P7 flows | Existing offline Blue Door and simulated translation/stop/correction checks passed |
| Layouts | 320, 390, 430, 768 and 1440px; native 200% Chromium page zoom; long text and Hindi; 46 fictional screenshots |
| Paid traffic | Zero new paid-provider requests; zero Sarvam credits |

Final isolated JAR SHA-256: `dc9d64ab36f360b35678f1f79525fd2be6477f238dd89e8c43d36a3148b1f135`. The final browser capture and packaged smoke report identify that same artifact. The last capture-only changes added manual resize/Expand checks and reset the scroll before full-page screenshots; application source was unchanged after the final passing build and browser run.

Evidence: [summary and source hashes](UX-B/verification.json), [combined build](UX-B/combined-build.txt), [80 browser results](UX-B/browser-tests.json), [packaged scenarios](UX-B/packaged-verification.json), [capture metadata](UX-B/browser-capture.json), [visual inspection](UX-B/visual-review.json), and [transfer verification](UX-B/transfer-verification.json).

Representative views: [390px editor](UX-B/screenshots/390-writing.png), [320px Transcribe](UX-B/screenshots/320-transcribe-ready.png), [editable fictional transcript](UX-B/screenshots/390-transcript.png), [390px review](UX-B/screenshots/390-review.png), [desktop review](UX-B/screenshots/1440-review.png), [closed advanced choice](UX-B/screenshots/320-advanced-summary.png), [long entry](UX-B/screenshots/320-long-writing.png), [expanded copy](UX-B/screenshots/320-review-expanded.png), and [200% actions](UX-B/screenshots/zoom-200-actions.png).

Initial checks exposed outdated test locators for the renamed field, native selects and relocated controls. Those tests now follow the visible workflow, retaining their payload/original/contract assertions. Type checking also caught an incorrect error-property reference before any browser verification. All affected checks were rerun successfully. A full-page capture artifact involving the fixed skip link was resolved by capturing from scroll zero; native-zoom images remain actual viewport captures.

Existing build warnings remain: Vite’s frontend bundle-size warning, deprecated API use in existing Java tests and the JVM’s instrumentation warning. No dependency was added or upgraded.

## Isolation and reproduction

All implementation, dependency writes, browser profiles, logs and builds used `/private/tmp/days-retold-composer-01a2b834/source`. Build/server launchers used an allowlist of PATH, HOME, TMPDIR and LANG plus the explicit Java/isolated Gradle settings. Private environment files, config and runtime/ledger state were excluded from the source copy. Test apps used only ports **18137/18138**. The existing apps on **8087/8093**, shared build output, P7 candidate, live launchers, ledger, branch and index were left untouched.

Before transfer, all 12 existing destination files matched their starting hashes and every new destination was absent. After copying, the transferred files matched the verified source byte for byte and the other 313 snapshotted files were unchanged. Pre-existing P7 changes in shared files are retained. The transfer receipt records this verification. This task’s servers were stopped after the checks; the separate JAR, source, logs and fictional evidence are retained. Changes consist of the composer/review/recording UI, three new UI/component files, current test-locator/behaviour checks, one new browser spec and the fictional capture tool. Server, contracts, domain, storage, global stylesheet, dependency files and P7 runtime configuration are unchanged by this pass.

Observed versions: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle wrapper 9.8.2, Node 26.12.1, npm 11.20.0, React/React DOM 19.3.1, React Router 7.18.8, Dexie 4.4.7, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Playwright 1.66.1 and Chromium 161.0.8219.4. Existing pins were exercised together by the builds and tests.

Commands, run inside the isolated source with Java 21 and its own Gradle cache:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 18138 --report /private/tmp/days-retold-composer-01a2b834/packaged-verification.json
```

Browser commands used `PLAYWRIGHT_BASE_URL=http://127.0.0.1:18137` and `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/days-retold-composer-01a2b834/browsers`:

```sh
# From web; JSON reporter output stayed beside the isolated source.
./node_modules/.bin/playwright test --workers=1 --reporter=list,json
# From the source root.
node tools/capture-composer-polish.mjs
```

To run the verified artifact without replacing the other thread’s build:

```sh
/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java -jar /private/tmp/days-retold-composer-01a2b834/source/server/build/libs/twisted-diary.jar --spring.profiles.active=mock --server.address=127.0.0.1 --server.port=18137
```

## Limits and next work

Browser viewport and virtual-microphone checks are not physical-phone, real-speech, screen-reader or live-model verification. The source of the repeated example is established; fresh live transcription accuracy/latency remains untested here. Native page zoom was selected through Chromium settings and checked through viewport/device-pixel-ratio changes. A new participant has not repeated the usability review, so improved discoverability has not been measured.

Phase C’s remaining work is fantasy reader action order and compact source/audio-unavailable presentation (UX-07/UX-08), followed by the new-tester walkthrough. No commit, push, publication, submission or paid session was performed.

Suggested commit: `Compact the composer and simplify reviewed story sharing`.
