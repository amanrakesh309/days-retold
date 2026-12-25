# P6 · The complete offline sample

**Status: implemented and verified offline · 25 December 2026 IST. Zero Sarvam credits.**

P5 was freshly verified, committed as **`d6ce5c09b44c350dbe93720dc15950e0fd00466e`**, fast-forwarded to `main` and pushed to the existing repository. The live remote reference matched. Git's default HTTPS credential helper initially had no usable credential; the authorised push succeeded using the existing GitHub CLI sign-in, without exposing credentials or changing global Git configuration. Unrelated owner-authored plan/rules, hackathon and social-post documents were preserved and excluded.

P6 was implemented on **`feat/p6-offline-sample`**, based on that published P5 commit. The owner subsequently authorised committing and pushing P6 before starting P7. Fresh publication checks passed 122 JUnit, 266 Vitest, 57 browser tests and 13 packaged profile cases; the artifact is unchanged. See [publication verification](P6/publication-verification.json). No deployment, social publication or submission is included. No real provider key or private diary was inspected. Paid construction and the Sarvam profile's processing grant remain disabled.

## Implemented flow

- **Two chapters, one isolated copy.** The public sample opens on A Knock in Reply, with previous/next navigation, both fictional originals, approved memory, My Book, voluntary comedy and paired Hindi. New sample workspaces seed all records in one Dexie transaction. Existing copies stay intact until explicit Reset. Reset rotates only that workspace ID; a failed seed rolls the complete reset back and preserves the other workspace.
- **Approved matching speech.** After a concrete locally rendered preview, the owner explicitly approved local system-voice recordings for the fictional sample. The helper used installed Samantha, Daniel and Lekha voices with no network API. Twenty canonical PCM16 WAV files cover every supported sample passage/voice/language/delivery/part combination; three short A/B/C rehearsal clips are also prepared. Directed local speech slows and softens the selected final sentence. All clips are labelled local system speech; none is Sarvam or Bulbul output.
- **Exact playback and replay.** The existing ordered player loads bundled recordings only after Listen. Passage, language, voice, model, codec, rules, delivery, part, final script and SHA-256 must match. Browser decoding precedes a revision-guarded repository write. All twenty supported clips were decoded and played through the app, with media time advancing. Narrator/language changes stop playback without changing prose or chapter count. Replay after reload with the same selected settings makes no file/provider request once the loaded page is offline.
- **Failure and stale work.** An unavailable part two leaves part one cached; explicit retry opens only the missing file. Changed bytes fail integrity checks and cannot enter replay. Reset during a held download prevents a late write to the removed ID. Missing passage/settings remain unavailable rather than borrowing audio. The public sample also works in a simulated signed-out restricted profile, with no processing POST.
- **Reading and control.** The sample uses the existing original illustrated reader. A missing image leaves a quiet dark header and readable HTML. Diary links retain the selected source, keyboard focus and stored scroll position. An explicit Delete ref repairs focus return after asynchronous impact loading. Hindi marks, 44-pixel controls, narrator-sheet trapping/return, cancellation, reduced motion and correction actions were exercised at the required widths.

No dependency, server content store or database schema version was added. `sampleVersion` is optional metadata in the existing diary record; older copies are not silently migrated or replaced. The narration planner's error constructor has a syntax-only adjustment so Node 26 can import the same planner for explicit offline audio preparation. Paid/client/provider boundaries are unchanged.

## Verification and evidence

Final JAR: **36,251,838 bytes**, SHA-256 **`0dd5f81de116a2147a8eb9405520e6ae3e0c7460a1e74adff6ae5fdbbb1de483`**. Build, clean-source, runtime, capture and reader-state evidence all match this artifact.

