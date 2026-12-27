# Blue Door · physical-place fix and complete offline flow verified

**The offline Blue Door execution flow is verified.** The mock now depicts an actual passage with a threshold, and the installed local `qwen3:8b` produced a physical door, an action involving it and a matching proposed fact. The complete fictional acceptance/rejection/continuation/comedy/correction journey passed against the packaged app. **No Sarvam request ran; all 9.69484 integration credits remain reserved.** Current Sarvam compliance and the outstanding live/external checks remain unverified. See [current execution status](execution-status.md).

## What changed

The former instructions constrained fantasy to the existing setting/continuity without clearly permitting new fictional staging. The required kind reached the schema, but that alone could not make a named idea into a place. Shared instructions now distinguish **new staging inside this fantasy scene** from **approved history**: transpose the reviewed everyday event while preserving meaning, choices and negation; never invent real-life events, hidden past or missing-day activity, restore omitted context or change approved names/facts.

A required Place now explicitly asks for a physical story-world location with a spatial action/relation, and a proposed fact describing what the scene depicts. Person asks for a character; Object for a tangible item. Both Ollama and Sarvam receive this guidance. Fantasy review exposes matching accessible help beside the name/kind controls and retains the writer's semantic review before confirmation.

The labelled generic mock previously produced name-only output for every kind. It now supplies concrete English/Hindi place, person and object examples, preserves an included approved alias, and returns null identity proposals for established identity. There is no production Blue Door-specific detector. The API/schema shape, exact name/kind validator, original text, memory acceptance rules and historical pinned fixtures remain unchanged. No keyword classifier, locally invented replacement fact, automatic acceptance, extraction call, repair or fallback was added. The existing paid preview and owner browser workspaces were not rewritten.

## Evidence on this candidate

Private candidate: `runtime/p7-blue-door-place-fix/candidate.jar`, **36,297,714 bytes**, SHA-256 **`a1eb242a7a2b943f5ab7e563c49a4fbd820ad96d714185826db864df01ee8417`**. It has not replaced either owner reader or a historical pinned artifact.

| Check | Observed result |
| --- | --- |
| Backend test-first checks | **10 expected failures before / 10 passes after**: eight actual mock-response cases across English/Hindi, plus two adapter wire checks. Wire checks establish instructions/schema transport, not model meaning. |
| Frontend test-first check | New selected-kind/accessibility test failed before help was added, then passed with all **13 StoryFlow tests**. |
| Clean combined build | **178 JUnit**, zero failures/errors/skips; **295 Vitest** in 35 files; TypeScript, production frontend, provider-stub check and combined JAR passed with Gradle/npm offline. |
| Packaged runtime/admission | **13 + 6 cases passed**: health/capabilities, deep links, safe JSON errors, profiles/conflicts, missing live configuration and access controls. Fictional keys/files only; no real paid client/request. |
| Full mock browser suite | **67 passed**, zero unexpected/flaky/skipped, **14.22 seconds**, disposable profiles against the new keyless mock JAR. |
| Real local model observation | Corrected observation passed against the packaged `local` app and installed **Ollama 0.40.26 / qwen3:8b**. One story POST in that passing run, HTTP 200, exact name/kind, returned identity, **459 scene / 87 fact code points**, saved reload, unchanged original, no chapter accepted, zero external browser requests. Warm-model browser-to-saved-result time **8.721 seconds**, not a provider latency benchmark. |
| Existing launcher/budget regressions | **108 Python tests passed**, using fictional credentials/ledgers and mocked child/network processes. Historical launchers and used scopes were not changed. |
| Layout and preservation | **14 mock + 4 verified local fictional captures** visually inspected. Review help checked at **320, 390, 430 and 1440 CSS px**; physical previews, memory and rollback/comedy at 390/1440. Browser assertions found no horizontal overflow. **259 source/configuration files** match the isolated build copy. |

The complete new browser case uses actual mock API responses for first fantasy, continuation and comedy. Only the unaccepted red-tower response is a labelled loopback fixture, with no forwarded request. It proves:

