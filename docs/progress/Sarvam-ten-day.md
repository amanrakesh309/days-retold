# Sarvam 105B versus Muse: ten fictional diary entries

31 December 2026 IST. The owner explicitly authorised paid Sarvam testing for this comparison. No deployment, publication or personal writing was changed.

**For this fixture, Muse handled continuity and memory more consistently; Sarvam was much faster and often more atmospheric.** All ten inputs were tested with Sarvam at matched sampling. Nine responses were usable, and day four was rejected for repeating the previous recap. Both models delivered the letter at the end, but Sarvam changed an approved open door into a closed one, repeatedly used the same opening structure, and failed to recognise the final question as resolved.

[Read the side-by-side comparison](Sarvam-ten-day/comparison.html) · [Sarvam diary and scenes](Sarvam-ten-day/book.md) · [Verified responses and notes](Sarvam-ten-day/reviewed-book.json) · [Metrics](Sarvam-ten-day/comparison-metrics.json).

The HTML and screenshots are generated local artifacts. The Markdown, JSON evidence, scripts and fictional fixtures preserve the experiment. The comparison page has Both/Muse/Sarvam views and shows the rejected day explicitly, without substituting prose.

## What was compared

The same `fixtures/ten-day-book.json` originals, dates, setting, required names and deliberate Mira-to-Bell-Tower detail replacement were used. Shared meaning and memory instructions were unchanged from the final Muse run. Each model developed its own state; these were not identical historical packets. Both used the same three-fact limit, rolling state, one active question, last three accepted opening excerpts and last three resolved questions.

The controlled Sarvam run requested **temperature 0.2, reasoning disabled using JSON null, and 768 billed output tokens**, matching Muse's sampling semantics and completion cap. Provider-specific prompt scaffolding remains different. The private `storyComparison:true` grant selects this preset; normal Sarvam settings remain 0.45/low. Public API callers cannot select this mode, model or URL. Reasoning-off syntax follows the [official chat guide](https://docs.sarvam.ai/api/token-factory/chat-completions).

Memory acceptance was simulated, not performed in a writer's IndexedDB. The fixture-selected detail and model recap/thread were retained verbatim. Established identity was preserved; unselected proposals remain visible. No memory extraction or story-repair call was made. After the rejected day four, the remaining dates used the last accepted state from day three, matching the product rule that a rejected take cannot become history.

The Muse reference had **ten accepted responses from twelve requests**, including its two explicitly resumed named-detail failures. Sarvam's controlled run had **nine accepted responses from ten distinct input attempts**, with no retry of the rejected date. Different retry histories, hardware, sampling randomness and the missing accepted Sarvam day limit any broad ranking. This is a product-path comparison on one curated fictional sequence, not an independent blind benchmark or a general rejection-rate estimate.

## Observed story results

| Property | Final Muse reference | Controlled Sarvam run |
|---|---|---|
| Usable takes | 10 | 9; day four rejected |
| Input coverage | Same ten fictional dates | All ten dates attempted once |
| Mean valid application round trip | 33.70 seconds, local MLX | 1.12 seconds, hosted API |
| Mean scene length | 493.1 characters | 511.6 characters |
| Openings starting with the approved alias | 0 of 10 | 8 of 9 |
| New book-title proposals after identity established | 0 of 9 | 8 of 8; application still preserves the approved title |
| Explicit resolution flags | Days 2, 3, 4 and 10 | Day 6, without a clear answer to its previous question |
| Final active question | Null after delivery | Another approach-to-Blue-Door question |
| Letter meaning | Unsent on day eight, sent on day ten | Unsent on day eight, sent on day ten |

Latency is measured around successful application calls, including local validation and ledger work, and excludes rejected calls. Local and cloud hardware differ; the result does not establish an intrinsic model speed advantage independent of deployment.

### Reading the actual Sarvam scenes

