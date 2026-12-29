# Days Retold · full-feature live testing

Local implementation and offline verification, 28 December 2026.

The current polished application is packaged for an explicitly approved live session: transcription, fantasy and voluntary comedy, title/scene translation, and **Bulbul v4 Flash Listen**. The owner authorised **5 new credits shared by all four services**, with all previous reservations retained, and separately selected Flash. The [launch script](../../tools/run-days-retold.py) is prepared; a real provider key has not been read and the live server has not been started.

[Verification](Live-App/build-verification.json) · [Browser results](Live-App/browser-tests.json) · [Fictional screenshots](Live-App/index.html) · [Preservation receipt](Live-App/isolation-verification.json).

## Why the repeated transcription appeared

The app opened for UI testing on port **18567** runs the `mock` profile. `fixtures/service-examples.json` supplies the fixed Sthira transcript, independently of the recording. A 90-second clip is split into three 30-second requests; that profile returns the same fixture for each part. The displayed repetition therefore did not establish a live speech-recognition failure. No Sarvam request was sent by that preview.

The existing browser code correctly joins separate part responses with real paragraph breaks. A new browser regression prepared 90 seconds of synthetic PCM, uploaded three distinct parts only after consent, and inserted three distinct intercepted responses only after the writer chose **Insert transcript**. This establishes the request/review path, not physical microphone performance or speech accuracy. A fresh recording is needed in the live tab; the earlier successful mock flow cleared its in-memory clip.

## Live narration contract

Schema-2 private grants can explicitly approve `NARRATION`, a Flash rate, the model, a reviewed catalogue revision, and exact speaker/language pairs. Schema-1 grants remain unchanged and cannot acquire narration. Environment variables alone still cannot enable paid processing. Pro remains disabled, and there is no automatic model, speaker or provider fallback.

The official REST guide documents `bulbul:v4-flash`, `language_code`, `speaker`, MP3 output and a base64 `audios` response. The existing adapter validates and fully decodes that response before returning it. [Sarvam REST guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api).

The explicit catalogue selection is below. “Verified” here means the speaker/language pair was checked in the published catalogue; account access, intelligibility and voice quality have **not** been tested live. No catalogue audio was fetched or played. [Sarvam voice catalogue](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices).

| Language | Display name | Exact speaker |
|---|---|---|
| English | Sanchita | `sanchita_en_companion` |
| English | Aparna | `aparna_en_edtech` |
| Hindi | Anand | `anand_hi_documentary` |
| Hindi | Roopa | `roopa_hi_companion` |

The API exposes only approved pairs after operator authentication. Flash uses plain delivery. The reader filters voices by the displayed passage's language, validates matching MP3, and retains the existing text/language/voice/model/format/revision cache identity. Revoked or expired access hides paid voices and operations while exact saved audio remains replayable locally.

## Budget and launch

The private launch bundle retains the existing ledger identity, **sequence 49**, **22 operations** and **14.683747 reserved credits**. The new session can reserve at most **5.000000 additional credits**, giving an absolute reserved ceiling of **19.683747**. Its additional operation ceiling is 32 and its lifetime is one hour. The grant is one-use; expiry, shutdown, ledger failure or exhaustion closes it without refunds, resets or a restart.

