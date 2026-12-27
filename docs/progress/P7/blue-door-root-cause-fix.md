# Blue Door · explicit named-detail contract verified offline

**Latest live outcome:** the [approved one-use retry returned and saved with the named detail](blue-door-contract-retry-live-result.md), proving the non-null name/kind contract in this run. It added **0.16386**, cumulative **9.69484**, and is closed. Place grounding remains unverified; no chapter was accepted and further paid work is unapproved. The preparation and offline statements below are historical.

**Subsequent approval:** the owner has now approved [one new English named-detail retry capped at 0.2 additional credit](blue-door-contract-retry-approved.md), preserving **9.53098**. Its fresh launcher is prepared; private key entry/start and the live result remain pending. The offline evidence below records the earlier, pre-approval state.

The missing-detail acceptance gap is fixed and verified offline. **No new Sarvam request ran; all 9.53098 integration credits remain reserved.** The live model's compliance is still unverified, and no further paid retry is authorised.

## Finding and change

Both previous live outputs were valid under the old contract: `proposal.detail` could be null, and the request had no explicit requirement to retain a particular name and kind. Response checks received the style rather than the complete reviewed request. The application therefore accepted an allowed response that failed the continuity test. This was not demonstrated parser or storage loss. The model's reason for choosing null remains unknown; ambiguity between an idea named Blue Door and a fantasy place is plausible but unproven.

Fantasy review now offers **Keep a named detail in this story**, off by default, with an exact name and person/place/object choice. The optional request field is `context.requiredDetail: {kind, name}`. It contains no writer-authored replacement fact. The exact name must occur in the reviewed excerpt or match an included approved detail. Conflicting approved kinds or a different name correction block sending. Withheld-name checks include the new field, comedy sends no fantasy context, and reopening or changing entries does not silently restore an earlier requirement.

Both Ollama and Sarvam receive a shared schema specialised for the reviewed request. An explicit requirement makes `proposal.detail` non-null with the exact name and kind, and adds instructions to use that name in the scene. Ordinary requests retain their valid no-new-detail branch. Book title and alias still allow manual recovery; a new chapter-phase field was not introduced because missing identity can also mean withheld history.

Adapters, the service, browser API and take-write boundary independently check the requested detail. Null/wrong detail, wrong kind/name, a recap-only name, or a punctuation-only fact cannot replace the preview. The safe response is **502 `STORY_REQUIREMENT_UNMET`, non-retryable**. No repair, extraction request, provider fallback or automatic retry runs. For a dispatched paid failure, the existing conservative reservation remains and the ledger stops as `UNCERTAIN_DEBIT`; this was tested using a fictional loopback provider, not the real ledger.

The actual scene and proposed fact still need the writer's review. Exact name matching and a fact containing letters/numbers do not establish semantic truth or literary quality. A matching proposal becomes book memory only after explicit chapter confirmation. Sarvam documents strict JSON-schema output; schema conformance alone does not establish these application or quality requirements. [Official chat-completions contract](https://docs.sarvam.ai/api/token-factory/chat-completions).

## Fresh evidence

| Check | Observed result |
| --- | --- |
| Clean combined build | **170 JUnit**, zero failures/errors/skips; **294 Vitest**, TypeScript, production frontend, provider-stub check and combined JAR passed with Gradle/npm offline. |
| Packaged runtime | **13 passed**: profiles/conflicts, health/capabilities, shell deep links, safe JSON errors, CSRF/origin/mode controls and missing live configuration. |
| Packaged admission | **6 passed**, using fictional keys/files. No authorised paid client, provider request or persistent real ledger opened. |
| Browser regression | **66 passed**, zero unexpected/flaky/skipped, **12.95 seconds**, using disposable Chromium profiles against the new keyless mock JAR. |
| Launcher/budget regressions | **91 Python tests passed**, using fictional credentials, processes and ledgers. Used launcher pins were not changed. |
| Layouts | Six fictional captures visually inspected: review at **320, 390, 430 and 1440 CSS px**; unmet-detail error at **390 and 1440 px**. No horizontal overflow in browser assertions. Mobile controls stack; the error keeps the earlier-preview link available. |
| Source and privacy review | **256 source/configuration files** match the isolated build copy. Known fictional excerpt/setting markers are absent from this run's mock-server log. Independent static review found no material issue. This is a scoped check, not an exhaustive secret audit. |

