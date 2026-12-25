# P2 · First local story

**Status: P2 implemented and verified locally, with the model-quality limits below · 25 December 2026 IST.**

P1 was committed with the message `feat: add local world setup and recoverable diary entries` and pushed to public `main` as [`acf2b8b`](https://github.com/amanrakesh309/days-retold/commit/acf2b8b91baa8cc37ab43f9e30f267f6ff9583f9). P2 was completed locally on `feat/p2-local-story`. Before starting P3, the owner authorised committing and pushing the reviewed P2 implementation with the message `feat: add reviewed retellings with local story generation`. The publication result is recorded in the P3 phase report. Separate hackathon/rules documentation changes were preserved outside this P2 commit.

## Implemented

- **Twist this** opens a separate, editable excerpt from a saved original. Review exposes the exact outgoing JSON and destination, with fantasy/comedy and English/Hindi choices. Nothing is generated on save or sample browsing.
- Fantasy sends the reviewed setting and approved chapter snapshot only. Alias/fact omission clears the recap and thread and blocks dispatch while a withheld name remains in outgoing fields. A first personal book sends no sample identity or history. Comedy sends exactly excerpt, style and language.
- The typed story endpoint binds each action to the reviewed mode and UUID. Mock returns honestly labelled fixed fictional fixtures. Local uses only `qwen3:8b` on loopback Ollama, with a trusted third-person prompt and user material serialized as data.
- A single shared JSON Schema crosses the model boundary. Independent Java and TypeScript validation checks core shape, style/proposal compatibility, Unicode limits and generated control tokens. Malformed optional cues are discarded as a unit while valid prose survives. Originals are never parsed as voice controls.
- Each entry/style has one current take. Successful replacements receive a fresh ID and atomically remove only that take’s old translation/audio. Source, draft, book, workspace and expected-take guards reject stale writes; accepted takes are immutable. Cancellation stays attached to the IndexedDB transaction through completion.
- Review freezes its source/book baseline. Changes in another tab cancel pending work and require explicit review of the new state. Failed responses preserve the original and prior good take. Fantasy has an illustrated Preview reader, comedy uses the paper reader, and returning restores the original’s focus and scroll.
- Pure Java/TypeScript narration planners share sentence and complete-script goldens. They preserve words and whitespace, pack whole plain sentences, isolate directions, split only at safe word/clause and grapheme boundaries, and enforce both 500-code-point and 500-UTF-16-unit ceilings plus eight parts. There is no audio dispatch in P2.

## Boundaries and evidence

No server diary CRUD or content persistence was added. The transient duplicate-action guard holds UUID/time metadata only, capped at 4,096 operations for one hour; it is not the future durable spending ledger. Local transport disables proxies and redirects, uses a three-second connect and 60-second read timeout, bounds requests to 32 KiB and upstream responses to 64 KiB, and performs no retry or provider fallback. The browser also bounds story waiting to 60 seconds. Invalid/truncated JSON and a mismatched upstream model fail closed.

Sarvam, transcription, translation, chapter acceptance and narration dispatch remain disabled. No real Sarvam key was read. No paid adapter/client was added, and environment flags or dummy keys cannot enable paid work. No public deployment, messages, submission or P2 push occurred.

The first P2 runtime and browser checks were observed failing against the P1 JAR (disabled stories and missing Twist this). Feature and regression tests followed red→green cycles. Integration review found and fixed the stale-review guard race, cancellation at transaction completion, generated-token validation differences, whitespace-only fragments and unnecessary splitting of short sentences.

## Real local model observation

Ollama **0.40.25** initially exposed its service to the network and lacked the exact required model. Its native **Expose Ollama to the network** setting was turned off, and `lsof` verified `127.0.0.1:11434` only. No active inference was running. `ollama pull qwen3:8b` downloaded and verified the exact 5,225,388,164-byte Q4_K_M model, digest `500a1f067a9f782620b40bee6f7b0c89e17ae61f686b92c24933e4ca4b2b8b41`. Its discovered thinking controls support false/true; the adapter requests `reasoning_effort: none` and a 768-token cap.

The final JAR returned **English fantasy 200 in 10.090 s** and **Hindi comedy 200 in 11.488 s**. Both responses identified Ollama and the exact model; neither was a fixture. The fantasy was narrated in third person, and the Hindi comedy used Devanagari with third-person narration and quoted dialogue. An earlier packaged API probe returned 200 in 8.678 s and 9.295 s. These were **four explicit local text requests total**, with no automatic retries or second model calls for cues. The final probe records the matching JAR hash.

**Observed quality limit:** schema validity does not ensure good prose or memory. The initial fantasy’s recap was a comma. The final fantasy had a meaningful recap, but both Hindi comedy attempts contained awkward grammar and weak comic phrasing. They remained unaccepted previews; no chapter or memory was promoted. This is evidence of local integration, not a claim of reliable literary quality, faithful translation, or release readiness. Review and editable memory remain necessary in P5. Exact fictional application responses and timings are in [the final model evidence](P2/local-model-verification.json) and [the initial probe](P2/local-model-verification-initial.json).

Ollama compatibility was checked against its [OpenAI API documentation](https://docs.ollama.com/api/openai-compatibility) and [matching version source](https://github.com/ollama/ollama/blob/v0.40.25/openai/openai.go). No reasoning trace or raw provider envelope was captured in phase evidence.

## Final verification

| Check | Final observed result |
| --- | --- |
| Backend JUnit/MockMvc | **43 passed**, nine classes, zero failures/errors |
| Frontend Vitest | **103 passed**, ten files, including 42 planner checks |
| TypeScript and production frontend | **PASS**, Vite built 53 modules |
| Loopback fixture test | **1 passed** |
| Combined `check bootJar` | **PASS** |
| Packaged browser suite | **27 passed**, final run 8.9 seconds |
| Runtime/profile matrix | **13 scenarios passed**: default/mock/local/restricted, absent/dummy keys, conflicts, unknown profile and non-loopback local configuration |
| Deep links, safe API errors and health/capabilities | **PASS** on the final JAR |
| Real local text | **2/2 final requests passed**, English fantasy and Hindi comedy; quality limitations above |
| Responsive captures | **15 fictional screenshots**, review/Hindi fantasy/English comedy at 320, 390, 430, 768 and 1440 px |
| Visual inspection | **No blocking layout issue observed**; Hindi marks legible, no clipping/overflow, reader and disclosure controls remain in document flow |
| Clean-source build | **PASS**, no prior outputs or node modules; download caches reused; exact matching JAR hash |
| Sarvam clients/requests/credits | **ZERO**; paid routes remain unavailable |
| Browser audio/external requests | **ZERO** in capture flows; exactly two mock story POSTs per isolated viewport |

Final JAR SHA-256: `d6bdc49815d19ed913dcb45e86d3cd1d3e1ddf17a2e862116070d13f454dd369` (22,199,736 bytes). The packaged runtime, screenshot, final local-model and clean-source evidence all identify this artifact. The app is left running at **http://127.0.0.1:8087** in default **mock** mode, keeping the P1 mock workspace accessible. The installed model is available for an explicitly selected local-profile run.

Evidence: [runtime-verification.json](P2/runtime-verification.json), [browser-capture.json](P2/browser-capture.json), [clean-source-build.json](P2/clean-source-build.json), [P2 browser cases](../../web/e2e/p2-story.spec.ts), shared [planner goldens](../../fixtures/narration-planner-v1.json), and [verification-summary.json](P2/verification-summary.json). All 15 layouts were inspected; final fantasy copy was refreshed and rechecked after replacing an internal phase reference with “Saved as a preview.”

The clean build emitted nonfatal warnings for the optional `fsevents` install script, a deprecated test API and JVM test class sharing; checks and the reproducible packaged artifact passed. No dependency update or script approval was needed.

| Plan check | P2 acceptance scope |
| --- | --- |
| T06 | **PASS for stories**: omitted fictional marker absent from outgoing body; original unchanged. Translation/narration remain pending P3. |
| T07 | **PASS for integration/control**: separate style takes, third-person prompt, restore prior fantasy, English/Hindi selection. Real Hindi prose quality remains limited. |
| T14 | **PASS**: failed replacement preserves prior take and original; explicit retry succeeds with a fresh ID; no chapter accepted. |
| T16 | **PASS**: deletion while pending, reset/source/book changes and cancelled transaction cannot resurrect or overwrite content. |
| T22/T23 | **PASS for P2**: chosen/default settings persist; outgoing fantasy uses the reviewed setting, comedy omits it, empty personal history contains no sample identity. |
| T24 | **PASS for P2 preview**: Hindi illustrated reader fits; Back restores original, focus and scroll; no chapter added. Acceptance remains P5. |
| T28 | **PASS within local/mock scope**: absent/dummy key modes, stopped loopback stub, body stall/timeout, invalid/truncated output and no fallback. Actual Ollama replies were observed separately. |
| B01 | **PASS for text boundaries**: malformed cues drop as a unit; generated tags/control tokens rejected; originals remain literal text. No speech dispatch claimed. |
| B02 | **PASS for the pure planner**: 499/500/501, whisper 491/492, Hindi, surrogate/ZWJ graphemes, sound suffix, whole-sentence packing, unsafe splits and eight-part limit. No audio claimed. |

## Commands and versions

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew check bootJar --console=plain
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers" npm run test:e2e
cd ..
node tools/capture-p2.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P2/runtime-verification.json
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME" --report docs/progress/P2/clean-source-build.json
python3 tools/verify-local-story.py --java "$JAVA_HOME/bin/java"
```

Observed tools: Java **21.0.13.0.3**, Gradle wrapper **9.8.2**, Spring Boot **4.2.1**, Spring **7.1.1**, Jackson **3.1.9**, Node **26.12.1**, npm **11.20.0**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2**, Playwright **1.66.1**, Python **3.15.2**, Ollama **0.40.25**, macOS **27.2.1**. No dependency versions were changed in P2. Stop a running JAR before rebuilding it. Browser checks use full Chromium with `--disable-gpu` and isolated fictional contexts.

## Scope and next phase

P3 speech capture, transcription, translation and playback have not started. The typed boundaries, browser-owned takes and planner are ready for that authorised phase; model-quality tuning remains open. P5 chapter acceptance, rollback and memory editing remain pending. Real Bulbul/voice, Sarvam quality, hosted/HTTPS, zoom, virtual keyboard and physical phone checks are untested. Stopped-service, timeouts, malformed output, provider counters and race checks use loopback stubs or isolated browser faults; they do not claim a physical daemon was killed mid-inference. All screenshots and reports contain fictional material only.