- **Days 1–3:** The corridor of frequency-guided letters is a coherent fantasy premise. Lantern guides an envelope and Mira marks the route. The prose is fluent, but the questions keep circling the glow/frequency theme. Day three's state ends mid-thought: “The steady amber glow outside is”.
- **Day 4:** The application rejects the response with `STORY_RECAP_UNCHANGED`. No scene or chapter is retained. Its prose quality is therefore unobserved. The comparison keeps this gap visible and does not claim a complete accepted ten-chapter Sarvam book.
- **Day 5:** Bell Tower becomes the next stop and a courier adds movement. The proposed new book title is Hindi despite this English continuation and the existing approved identity. The harness preserves the original book title, so no actual book rename occurs.
- **Day 6:** The supplied state says Blue Door stays open. The scene says it remains shut and interprets the knock as refusal, without showing a closing event. Its recap contains both states. It marks the previous courier question resolved without visibly settling that question.
- **Day 7:** The sign introduces a useful fantasy rule: Lantern's flame must be offered as tribute. This gives the story stakes, but it develops the inconsistent sealed-door premise.
- **Day 8:** The explicit choice not to send the letter survives. The introspection reads naturally; the character-led opening and flame question repeat.
- **Day 9:** The entire scene is a **110-character, one-sentence paraphrase** of the diary. It passes structural bounds but does not provide the requested developed fantasy scene. This is a direct example of schema success failing to establish creative quality.
- **Day 10:** The letter visibly enters the slot and Lantern remains lit, which answers the prior delivery-without-losing-flame question. `resolvesPreviousThread` nevertheless stays false and a new Blue Door deadline appears.

Muse is also imperfect: its route returns to Blue Door without enough spatial explanation, and a few proposed memory facts need correction. The recommendation is to retain Muse as the local creative baseline and improve Sarvam's continuation/memory discipline before relying on it for this feature. The larger model did not produce better continuity in this experiment. Human editorial review remains necessary, and `qualityVerified` stays false in every report.

## Retained attempts and credit accounting

The complete task made **14 paid story dispatches**:

1. The native 0.45/low sequence produced day one, rejected day two for `STORY_REQUIREMENT_UNMET`, then explicitly retried day two after a retained-reservation review. That retry succeeded, but day three returned `INVALID_PROVIDER_RESPONSE`. Four dispatches, two usable scenes. [Native partial run](Sarvam-ten-day/native-run.json).
2. A fresh controlled sequence produced days one through three and rejected day four's unchanged recap. Four dispatches. [Controlled checkpoint](Sarvam-ten-day/controlled-attempt-04.json).
3. After an explicit retained-reservation review, days five through ten were tested from the last accepted state. Six dispatches. The rejected day was not retried or silently accepted. [Final raw checkpoint](Sarvam-ten-day/controlled-raw.json).

All three reviews used `RETAIN_ALL_RESERVATIONS`. They opened no provider client, made no provider request, issued no refund and created no new allowance. Receipts remain private; the public review summaries record the decisions. The first review was also exercised on a disposable ledger/anchor copy before the retained ledger was touched. The last operation leaves the ledger unpaused and all earlier holds intact.

The task retained **4.323440 credits of conservative reservations**, within the original **5.000000-credit ceiling**. This includes failures and native probes. **Actual invoice/dashboard debit was not reconciled and is not claimed.** There were no transcription, translation, narration or automatic retry calls. [Spending result](Sarvam-ten-day/spending-result.json).

