# P4 · Provider adapters and spending controls

**Status: implemented and verified against loopback stubs; production paid processing remains disabled · 25 December 2026 IST.**

The owner authorised committing and pushing P3 before this phase. The reviewed P3 source and fictional evidence were committed as [`3c39c92447e81aafc45a06bb69c8d73e5c42868b`](https://github.com/amanrakesh309/days-retold/commit/3c39c92447e81aafc45a06bb69c8d73e5c42868b), **`feat: add consented recording and fixture reading services`**, fast-forwarded to `main` and pushed. The remote branch reference matched that exact commit. Fresh pre-publication checks passed: 59 JUnit, 181 Vitest and 35 packaged browser tests. The separate owner-authored plan/rules and hackathon/post documents were preserved outside the commit.

The owner has now authorised committing and pushing P4 before P5. This report records the reviewed P4 implementation and its pre-publication verification; the exact published commit will be recorded in the P5 report. No deployment is authorised. Publication preserves the bundled upstream license verbatim, including its template's single trailing space; the application artifact is unchanged. The default mock application is running at http://127.0.0.1:8087. No real Sarvam key was opened, no paid host was contacted, and **zero credits** were used.

## Implemented boundaries

- Fixed REST adapters for `sarvam-105b`, `saaras:v4`, `mayura:v1`, `bulbul:v4-pro` and a separately selected plain `bulbul:v4-flash`. App WAV input remains raw `audio/wav`; the Saaras adapter builds multipart with the exact file bytes, explicit model, mode and language detection setting. Translation sends only its passage and language pair. Story output uses the shared schema, final assistant content and a 768-token output/reasoning cap.
- The only adapter construction path is an explicit programmatic rehearsal factory: literal loopback HTTP root, fictional credential and injected voice pairs. Transport constructors repeat these checks. The packaged bean is disabled in every profile. Environment flags, keys, operator login and ledger provisioning alone cannot grant processing access in P0–P6. No paid client or ledger is created in mock/local or default restricted mode.
- Spring Security operator form login, JSON session/API failures, session fixation protection, logout invalidation, fresh capability CSRF tokens, ten-minute sessions, HttpOnly/SameSite Strict cookies and Secure cookies in sarvam. Operator credentials are deployment username plus a validated BCrypt hash, with no generated password or provider-key binding. JSON and raw WAV POSTs require the same header token. Explicit origin checks, login and processing rate limits precede dispatch; expected-mode validation follows access/CSRF.
- A separate `/operator` page preserves the diary's profile/purpose ownership. Login/logout never submit waiting content. Every processing client sends the capability token; session failures require refresh/review without automatic retry. Live contract support checks exact provider/model metadata and discloses the destination before consent. Production still returns restricted availability and no narrator voices.
- Durable embedded H2 spending records, separately provisioned through `:server:provisionBudget`. Existing-file-only startup, pinned ledger UUID, exact independent 30/20/40-credit ceilings and a separately preserved monotonic anchor. Operations contain UUID, allowance, service, bound, timestamp and state only. No diary content, recording, identity or content hash is stored. Reservation and conditional capacity update commit before the provider request; duplicate IDs never dispatch again.
- Integer rational rates round upward and include explicit minimums. No real rates are configured. Story bounds include the entire serialized prompt/schema, overhead and all 768 billed output tokens; transcription uses verified sample duration rounded up to milliseconds; translation uses passage code points; narration bills the completed tagged script conservatively. Unknown or overflowing costs fail before reservation/dispatch.
- Completion retains the full reservation. Timeout, cancellation, malformed output, access uncertainty and 402 retain it and stop new work. A pending reservation found on restart becomes uncertain and stops all allowances. No automatic refund, reset, resume, retry or provider/model fallback exists.
- One narration POST returns one validated part. The server checks strict fields, playback UUID, rules, index/count, model/voice/language pair, delivery and both 500-unit ceilings including tags. Raw control tags are rejected before spending. JSON/base64, actual WAV/MP3 decoding, size and codec checks run before returning the clip. Valid audio survives warnings with only an allowlisted warning category exposed. Apache transport explicitly disables retries, redirects, proxy routing, cookies, authentication negotiation and compression; Pro read timeout is 90 seconds.

The approved-audio manifest is still empty. Real voices, access and pricing are unverified, so no production choice is exposed. Test PCM is generated silence; the test MP3 is locally encoded zero-valued PCM with [provenance](../../server/src/test/resources/com/twisteddiary/providers/sarvam/README.md). It establishes decoding only, never narration, an audition or B06. Codec dependencies remain separate JARs with [licenses and source references](../Third-Party-Licenses.md).

## Verification evidence

| Check | Observed result |
| --- | --- |
| Backend JUnit/MockMvc | **120 passed**, 22 classes, zero failures/errors |
| Frontend Vitest | **198 passed**, 27 files |
| TypeScript + production Vite | **PASS**, 70 modules |
| Node loopback fixture test | **1 passed** |
| Combined `check bootJar` | **PASS** |
| Packaged Chromium suite | **39 passed**, 9.4 seconds; **5 additional packaged login/logout journeys passed** |
| Packaged profile/runtime matrix | **13 scenarios passed** |
| Fresh-source `clean check bootJar` | **PASS**, no prior build outputs/node modules; dependency caches reused; exact matching JAR |
| Explicit provisioning command | **PASS**, temporary fictional ledger; second provision rejected with both files unchanged |
| Layout review | **25 fictional screenshots**, 320/390/430/768/1440 px, operator unavailable/original/sample plus real login form/signed-in state |
| Capture network | Base capture: **ZERO** processing/session POSTs. Operator rehearsal: exactly one login/logout pair per width. **ZERO** AI/paid/external requests in both; originals and workspace IDs preserved |
| Privacy review | **PASS** for inspected source, credential patterns and successful server/test output; seven synthetic request/credential markers absent |
| Paid traffic/credits | **ZERO**; real keys, billing and live audio untested |

JAR SHA-256: **`41683758e3a4d094d72997341b7b7f50ea801f850d077960b9f30f4762901002`**, **32,540,972 bytes**. [Runtime](P4/runtime-verification.json), [capture](P4/browser-capture.json), [operator browser rehearsal](P4/operator-browser-verification.json), [fresh-source build](P4/clean-source-build.json), [provisioning](P4/provisioning-cli.json), [privacy review](P4/privacy-review.json) and [verification summary](P4/verification-summary.json) identify the checks and limits. The runtime, both browser capture records and clean-source record match this artifact.

| Plan checks | P4 evidence and limits |
| --- | --- |
| T19 | Successful application/test logs contain no inspected synthetic request/credential markers or generated password. Safe errors, strict headers and source scans passed. No hosting/provider log audit or real-key inspection. |
| T25 | Real loopback counters prove rejected requests never arrive; duplicate UUIDs dispatch once. Browser JSON/WAV actions carry a token without content retry. Capture/sample browsing makes zero processing POSTs. Cached replay and ordered queues retain the earlier isolated media/cache tests. |
| T26 | Two simultaneous operations with one request's capacity yield one dispatch. Totals/duplicates survive reopening; allowances stay independent. Missing, unwritable, replaced, deleted, counter-reset and older database snapshots fail closed. File-mode and parent-directory permission tests observe fail-closed behavior without repairing permissions. |
| T27 | Unknown prices and insufficient funds send no request; timeout/cancellation/malformed output and 402 retain reservations and stop new charges. No retries, including a dropped POST under hostile JVM retry properties. |
| T28 | Mock/local and absent/dummy-key/environment-flag matrix passes without Sarvam creation/fallback. Local startup checks use an absent loopback Ollama endpoint. No real model generation or shutdown was repeated in P4. |
| B02 | Server/planner/adapter tests cover 499/500/501 lengths, tags, emoji, Hindi, stale rules and unsafe unbroken text before dispatch. |
| B03 | Part one completes and is retained; over-budget part two never reaches the stub. Existing simulated queue/cache tests cover failure, reload/missing-only retry and late voice selection. No live playback/debit claim. |
| B04 | Stub success, valid audio with warnings, missing access, unsupported voice, unknown rate, malformed JSON/base64/audio, timeout, quota and insufficient capacity pass without hidden fallback. |

Observed red→green checks included the missing P4 browser/CSRF behavior, spending skeletons, adapter envelopes, omitted optional continuity, incorrect success MIME, cancellation and retry behavior. Integration initially exposed CSRF test helpers using form parameters where app commands permit only enum query parameters; those helpers now use the real header form. The session-fixation test now models a valid presented session ID. A missing-vs-null story serialization bug was fixed without dropping an illegal comedy context. The JDK dropped-POST experiment exposed internal retries; explicit Apache settings and a counter regression fixed it. The login-limit regression was observed failing with its guard removed and passing after restoration.

All 25 screenshots were inspected across five widths, with root spot checks of narrow operator/login form, mobile saved original, desktop sample and signed-in operator. No overflow, clipped controls or visual blocker was observed. Browser capture used isolated fictional profiles; real user IndexedDB was not opened. The isolated packaged sarvam instance used newly generated fictional credentials; real form login/logout preserved the saved original and diary ID and kept every processing operation disabled. Chromium accepted and sent the Secure/HttpOnly/SameSite Strict cookie on loopback HTTP. Its temporary instance stopped successfully. Earlier physical microphone/audio limits remain unchanged.

## Contracts, compatibility and limits

Exact Boot 4.2.1 [BOM](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.1/spring-boot-dependencies-4.2.1.pom) compatibility was verified: Java 21, Gradle 9.8.2, Spring 7.1.1, Security **7.2.1**, H2 **2.5.252**, Apache HttpClient **5.6.5**. MP3 SPI **1.1.0**, JSE API **1.1.0** and Tritonus Share **0.3.7.4** were pinned and exercised on Java 21. Existing tools remain Node 26.12.1/npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Dexie 4.4.7, Vitest 5.1.2, Playwright 1.66.1/Chromium 161.0.8219.4, Python 3.15.2 and macOS 27.2.1. Nonfatal optional `fsevents` script, deprecated test API and test-performance notices remain.

Official contracts checked: [Chat V2](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2), [Saaras multipart](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Mayura translation](https://docs.sarvam.ai/api-reference/text/translate-text), [public TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert), [Pro preview](https://sarvam-preview-01a2a6dd-b898-7320-b77f-85dbd2eaa570.docs.buildwithfern.com/api/api-guides-tutorials/text-to-speech/bulbul-v4-pro.md), [output formats](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/set-audio-format-for-output), [CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html) and [form login](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/form.html). No provider endpoint was invoked. Documentation GETs are distinct from model requests.

One contract ambiguity remains: the [105B model guide](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) and endpoint reasoning-effort descriptions differ over disabling reasoning. The adapter uses documented low effort and caps all billed output at 768 rather than assuming reasoning is free. The public TTS page excludes Pro while its separate preview documents it. That preview is not an account grant or event/billing confirmation; [public pricing](https://docs.sarvam.ai/api/getting-started/pricing) gives no verified Pro rate. Pro remains disabled.

The external anchor must live on independently preserved storage. Restoring both trusted stores to the same earlier snapshot is outside local detection; never restore the anchor during software rollback. No deployed volume, recovery procedure, actual dashboard debit, provider request ID, latency or voice quality was verified. Sanitized support evidence is limited to operation UUID, fixed provider/model, category and content-free ledger state; actual live diagnostics remain pending.

Physical microphone/device, mobile Safari, hosted HTTPS/proxy, hosted HTTPS/other-browser cookie behavior, real-time ten-minute expiry, keyboard/200% zoom, live semantic quality, approved speech and B06 remain untested. Expiry is simulated by session invalidation. Secure cookie attributes and Chromium loopback behavior were observed; an HTTPS browser deployment remains untested. The local-model helper was updated to carry CSRF but not rerun against the real model. No live generator or deployment was substituted for these checks.

## Commands and next phase

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew check bootJar --console=plain
# Run the packaged JAR in another terminal before browser checks.
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
npm run test:e2e
cd ..
node tools/capture-p4.mjs
node tools/verify-operator-browser.mjs "$JAVA_HOME/bin/java"
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java"
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME"
./gradlew :server:provisionBudget -PbudgetDatabase=/temporary/volume/event -PbudgetAnchor=/independent/anchor/state
```

The provisioning evidence uses disposable directories only; the example paths are placeholders and provisioning does not grant access. Stop a running JAR before rebuilding it. P5 can now implement local chapter acceptance, approved memory and correction transactions. P4 introduced no chapter acceptance or P5 behavior. Live work still needs a separately authorised later phase, explicit code grant, intact independent storage, verified prices/access/voices and deployment controls. Owner-authored hackathon/post files remain preserved and unpublished by this phase.