Reservation bounds retain the previously confirmed account conversion and twice the current public ex-GST PAYG rates. Public pricing reviewed on this date lists Saaras at ₹0.49/minute and Flash at ₹2/1,000 characters; configured bounds are ₹0.98/minute and ₹4/1,000 characters respectively. Translation and LLM bounds remain unchanged. A 90-second transcription reserves up to **1.47 credits**; a 120-second clip reserves up to **1.96**. Translation and missing narration parts draw from the same cap. These are conservative reservations, not a claim of an observed provider invoice. [Sarvam API pricing](https://www.sarvam.ai/api-pricing), [credit/pricing guide](https://docs.sarvam.ai/api/getting-started/pricing).

`--check` validates pinned artifacts, all retained private guards, the exact baseline, and the free live port. It opens only a disposable H2/anchor copy because opening H2 can itself write during recovery. Original file hashes stayed unchanged after the actual preflight. No live grant, key prompt, paid client or provider request is created by this check.

The launcher drops inherited Spring, proxy, Java-agent and provider overrides. Only the owner's hidden Terminal entry supplies the key to the new child process environment; the key is never written to a file, command argument or log. The already-created operator hash is reused without exposing or changing the password. Child shutdown targets only this launcher's process. A busy port is refused.

Run from the owner's Terminal:

```sh
cd '/Users/amuyo/Documents/ChatGPT/Twisted Diary'
python3 tools/run-days-retold.py
```

Enter the key privately at the hidden prompt. Once it reports ready, open [the live operator page](http://days-retold-01a2b834.localhost:18657/operator), sign in as `operator` with the existing temporary password, and return to writing. Keep that Terminal open. A separate Terminal may run `python3 tools/run-days-retold.py --stop` to request this child's shutdown.

This host has its own browser storage. Existing entries remain in their existing origins; no private diary or profile was imported or reset. Record a new clip on this host for the live speech check. Login and key entry submit no writing or recording.

## Verification and evidence

| Check | Observed result |
|---|---|
| Combined offline build | `check bootJar` passed; frontend typecheck and production build passed |
| JUnit / MockMvc | **244 passed**, zero failures/errors/skips |
| Vitest | **358 passed across 41 files** |
| Chromium browser regression | **99 passed**, zero skipped/unexpected/flaky |
| Launcher tests | **12 passed**: exact cap, one-use session, copy-only ledger checks, prior-file guards, occupied port, private key handling and child cleanup |
| Packaged JAR profiles/routes/security | **13 passed**; paid processing stayed closed despite dummy enablement flags |
| Packaged live admission | **6 passed** using fictional grants and keys; zero authorised paid clients/requests |
| Actual retained-ledger preflight | Passed; all **43 original private guards** remained unchanged |
| Localhost sign-in | Fresh Chromium context: fictional account login, reload and logout passed with Secure, HttpOnly, SameSite Strict, host-only cookie |
| Host isolation | Nine synthetic other-host cookies retained; no owner cookies inspected or changed |
| Responsive live controls | 390px and 1440px screenshots inspected; no horizontal overflow |
| Real paid services | **Not run**; no real key, physical microphone, account voice access, audible live narration or model-quality verification |

The new browser checks intercept every processing POST. Their translated title/scene fixture preserves **Blue Door** exactly, uses matching English and Hindi narration voices, and replays matching silent MP3 from the browser cache after simulated paid access closes. The supplied audio is a silent decoder fixture, not generated speech. These screenshots depict simulated live capabilities and fictional prose.

Versions: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8, Playwright 1.66.1 and Chromium 161.0.8219.4. Dependency lockfiles are unchanged. The final private JAR SHA-256 is `87ef83a8fe5047c8683c674047c6cbbf9f681adc8899cbd773ea8db5985c2a3e`.

Commands ran from `/private/tmp/days-retold-live-app-01a2b834/source` with a task HOME, sanitised environment and offline caches:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
python3 tools/run-days-retold.test.py
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18647 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18648 --report /private/tmp/days-retold-live-app-01a2b834/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18649 --report /private/tmp/days-retold-live-app-01a2b834/admission-verification.json
node tools/check-live-app-host.mjs
```

The host check used its own keyless, grantless `sarvam` fixture on port 18656. The final `python3 tools/run-days-retold.py --check` ran from the shared project only after the guarded transfer and again left original ledger files unchanged.

## Preservation and readiness

Implementation, builds, dependencies and browser tests used an isolated copy. Five existing implementation/test files were updated after hash comparisons; only this task's new files, private bundle and evidence were added. **1,749 unrelated public files**, every one of the **43 prior private guards**, and the shared build artifact stayed intact. Existing preview servers and owner tabs were left untouched. The temporary keyless test servers were stopped by matching their own port, command and isolated working directory.

The four source-of-truth documents still match their previously read hashes. This follow-up is within the owner's explicit paid-testing and Flash authorisation. It adds no server diary persistence, storage migration or automatic provider fallback. Earlier approved behavior remains: world descriptions at 500 characters, diary/excerpts at 2,000, recording up to two minutes, **Done** primary after saving, and explicit review before book acceptance. The standing Pro restriction remains in force. No material unapproved conflict was introduced.

The live session is ready for private key entry and operator sign-in. Actual transcription accuracy, native Hindi/title/scene quality and Flash voice access/quality remain pending that live session. No publishing, pushing, deployment, submission or external messaging occurred. **Zero credits were used in this implementation and verification pass.**