Rates were checked against [Sarvam's current pricing](https://docs.sarvam.ai/api/getting-started/pricing): ₹10 input and ₹25 output per million tokens, excluding GST, with reasoning billed as output. The retained account conversion was reused; reservations used twice the public rates and a bound for the full encoded prompt plus output cap. No balance top-up or payment-method change occurred.

The initial ten-call worst-case forecast was 4.864880 reserved credits with maximum-size four-byte context characters. After retaining probes and failures, that full-sequence worst case no longer fit the remaining ceiling. The explicit controlled scope instead used per-request admission against the unchanged remaining capacity; it could have stopped before completion if a request did not fit. The actual payloads fit. [Final preflight](Sarvam-ten-day/preflight.json), [approved scope](Sarvam-ten-day/approved-plan.json).

The raw checkpoint counted nine successful replies and left one attempted request unverified. The reviewed report corrects the dispatch count to ten using the retained ledger delta and the post-provider recap-rejection category. All nine scene/proposal objects are unchanged. This corrects accounting metadata, not prose.

## Implementation findings and fixes

**Paid memory forwarding.** `PaidProcessing.validatedStory` had been dropping `recentChapters` and `resolvedThreads`. That would have invalidated the intended comparison. The fix forwards both through strict validation, complete-prompt reservation and the provider. Three regression tests failed before the fix and pass afterward: forwarded fields and reservation, invalid bounds before dispatch, and closed-question rejection without retry.

**Matched sampling is explicit.** An optional private STORY grant can enable the comparison preset. It defaults off and is rejected on writer-transcription-only grants. Both encoded presets are covered by the conservative input bound. The server keeps its four provider interfaces, fixed paid host, no fallback and existing authentication/access controls.

**Safe diagnostics.** Rejections can log only field-match booleans, fixed finish categories and character counts. No diary words, generated prose, credentials, provider reasoning or raw response bodies are logged. The native rejected responses were not retained, so their exact failing fields/root causes remain unobserved. Reasoning-budget pressure was a possible configuration concern, not a proven explanation for those failures; the controlled run still demonstrated semantic memory problems.

**Private HTTPS runner.** The first HTTP startup failed operator login because the client did not return the Secure cookie; it made zero paid requests and added zero reservations. Its closed grant and zero-spend result were retained. The runner now uses an ephemeral loopback TLS certificate trusted only by its own client, with hostname/certificate verification enabled. It first proves operator login with no live grant or provider key, then starts the separately approved live child. Production cookie security was not disabled. No system trust store was changed.

**Output presentation.** The single-book reader now reports actual paid counts rather than a hardcoded zero. The new comparison reader preserves exact text, shows every input day and labels a rejected response. Its controls and reading make no network or provider request. All generated HTML/screenshots remain local.

## Verification and evidence

[Verification summary](Sarvam-ten-day/verification.json) · [Packaged checks](Sarvam-ten-day/packaged-runtime.json) · [Browser inspection](Sarvam-ten-day/browser-comparison/reading-inspection.json) · [Privacy checks](Sarvam-ten-day/hygiene.json).

- **293 JUnit tests** passed, including the three paid-memory regressions, private comparison-grant admission, sampling format and full-prompt reservation.
- **461 Vitest tests in 60 suites**, frontend type checks, production frontend build and combined `check bootJar` passed.
- **23 Python tests** passed: 11 paid-evaluation tests, 8 shared/local-evaluation tests and 4 renderer tests. They use fictional stubs and make zero paid requests.
- **13 packaged scenarios** passed with fictional configuration: default/profile admission, health/capabilities, shell/deep links, safe unknown APIs, profile conflicts, missing live config and zero-paid behavior under dummy-key/environment flags.
- Chromium verified **19 exact scenes across ten displayed days**, the rejected slot and both model-view controls at **320, 390, 430, 768 and 1440 px**. It compared rendered scene/excerpt text with the reports and made zero network/provider calls. Actual narrow and wide screenshots were inspected. This is desktop viewport verification, not a physical-device test.
- Every temporary grant is closed and each owned child server is stopped. Nine private server logs were checked for the credential, full fictional originals and generated scenes; none were present. No other paid service dispatched. Earlier preview servers, private credentials, historical grants, accounts and personal writing were preserved.

Final JAR SHA-256: `820667b3b3859bb2becc73cf2cfa3e837a3a7a506cf493b37dc3f0086465f546`.

Versions remain Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, Python 3.15.2, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Dexie 4.4.7, Vitest 5.1.2 and Playwright 1.66.1. The live adapter verified the response model ID `sarvam-105b`; no local installation or independent verification of Sarvam's underlying weights is claimed.

### Commands

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
SPRING_PROFILES_ACTIVE=mock SARVAM_API_KEY=fictional-comparison-test \
./gradlew --offline --no-daemon check bootJar --console=plain

python3 tools/evaluate-long-book.test.py
python3 tools/evaluate-sarvam-book.test.py
python3 tools/render-book-comparison.test.py

python3 tools/evaluate-sarvam-book.py --controlled --after-rejection
# The authorised one-use live scopes have already run and are closed.
# Re-running --run does not reopen or reset them.

python3 tools/render-book-comparison.py \
docs/progress/Muse-continuation/reviewed-book.json \
docs/progress/Sarvam-ten-day/reviewed-book.json \
docs/progress/Sarvam-ten-day/comparison.html

PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" \
node tools/inspect-book-evaluation.mjs \
docs/progress/Muse-continuation/reviewed-book.json \
docs/progress/Sarvam-ten-day/comparison.html \
docs/progress/Sarvam-ten-day/browser-comparison \
docs/progress/Sarvam-ten-day/reviewed-book.json

python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java \
--port 18884 --report docs/progress/Sarvam-ten-day/packaged-runtime.json
```

The default launcher performs a keyless, copy-only offline preflight. Its currently used scope fails closed rather than restarting. Live keys, TLS material, grants, operator hashes, review receipts and application logs stay private under `runtime/sarvam-ten-day/` and are excluded from public source. A new paid run needs a fresh explicit scope; no open-ended paid testing is left enabled.

The comparison is complete as a **ten-input test**, with a visible failed day. It does not demonstrate a fully accepted ten-chapter Sarvam book or establish quality for arbitrary diaries, other languages or longer arcs. Nothing was committed, pushed, published or deployed. Suggested commit title: `Preserve paid story memory and add bounded Sarvam comparison evidence`.
