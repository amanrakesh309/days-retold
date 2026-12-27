# Blue Door · named-detail instructions fixed offline

**Later contract fix:** after the live retry below also omitted the detail, [an optional reviewed name/kind requirement and request-aware enforcement were implemented and verified offline](blue-door-root-cause-fix.md). The prompt-only artifact and results below remain historical. Current retained reservation is **9.53098**; no further paid retry is authorised.

**Latest follow-up:** the [approved single live retry ran and failed the recurring-detail gate again](blue-door-retry-live-result.md). It reserved **0.15418**, cumulative **9.53098**, and is closed. The offline results below remain valid application/fixture evidence, but the prompt change did not establish live model compliance. No further paid attempt is authorised.

**The clarified prompt and application paths are verified offline. No new Sarvam request or credit was used.** All **9.37680 integration credits**, eight operations and sequence 18 remain intact. Live model compliance is still untested; the earlier four-step scope remains used and closed.

## Change and boundary

The first live fantasy was structurally valid but supplied no recurring detail. A recap mentioning the door did not create a fact, and the acceptance UI correctly showed zero. The architecture explicitly allows chapters with no new fact, so rejecting every `detail:null` response or inventing a fact from its recap would change the contract.

The shared [memory instructions](../../../server/src/main/java/com/twisteddiary/story/MemoryProposalInstructions.java) now tell both adapters to put a deliberately introduced new recurring name in the **scene and separate `proposal.detail` object**, with the exact reviewed name, kind and a scene-grounded fact. They explicitly distinguish a recap mention from a detail, include a generic structure-only example prohibited from being copied into another story, and require a conditional check before returning JSON. Reviewed name corrections still apply; omitted context must not be reconstructed. The valid no-new-detail/null branch remains.

No API schema, parser, browser memory writer or acceptance rule changed. There is no Blue Door-specific name detector, client-authored replacement fact, automatic chapter acceptance, background call or paid retry. A good proposal still requires the writer's explicit local confirmation.

## Fresh verification

| Check | Result |
| --- | --- |
| Prompt regression before/after | Two new adapter checks failed against the old wording; both adapter suites passed after the change. |
| Clean isolated combined build | **157 JUnit**, **275 Vitest** across 35 files, TypeScript, production frontend, provider-stub test and combined JAR passed. No JUnit failure/error/skip. |
| Packaged runtime | **13** profile, health/capabilities, deep-link, safe API error, CSRF, profile-conflict and restricted-provider cases passed. |
| Packaged admission | **6** missing/unapproved/private-session/operator cases passed without an authorised paid client or provider request. |
| Browser suite | **64 passed**, zero failures/flaky/skipped, in **12.8 seconds**, on a keyless loopback mock server and disposable Chromium contexts. |
| Budget/launcher regressions | Existing **78 Python tests** passed with fictional keys, processes and ledgers. |
| Layout evidence | Six fictional scrolled memory previews at **320, 390 and 1440 px** were captured and visually inspected. No horizontal overflow was observed; the positive preview shows one fact, the negative shows none. Dialog content scrolls; the screenshots do not show its entire form at once. |

The new adapter fixture verifies exact transport of the Blue Door detail and a complete scene longer than 500 characters. Frontend tests verify no memory write before confirmation, one exact fact after confirmation, database reopening and the next entry's memory snapshot. The null-detail case verifies cancellation preserves the exact original, take and empty book with no network call. Browser regressions repeat acceptance/reload/next-context and null cancellation against the packaged app using intercepted fictional responses, with exactly one story POST in each case. These tests do not simulate a genuine model's choice of fact.

Evidence: [build](blue-door-fix-build.json), [packaged runtime](blue-door-fix-runtime-verification.json), [admission](blue-door-fix-admission-verification.json), [browser results](blue-door-fix-browser-verification.json), [final privacy/budget checks](blue-door-fix-verification.json). Example captures: [one proposed fact at 390 px](blue-door-fix-screenshots/blue-door-detail-390.png), [zero facts at 390 px](blue-door-fix-screenshots/blue-door-no-detail-390.png).

The clean build initially missed the dependency cache inside its temporary copy; sharing the existing local npm cache resolved it and the full clean build was repeated with Gradle/npm offline. The first restricted Chromium launch aborted; the same offline suite passed after using the required local process permissions. Neither failure caused a provider request.

## Artifact and reproduction

The tested candidate is **36,287,358 bytes**, SHA-256 **`9a657e3bc341c9c9839be517a93545b529922890a601b4360ad10cdbd8e8bf64`**, preserved privately at `runtime/p7-blue-door-fix/candidate.jar`. Its fresh build used the current source without prior outputs or installed node modules, with existing dependency caches, Java **21.0.13.0.3**, Gradle **9.8.2**, Node **26.12.1**, npm **11.20.0**, TypeScript **7.1.2**, Vite **8.4.6**, Vitest **5.1.2** and Playwright **1.66.1**. No dependencies changed.

The existing `server/build/libs/twisted-diary.jar` remains unchanged at **`287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc`**. It and the owner's 8087 reader were not replaced or restarted. Used grants/markers and the earlier private pinned JAR remain intact. The candidate has not been deployed or activated for live work. Isolated test servers and temporary build material were removed afterward.

The clean source copy ran:

```sh
./gradlew --offline clean check bootJar --console=plain
```

Keys and live-session environment values were explicitly unset. The temporary copy used the existing Gradle cache and a temporary symlink to the existing npm cache; no real runtime directory was copied. Packaged verifiers ran with the candidate as that copy's `server/build/libs/twisted-diary.jar` on ports 18087 and 18090. Browser tests ran on its keyless mock server at 18092:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" npm --prefix web run test:e2e
```

Use a separately started keyless candidate mock server for that reproduction. The two new cases match `--grep 'Blue Door proposal'`; `BLUE_DOOR_EVIDENCE_DIR` enables the six fictional captures. The existing production reader and used live launcher are not test targets.

## One proposed safe retry

The [one-call proposal](blue-door-retry-proposal.json) is **one English fantasy regeneration of the same first fictional entry, capped at 0.2 additional integration credit**, retaining every existing **9.37680**. Its absolute proposed ceiling is **9.57680**. No continuation, tower, comedy, translation, transcription, narration or fifth operation is included.

A pure Java helper loaded the actual updated serializer from the candidate, without Spring, a key, ledger or client. The complete request has **4,765 serialized bytes**, conservative input bound **5,789** after the existing 1,024 overhead, and **768 billed output tokens including reasoning**. At the existing reviewed 20/50 subunit reservation rates, the new hold is bounded by **0.15418 credits**, cumulative **9.53098**. The cap is a ceiling, not a provider debit forecast.

Before sending, we need **fresh explicit approval** of that one-call cap, a **new unused one-operation scope** pinned to this candidate and **9.37680 / eight operations / sequence 18**, then local hidden key entry and Chrome operator sign-in on 8088. New paid approval has not been given and no grant has been created; the old scope cannot be reused. The original, world, English choice and empty approved memory must be reviewed again, with no old scene, name hint or hidden rejected context in the request. A successful operation would end at **nine operations / sequence 20**. The previous saved preview must survive a failed replacement.

The manual recurring-detail gate remains: stop if the new result lacks a correct scene-grounded Blue Door fact, leaks the structure example or otherwise fails review. No automatic retry is authorised. Offline checks cannot guarantee model compliance. Live continuity, provider debit reconciliation, Pro, hosted/device checks and P7 completion remain pending. No commit, push, publication or paid activity was performed.
