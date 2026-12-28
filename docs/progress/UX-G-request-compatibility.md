# UX-G — Sarvam request compatibility follow-up

Recorded 2026-12-27 UTC. Product: **Days Retold**.

## Problem and bounded change

The previous Hindi attempt returned upstream HTTP 400 with the allowlisted INVALID_REQUEST category. It retained 197,100 reservation subunits and stopped the ledger at sequence 41, 12,712,547 reserved subunits and 19 operations. The pending title-and-scene translation was not sent. [Prior live result](UX-F/live-rerun-results.json).

The newly introduced complex title regex is removed only from the Sarvam wire schema. Both title fields retain their types and 1–80 character limits, strict structured output remains enabled, and native Hindi field descriptions ask for Devanagari titles with exact reviewed names. The shared/local-model schema and independent application title-language guard are unchanged. An English heading in a Hindi result still fails before a take is replaced. There is no fallback, repair call or automatic retry.

The [direct chat-completions guide](https://docs.sarvam.ai/api/token-factory/chat-completions) describes strict JSON Schema output. The [Together migration guide](https://docs.sarvam.ai/api/token-factory/migrations/from-together/chat-completion) describes a string pattern property, but does not establish support for the exact complex patterns previously sent. The safe error did not identify the rejected field. This change restores a conservative structural wire contract; actual provider acceptance remains a live check, not an offline claim.

Translation still sends the title and scene under one aggregate reservation, protects reviewed names with validated numeric slots and restores exact names only after every slot returns. No translation, UI, browser repository, original or accepted chapter behavior changed in this fix.

## Verification

Work is isolated in /private/tmp/days-retold-request-compat-01a2b834/source. The new decoder-contract test and revised wire-boundary test failed before the fix. The fixture models rejection of complex patterns; it is not a reconstructed provider error body. With the fix, the real adapter sends one loopback request, returns Hindi titles and preserves Kaelen and Blue Door. Existing title-language and story-quality guards remain covered.

| Check | Observed result |
| --- | --- |
| Focused red / green | 29 tests, two expected failures before implementation; 32 focused tests pass after implementation |
| Full Gradle check, bootJar and livePreflight | 213 server tests, 322 Vitest tests, TypeScript, production frontend and combined JAR pass |
| Packaged startup/profile/security checks | 13 scenarios pass; zero paid requests |
| Browser suite | 84 pass, zero skipped/flaky/unexpected after approved Chromium launch access |
| First sandboxed browser attempt | 82 launch failures and two passes; retained in evidence, resolved by the full rerun |
| Actual fictional layouts | 18 captures at 320/390/430/768/1440px and native 200% zoom; no horizontal overflow |
| Frontend bundle | All 27 static resources are byte-identical to the preceding live candidate |
| Fresh launcher tests | 12 pass; no key, real ledger or live grant used by tests |

Nonblocking existing notes: the unchanged 540.61 kB JS bundle exceeds Vite’s chunk warning threshold; StoryHttpTest uses a deprecated API. No dependencies changed. [Commands, versions and full evidence](UX-G/offline-verification.json) · [Fictional screenshots](UX-G/browser-capture.json).

Candidate SHA-256: **1390aaba1abe59e666a698058f5797c010c5058130d227db36077bf9dc0221a7**.

## Remaining budget and prepared live scope

The owner authorised fixing the HTTP 400 and completing the Hindi and title/scene checks with all reservations retained. The fresh scope uses only the existing **1,802,900-subunit remainder**, with no top-up. Its absolute reservation ceiling stays at **14,515,447 subunits**. It permits two new application operations and at most three provider requests; automatic retries, repair and narration remain excluded. Old used scopes stay closed.

The pure offline quote uses the actual request builder and reviewed fictional source: 8,352 input-bound units and 768 maximum output tokens reserve **205,440** subunits for Hindi; 387 masked title/scene billing units reserve **1,548,000** for translation. Total: **1,753,440 subunits (1.753440 credits)**, below the remaining cap by 49,460 subunits. This is a reservation forecast; actual provider debit is not independently verified. [Quote](UX-G/offline-quote.json) · [Approved inputs](UX-G/approved-live-inputs.json).

The retained-ledger review metadata check passed without mutation. Final resume and keyless startup validation are recorded separately after application. The new process reuses the existing temporary operator password and needs owner-only private key entry because the key was never stored. No paid request has been made by this candidate.

Successful live Hindi scene/book titles, a translated title, natural Hindi wording and exact Blue Door preservation in a fresh translation remain unverified. Keep the existing unaccepted preview and two accepted fictional chapters, send only the reviewed operations and stop on any failure. Physical devices, narration and deployment remain untested.

## Retained resume applied and startup ready

The standalone BudgetReview applied RETAIN_ALL_RESERVATIONS once: sequence **41 → 42**, unchanged **12,712,547 reserved subunits** and unchanged **19 operations**. The stopped flag is cleared. No refund, reset, key, paid client, grant or provider request was involved. All used scopes remain closed. Only the previous owned reader process on port 18157 was stopped to release its ledger. The separate mock verification server was also stopped after its checks; other-thread servers are untouched.

The fresh private scope pins this candidate, the approved fictional manifest, retained-review receipt, previous closed grant and unchanged opaque operator-password hash. Both the transferred 12-test launcher suite and the actual retained-ledger keyless startup check pass:

```sh
python3 tools/run-request-compat.test.py
python3 tools/run-request-compat.py --check
```

No new live grant or paid request exists. Private owner key entry is required to start the verified JAR, since the API key was never stored:

```sh
python3 tools/run-request-compat.py
```

After startup, reload the retained Codex operator tab and sign in there with the existing temporary operator password. Live Hindi and fresh title/scene translation verification remain pending. [Resume and unused-scope evidence](UX-G/retained-ledger-resume.json).

## Observed live result — request accepted, Hindi title rejected

The owner signed in in the retained Codex tab. The same fictional Hindi excerpt and world-only context were reviewed; alias, facts, recap and unfinished thread were omitted. Replacement was confirmed once.

The new request passed the provider request stage: **HTTP 400 did not recur**. The adapter reached its independent title-language guard, which returned **STORY_LANGUAGE_MISMATCH**. Reaching that guard requires an HTTP 200 transport response, valid model/envelope and parsed story. The safe error does not identify whether the scene title, proposed book title or both failed. No discarded prose or provider body was logged or reconstructed.

The former 289-character unaccepted preview remains readable, with its negation unchanged. The book still has two accepted chapters. The original first chapter remains a 20-character title and 362-character scene with exact Kaelen and Blue Door once each. No fresh translation was sent from the failed scope.

The single attempt retained **205,440 subunits (0.205440 credits)**. The ledger stopped at sequence **44**, with **12,917,987 reserved subunits** and **20 operations**; the grant closed automatically. Every prior hold remains retained. The remaining original cap is **1,597,460 subunits**, which covers the already-approved pending **1,548,000-subunit** title/scene translation. Actual provider debit is not independently verified.

Hindi title quality remains failed. The remaining translation is being isolated into a fresh **TRANSLATION-only, one-operation** continuation. It permits no Hindi retry, repair, narration or new budget top-up. The previous failed scope stays closed. [Structured live result](UX-G/live-rerun-results.json).

## Pending translation isolated within the original cap

The already-approved remaining translation now has its own fresh one-use continuation. It permits **TRANSLATION only**, **one application operation** and **two Mayura title/scene requests**, with no story retry, repair, narration or budget top-up. Its reservation cap is **1,597,460 subunits**; the reviewed title/scene quote remains **1,548,000**. The overall reservation ceiling stays **14,515,447** and the overall operation ceiling stays **21**, as in the previous approved scope.

Retained-reservation review advanced **44 → 45**, preserving every one of the **12,917,987 reserved subunits** and all **20 operations**. No refund, reset or new paid request occurred. The failed scope stays closed. Only its owned reader process was stopped; other-thread files and servers are untouched.

The unchanged verified JAR is pinned. Twelve new launcher tests pass, including translation-only service restriction, unchanged parent, cap enforcement, missing/tampered resume receipts and no key or ledger access on rejected setup. The actual retained-ledger keyless check passes:

```sh
python3 tools/run-title-translation.test.py
python3 tools/run-title-translation.py --check
```

No new live grant exists. Private owner entry is required for the new process because the API key was never saved:

```sh
python3 tools/run-title-translation.py
```

After startup, reload and sign in in the retained Codex operator tab, then review the original first chapter and explicitly refresh its title/scene translation with Kaelen and Blue Door kept exactly. The previous saved translation remains until a complete valid replacement arrives, then stays available as a reference. Check original/translation toggling and reload without another provider request. **Hindi generation remains failed; it has not been repaired or retried.** [Continuation evidence](UX-G/translation-continuation.json) · [Translation-only inputs](UX-G/translation-only-inputs.json).
