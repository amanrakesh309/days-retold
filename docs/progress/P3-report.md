# P3 · Capture, translation and reading

**Status: P3 implemented and verified in fixture mode; approved speech audio remains unavailable · 25 December 2026 IST.**

Before P3, the owner authorised publishing P2. Committed the reviewed source and fictional evidence as [`1cca21a`](https://github.com/amanrakesh309/days-retold/commit/1cca21a9b821feb6ca0e150979fd3b26c9508787), `feat: add reviewed retellings with local story generation`, fast-forwarded `main` and pushed it. A remote-ref check matched the exact commit. Fresh P2 checks passed: 43 JUnit, 103 Vitest and 27 packaged browser tests. The separate plan/rules modifications and three new hackathon documents were preserved outside that commit.

The owner has now authorised committing and pushing P3 before P4. This report records the reviewed P3 implementation and its pre-publication verification; the exact published commit will be recorded in the P4 report.

## Implemented

- Explicit Record permission, supported MediaRecorder format probing, Stop/Cancel, a 30-second cap and microphone-track cleanup. The browser decodes its actual complete recording, renders mono 16 kHz audio locally and encodes a canonical PCM16 WAV. Compressed bytes are never relabelled as WAV.
- Explicit transcription consent, mode selection, a fixed fictional transcript labelled independent of the recording, editable review and explicit insertion after the current draft. Save entry remains a separate action. Permission/decoding failures leave typing available.
- Recording buffers remain in memory. Success, discard, cancellation, source change and leaving release them; a failed request may retain the consented WAV on the page for explicit retry. No microphone recording enters IndexedDB.
- Mock/local WAV transcription and exact paired translation endpoints with expected-mode and UUID checks. The server validates canonical headers, actual byte/sample counts and the 960,044-byte/30-second ceiling before using a fixture. Translation input is bounded to 1,000 Unicode code points, output to 4,000, and transcript output to 8,000. Unknown fields, malformed Unicode and unsafe generated control text fail safely.
- Translation sends only the generated scene and its language pair. The source title, prose, take identity and book remain intact. A cached translation reopens locally; unsupported prose has no unrelated substitute.
- A reader player with narrator preferences by diary/style/language, plain/directed eligibility, ordered preparation, pause/resume/replay, cancellation, local browser locks and explicit missing-part retry. Selection, deletion and revision changes invalidate late work. Media URLs and event handlers are cleaned up.
- Exact replay identity includes diary, take, full displayed text, language, provider, model, voice, format, delivery, rules, part index and final script. Storage rechecks the source/take/translation revisions and deterministic part plan. Translation replacement clears only alternate-language audio. Cache limits are 5 MiB per clip and 20 MiB per diary, with old replay evicted before local storage retry.

## Approved-audio boundary

The [approved recording manifest](../../fixtures/approved-audio-manifest.json) remains empty. No candidate Bulbul voice has been exposed, no speech audio was synthesized or fetched, and no unrelated recording is played. Production shows **Listen unavailable**. Cached replay is a local capability, independent of fresh processing availability; any future matching clip must carry its real provider/model metadata and pass binary/decode checks.

The queue and selection tests use isolated synthetic byte fixtures and injected media/decoder adapters. They exercise state, cache and cancellation, and establish no spoken narration, audition, Pro eligibility or voice quality. The public sample makes no processing POSTs. P4 owns narration dispatch, paid adapters, operator/CSRF controls and the spending ledger; none was added in P3.

## Verification

The first new packaged browser check was observed failing against the P2 JAR because Record did not yet exist. The updated runtime matrix also failed against P2’s capability list. Storage, capture, service and player changes followed observed red→green checks. Review identified and fixed the draft-revision capture guard, asynchronous playback-error path, translation deadline, narrator preference scope and replay-timestamp failure path before final verification.

| Check | Final observed result |
| --- | --- |
| Backend JUnit/MockMvc | **59 passed**, 13 classes, zero failures/errors |
| Frontend Vitest | **181 passed**, 24 files |
| TypeScript and production frontend | **PASS**, Vite built 67 modules |
| Loopback fixture test | **1 passed** |
| Combined `check bootJar` | **PASS** |
| Packaged browser suite | **35 passed**, final run 8.7 seconds |
| Runtime/profile matrix | **13 scenarios passed**, with absent/dummy keys, conflicting/unknown profiles and rejected non-loopback configuration |
| Virtual-device capture | **PASS**: actual browser recording → decode → mono 16 kHz PCM16 WAV → consented fixture response → edited insertion → explicit save/reload |
| Permission/cancel/decode/mode failures | **PASS** in isolated browser faults; typing stays available and rejected/cancelled clips are not uploaded |
| Thirty-second cap | **PASS with simulated clock** and virtual capture; canonical upper bounds also verified in encoder/server tests |
| Translation | **PASS with paired fixtures**: scene-only payload, preserved title/source/take/book, local reuse after reload, deletion during a pending response |
| Queue/cache/selection | **PASS with injected media/decoder adapters**, including failed part two, missing-only retry, cached reconstruction, late events and local annotation failure |
| Layouts | **20 fictional screenshots** at 320, 390, 430, 768 and 1440 px; controls/disclosures/Hindi marks inspected |
| Clean-source build | **PASS**, no prior outputs or node modules; dependency caches reused; exact matching JAR |
| Paid provider clients/requests/credits | **ZERO**; Bulbul and fresh narration remain disabled |

Final JAR SHA-256: `ef56e48f58845bf101a91ac742230b35a5031d711979f558a986b069e74071b6` (**22,227,273 bytes**). The runtime matrix, screenshot manifest and clean-source report identify this same artifact. The P3 verification app ran in default **mock** mode at **http://127.0.0.1:8087**.

Evidence: [verification-summary.json](P3/verification-summary.json), [runtime-verification.json](P3/runtime-verification.json), [browser-capture.json](P3/browser-capture.json), [clean-source-build.json](P3/clean-source-build.json), [P3 browser cases](../../web/e2e/p3.spec.ts), [paired service examples](../../fixtures/service-examples.json), and local JUnit/Vitest reports.

The first full browser run passed 34 cases and hit a test-inspection limitation: Chromium’s protocol omitted Blob upload bytes. The corrected test observes WAV metadata at the real fetch boundary while letting the native request reach the strict server endpoint. The final full run passed all 35. One clean build exposed an older recovery-test race against a replaced volatile editor; waiting for the actual recovered storage-backed field fixed it, and the final clean build passed.

Full-page captures initially painted an off-screen fixed skip link over document content. A normal-viewport check observed **BODY focused**, skip-link bounds **−80 to −33 px**, and no visible overlay. Scrolling the isolated capture to the top before full-page screenshots removed the artifact without changing production CSS. Refreshed captures also use “1 second” correctly. All material remains fictional.

Nonfatal build notices include the optional `fsevents` install-script warning, an existing deprecated test API, JVM test class sharing and a Vitest environment-performance hint. No dependency upgrade or script approval was needed.

| Plan check | P3 scope and limits |
| --- | --- |
| T03 | **PASS for virtual capture/simulated faults**: denied permission, Stop/Cancel, deadline, decoder failure, track cleanup and no upload before consent. Physical microphone remains untested. |
| T04 | **PASS with fixed transcript fixture**: review retains “Do pass hue” and “Teesra abhi fix nahi hua”; insertion preserves earlier words and explicit save survives reload. No speech-recognition quality claim. |
| T05 | **PASS for exact paired negation fixtures** in English/Hindi. Real transcription and Mayura semantic quality remain pending live verification. |
| T08 | **PASS in simulated player/cache tests**: voice changes preserve written text and cached replay sends no new request. No narrator audition or heard speech claimed. |
| T15 | **PASS in injected failures**: part-two failure stops preparation, asynchronous playback errors recover safely, text and completed parts remain available. |
| T16 | **PASS**: pending translation/deletion browser case plus revision/reset/cancelled transaction checks cannot recreate removed records. |
| T25 | **PASS in fixture scope**: public sample sends no processing POST; duplicate actions merge; replay cache paths request no new audio. No paid client is available. |
| B03 | **PASS in controller/IndexedDB/media simulations**: failure on part two stops a three-part queue; explicit retry requests only parts two/three; reconstructed cached replay makes zero calls. Real clips are pending. |
| B05 | **PASS in selection/cache simulations**: language, voice, delivery, exact model/provider identity and stale deletion invalidate late work; microphone audio is never persisted. |

## Commands and limits

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew check bootJar --console=plain
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
npm run test:e2e
cd ..
node tools/capture-p3.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P3/runtime-verification.json
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME" --report docs/progress/P3/clean-source-build.json
```

Observed tools: Java **21.0.13.0.3**, Gradle **9.8.2**, Spring Boot **4.2.1**, Spring **7.1.1**, Jackson **3.1.9**, Node **26.12.1**, npm **11.20.0**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2**, Playwright **1.66.1**, Chromium **161.0.8219.4**, Python **3.15.2**, macOS **27.2.1**. No dependencies were added or updated. Browser API choices were checked against MDN’s [MediaRecorder support probe](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static), [complete-buffer decoding](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData) and [OfflineAudioContext](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext). Runtime support is probed and failures retain the text path.

Physical microphone, mobile Safari, HTTPS deployment, 200% browser zoom, virtual keyboard, real transcription/translation quality, approved narration, Pro/Flash audition and live spending remain untested. Virtual recording is distinct from a physical device, and injected playback is distinct from heard speech. No real Sarvam keys, paid requests or credits were used. P3 does not advance chapter acceptance or P4 live access. Typed boundaries and fixture evidence are ready for the next authorised phase; matching approved speech clips and real-provider quality evidence remain explicit gaps. Ongoing user-authored hackathon/post documentation was preserved unchanged and remains outside this P3 implementation.