1. Save the original; review the exact required place; show a physical passage and one proposed fact before any chapter exists.
2. Confirm once and reload: one chapter and its exact approved fact.
3. Generate but leave the red tower unaccepted; it does not enter approved memory.
4. Continue after a date gap using the approved alias/fact and explicit place requirement; excluded tower absent from outgoing context and response.
5. Confirm twice and reload: exactly two chapters, without duplicating the fact.
6. Generate comedy with no fantasy context; switching back preserves fantasy.
7. Edit the first source, cancel once, then confirm the impact: two dependent chapters roll back to zero; all three source entries, world and unrelated comedy remain, with the selected original changed only by the explicit correction.

This is simulated application-flow evidence, not live Sarvam T30. Separately, the actual local model's fictional screenshots show a door opening onto a path and a proposed fact grounded in that scene. Human inspection establishes that observed place depiction; no semantic validator was introduced. It does not establish all literary/source-fidelity criteria or guarantee another model's compliance.

## Resolved verification issues

The first full frontend run had **294 passes / one failure**: an existing comedy test clicked before the asynchronously refreshed review enabled Create story. The test now waits for the enabled state, without a timeout increase or production workaround. The full frontend suite and a fresh clean build then passed.

The sandbox initially blocked Metal allocation. Normal local process permissions allowed the already-installed model to load; no model was downloaded. Two local story generations ran in total. The first produced a physical-place scene and review, but the private observation's final original check used `region` instead of the existing `article` role. Correcting that locator and rerunning the local-only observation passed. No application change or paid retry occurred for that correction. Four initial diagnostic fictional captures are retained separately from the four verified local captures. Temporary test copies and model/app servers were removed/stopped afterward; the existing 8087/8088 readers remain untouched.

Evidence: [build](blue-door-place-build.json), [runtime](blue-door-place-runtime-verification.json), [admission](blue-door-place-admission-verification.json), [mock browser](blue-door-place-browser-verification.json), [actual local observation](blue-door-place-local-observation.json), [launcher tests](blue-door-place-launcher-tests.json), [preservation and versions](blue-door-place-preservation.json), [visual review](blue-door-place-visual-review.json), [combined verification](blue-door-place-verification.json). Examples: [actual local scene at 390 px](blue-door-local-place-verified-screenshots/local-qwen3-scene-390.png), [its proposed memory](blue-door-local-place-verified-screenshots/local-qwen3-memory-1440.png), [mock rollback](blue-door-place-screenshots/physical-blue-door-rollback-390.png).

## Reproduce and move forward

The isolated copy used the existing dependency caches and ran, with key/session variables unset:

```sh
./gradlew --offline clean check bootJar --console=plain
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --port 18087 --report /absolute/path/runtime-result.json
python3 tools/verify-p7-admission.py --java "$JAVA_HOME/bin/java" --port 18090 --report /absolute/path/admission-result.json
```

With a separate keyless mock candidate on loopback port 18092, run from `web`:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 PLAYWRIGHT_BROWSERS_PATH=/absolute/path/to/web/.browsers npm run test:e2e
```

`e2e/p7-offline-book.spec.ts` selects the complete physical-place flow. `BLUE_DOOR_PLACE_EVIDENCE_DIR` enables its eight captures; `BLUE_DOOR_CONTRACT_EVIDENCE_DIR` captures the review/error states. The real local-model observation used an additional disposable private test, not the default suite, so ordinary checks do not silently invoke a model. The temporary local model/app were stopped after observation. Versions: Java **21.0.13.0.3**, Gradle **9.8.2**, Spring Boot **4.2.1**, Node **26.12.1**, npm **11.20.0**, Python **3.15.2**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2**, Playwright **1.66.1**. No dependency changed.

The spending anchor is unchanged byte for byte: **9.69484 / ten operations / sequence 22 / healthy NONE**, beta/demo zero. No real ledger database was opened, key read, amount released/reset/resumed/reconciled or grant created. All three historical Blue Door scopes remain used and closed. The original and two previous candidate JARs retain their hashes. No commit, push, publication or public deployment was performed.

The offline execution path can now move to restricted demo/readiness work. Full P7 remains open for separately approved Sarvam continuity/quality observations, controlled language fidelity, Pro access/pricing/voices/B06, and authorised hosted HTTPS/physical-device/Mac-off evidence. Pro stays disabled. Those gaps should remain explicit during later packaging rather than holding independent offline work behind another speculative paid retry. **No further paid attempt is approved or running.**