| Check | Observed result |
| --- | --- |
| Combined build | [Passed](P6/build-verification.json): **122 JUnit**, no failures/errors/skips; **266 Vitest in 35 files**, TypeScript and Vite production build. |
| Clean source | [Passed](P6/clean-source-build.json): temporary copy without prior outputs or node modules, dependency download caches reused, same final JAR hash; copy removed. |
| Packaged application | [Passed](P6/runtime-verification.json): **13 profile/startup scenarios**, health/capabilities, known deep links, safe unknown API/auth responses, CSRF/origin/mode guards, missing/dummy live config and profile conflicts. The unchanged P5 admission harness was reused against the P6 artifact. |
| Browser regression | **57 passed in 11.2 seconds**, including **10 P6 journeys**. Every supported sample combination played; sample writes/external-provider requests were zero. Both focus and stored return-position checks passed at all four widths. |
| Layout | [38 main captures](P6/browser-capture.json) plus [warning and missing-artwork states](P6/additional-reader-states.json): **40 fictional screenshots** at **320, 390, 430 and 1440 CSS px**, with reduced motion. No asserted horizontal overflow. [13 representative final images were visually inspected](P6/visual-review.json), covering all required widths and significant states. |
| Native zoom | Actual Chromium appearance setting selected **200%** in a disposable persistent profile. Effective viewport changed from 1280×900 to 640×450 CSS px and devicePixelRatio from 1 to 2. Hindi remained legible; both correction buttons fit on screen. Captures use Chromium layout-viewport DIP coordinates to avoid screenshot cropping at native zoom. The disposable profile was removed. |
| Additional review | The in-app browser's 390-pixel Hindi reader and narrator accessibility tree were inspected; selected-radio focus and return to Narrator were observed. No private browser tab was opened. |
| Audio/privacy | [23 approved files and hashes verified](P6/audio-preparation.json), all nonempty mono PCM16. [Scoped source/log review](P6/privacy-review.json) found no recognised secret pattern or inspected fictional content/credential marker in application/JUnit logs. The scan does not prove absence of every possible secret. |

The warning screenshot is explicitly simulated: intercepted fictional capabilities/story/narration responses use an exact approved local WAV and a safe warning header; **no processing POST was forwarded**. Missing-file/image, held download, quota, denied microphone and date-gap checks are injected or simulated as identified. The browser media engine played real speech bytes; physical speakers and subjective voice quality were not auditioned. The three short comparison clips are prepared; the same-player A/B/C control rehearsal uses an unchanged saved chapter. Live B06 stays pending.

Regression work first exposed three missing sample-seed behaviors and a correction focus failure at four widths; those checks passed after implementation. Harness corrections included waiting for asynchronous sample storage before reading IndexedDB and reselecting Plain after reload to test the exact cached setting. Native-zoom screenshot coordinates and the path conversion for spaces were corrected in the capture helper; only generated files and empty accidental folders were moved/removed. No user files were removed.

The [36-check rehearsal](P6/acceptance-checks.md), [experience review](P6/experience-review.md), [Day 4 checklist](P6/Day-4-checklist.md) and [blank live evaluation sheet](P6/voice-evaluation.csv) distinguish fixture, simulated, pending and observed evidence. No live claim was substituted with a fixture.

## Run and reproduce

The packaged mock application is running locally at **http://127.0.0.1:8087/sample**. If this browser already has the older sample, choose **Reset sample** to load the new copy; personal data is preserved. Arbitrary personal/local stories without matching approved recordings remain readable with narration unavailable.

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
# Stop the running JAR before replacing its file.
./gradlew check bootJar --console=plain
"$JAVA_HOME/bin/java" -jar server/build/libs/twisted-diary.jar --server.port=8087
# Separate terminal, same repository:
(cd web && PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers" npm run test:e2e)
PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" node tools/capture-p6.mjs
PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" node tools/capture-p6-states.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P6/runtime-verification.json
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME" --report docs/progress/P6/clean-source-build.json
```

The bundled approved audio is sufficient for running/building. Its optional preparation helper never runs automatically and refuses replacement without an explicit flag. Do not regenerate already approved speech just to repeat a build. Browser tests require the already installed Chromium/process permission; they use isolated test profiles. No new Ollama generation was run; the separately hashed P5 local-model observations and literary limits remain unchanged.

Observed tooling: Java **21.0.13.0.3**, Gradle **9.8.2**, Boot **4.2.1**, Node **26.12.1**, npm **11.20.0**, Python **3.15.2**, Playwright **1.66.1**, Chromium **161.0.8219.4**. Unchanged frontend pins: React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2**. Existing Boot/dependency compatibility pins are unchanged and the combined build verifies this checkout. Nonfatal JVM sharing and test-environment performance notices remain.

## Readiness and limits

The complete prepared offline flow is ready for rehearsal. **P7/live work has not started.** Physical microphone/phone, mobile Safari, screen-reader conformance, HTTPS/proxy/volume behavior, real Sarvam semantics, Pro access/pricing/voices, billing and B06 remain pending. Cold-start offline loading is outside the product scope. Local speech is for approved fictional passages only; it does not synthesise arbitrary personal text.

No material requirements conflict was found. P6 used **zero Sarvam credits**, and paid configuration remains disabled. Approved commit: **`feat: complete the offline sample and reading rehearsal`**. The owner authorised P6 publication after the offline handoff. P7 needs an explicitly authorised bounded live session and verified access/prices before enabling any paid construction path.