The new positive browser test uses the real mock backend without response interception: exact reviewed fields, no processing POST while configuring, one proposed fact pending before confirmation, one chapter/fact after confirmation, and persistence after reload. The negative test starts with a valid preview, then intercepts one subsequent loopback response with fictional `detail:null`; the original, previous take, translation, audio bytes and empty book remain unchanged through reload. Its one-sample silent WAV is solely a cache-preservation fixture; no narration or audio quality was verified. Java/TypeScript regressions also cover malformed requirements, wrong name/kind, recap-only mentions, Unicode fact text, conflicting corrections, omitted context and legacy nullable responses. Initial client regression checks reproduced the missing request-aware behavior before the fix.

Evidence: [build](blue-door-contract-build.json), [runtime](blue-door-contract-runtime-verification.json), [admission](blue-door-contract-admission-verification.json), [browser](blue-door-contract-browser-verification.json), [source review and versions](blue-door-contract-source-review.json), [ledger/artifact preservation](blue-door-contract-preservation.json), [combined result](blue-door-contract-verification.json). Example captures: [review at 390 px](blue-door-contract-screenshots/required-named-detail-review-390.png), [preserved preview after omission at 390 px](blue-door-contract-screenshots/required-named-detail-unmet-390.png).

## Artifact and reproduction

New private candidate: `runtime/p7-blue-door-contract-fix/candidate.jar`, **36,293,996 bytes**, SHA-256 **`57a725acb2e9831d7cf1a4144bc533bd5220c1aee697ca6bc7d7f0fecd091994`**. The original packaged reader (`287738…3d2bc`) and earlier prompt-only candidate (`9a657e…8bf64`) remain unchanged. The owner reader and signed-in browser were not modified or restarted. No commit, push, deployment or publication was performed.

The build used a fresh temporary source copy without previous outputs or installed node modules, reused existing dependency caches, and explicitly unset `SARVAM_API_KEY` and `TWISTED_DIARY_LIVE_SESSION`. No real runtime directory was copied. Java **21.0.13.0.3**, Gradle **9.8.2**, Spring Boot **4.2.1**, Node **26.12.1**, npm **11.20.0**, Python **3.15.2**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2** and Playwright **1.66.1** were observed. No dependencies changed.

In an isolated copy with existing dependency caches:

```sh
./gradlew --offline clean check bootJar --console=plain
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --port 18087 --report /absolute/path/runtime-result.json
python3 tools/verify-p7-admission.py --java "$JAVA_HOME/bin/java" --port 18090 --report /absolute/path/admission-result.json
```

Start that copy's JAR as `mock` on loopback port 18092, with keys/session variables unset, then run from its `web` directory:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 PLAYWRIGHT_BROWSERS_PATH=/absolute/path/to/web/.browsers npm run test:e2e
```

`--grep 'required named detail'` selects the two new browser cases. `BLUE_DOOR_CONTRACT_EVIDENCE_DIR` enables their six fictional captures. The full browser run used the required local Chromium process permission; it did not use the owner's Chrome profile. Temporary test servers were stopped and the disposable source/build copy removed after verification. Private candidate and logs remain available.

## Budget and next boundary

The existing anchor is unchanged byte for byte: **9.53098 integration credits, nine operations, sequence 20, healthy `NONE`, beta/demo zero**. No amount was released, reset, refunded, reconciled or newly reserved. Both historical scopes remain stopped/closed with their used-attempt markers and archived grants; neither can be restarted.

A pure serializer forecast from this candidate, with the first fictional English excerpt and explicit `place / Blue Door`, gives **6,273 conservative input-bound tokens + 768 maximum billed output tokens**, or **0.16386 additional reserved credit** at the already reviewed rates; forecast cumulative hold **9.69484**. This is an offline reservation calculation, not an actual debit, approval, grant or runnable launcher. [Forecast metadata](blue-door-contract-forecast.json).

Before any live check: prepare a new one-use scope pinned to this candidate and the preserved **9.53098 / nine / sequence 20** baseline, review its exact outgoing requirement and bound, obtain fresh explicit bounded approval, and then perform private local key entry/operator sign-in. The old used launchers remain pinned to historical artifacts. No such scope or new approval was created here.

T30 live continuity/acceptance/correction and P7 remain incomplete. The controlled speech/name/negation and full translation/comedy quality evidence, Pro access/pricing/voices and narration, authorised hosted HTTPS/physical-device journey, billing reconciliation, candidate freeze and P8 packaging remain separate outstanding work. No paid-model, physical-device, new Ollama-model, hosted deployment or audio-quality verification is claimed by this offline fix.
