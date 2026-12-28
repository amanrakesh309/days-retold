# UX-F — Hindi title schema follow-up

Recorded 2026-12-27 UTC. Product: **Days Retold**.

## Observed live blocker

One explicit rerun of the existing fictional Hindi fantasy input failed STORY_LANGUAGE_MISMATCH. The safe response does not identify whether the scene title, proposed book title or both failed; no discarded provider body was logged, copied or reconstructed. The previous unaccepted preview remained readable and My Book still contained the same two accepted chapters. The pending title-and-scene translation was **not sent**. [Live outcome](UX-E/live-rerun-results.json).

The used scope remains closed. That attempt stopped the ledger at sequence 38, with 12,515,447 integration-reservation subunits and 18 operations; reason UNCERTAIN_DEBIT. The failed attempt retained 189,520 subunits (0.189520 ledger credits). Actual provider debit is not independently verified. Following the owner’s explicit approval, the standalone retained-reservation review advanced the sequence to 39 and cleared the stop. All 12,515,447 subunits and all 18 operations remain reserved. No refund, reset or paid request occurred during review. [Resume evidence](UX-F/retained-ledger-resume.json).

## Concrete offline change

The prompt requested Hindi titles, but the model-facing schema still allowed generic English strings in both title fields. StoryResponseSchema now specialises Hindi title and proposal.bookTitle with Devanagari patterns and field descriptions. Exact reviewed proper names remain allowed, including Latin-script names such as Blue Door. Names are escaped as literal regex text. English requests retain the shared schema; specialising one request cannot alter later requests.

The independent response guard remains active. No returned title is rewritten or repaired through another model. The [Sarvam chat-completions guide](https://docs.sarvam.ai/api/token-factory/chat-completions) describes strict JSON Schema output and independent validation. **The live request was rejected with HTTP 400 / INVALID_REQUEST; acceptance and enforcement of these specific Unicode patterns remains unverified.** The separate Managed Agents API has different schema restrictions and is not evidence for this direct chat endpoint. The safe failure category does not identify which request field was rejected.

## Verification

Work was isolated in /private/tmp/days-retold-title-schema-01a2b834/source. Three new tests check English rejection, Hindi acceptance, exact names with regex punctuation and isolation from English requests. Two failed before the schema change. A loopback adapter test verifies both constraints reach the model-request body and that a valid Hindi response returns after exactly one request.

| Check | Observed result |
| --- | --- |
| Gradle offline check, bootJar and livePreflight | Pass: 212 server tests, 322 Vitest tests, TypeScript checks, production frontend and combined JAR |
| Full Playwright suite against mock port 18227 | 84 passed; zero skipped/flaky/unexpected |
| Packaged-JAR verification, port 18228 | 13 profile/startup scenarios passed; zero paid provider requests |
| Static resource comparison | All 27 frontend resources are byte-identical to UX-E; its 18 responsive/200%-zoom captures still describe the unchanged UI |
| Unapproved BudgetReview draft check, before owner approval | BUDGET_REVIEW_APPROVAL_REQUIRED_NO_MUTATION; no receipt, ledger mutation, key, grant or provider request |

Versions: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1 and Chromium 161.0.8219.4. [Commands and evidence](UX-F/offline-verification.json) · [Unchanged UI captures](UX-E/browser-capture.json).

New candidate SHA-256: 49da89828ab8ac4151e6a1b1ced9a86d232311ad519965da547683a4b8c9cbd7. This candidate was submitted once in the live check below. The provider rejected the request; no usable story response was returned.

The schema class, its new language-schema test and the adapter test were transferred after comparing shared-workspace hashes. This continuation adds only its own launcher, launcher tests, approved input manifest and evidence. The previous reader-test process was stopped through its own launcher to release the retained H2 ledger for review. Other-thread files, branches, commits and servers are untouched. The fresh candidate was started privately by the owner for the bounded live run below.

## Owner-approved retained review and bounded rerun

The owner explicitly authorised resuming the ledger with every reservation retained and rerunning the Hindi and title/scene checks within **2 new ledger credits**. BudgetReview checked the exact stopped ledger and applied RETAIN_ALL_RESERVATIONS once. Its receipt records sequence 38 → 39, unchanged reservation amount and unchanged operation count. Used grants remain closed and are never reopened.

The fresh one-use scope permits one Hindi attempt and one title-and-scene translation: two application operations, at most three provider requests, no narration and no automatic retry or repair. Its new reservation ceiling is **14,515,447 subunits**, below the original reader ceiling of 19,694,840. Its operation ceiling is 20. The [approved manifest](UX-F/approved-live-inputs.json) requires the same fictional input and exact **Kaelen** / **Blue Door** preservation. The preview must remain unaccepted.

The offline quote is 197,100 subunits for the story plus 1,548,000 for translation: **1,745,100 subunits (1.745100 ledger credits)**. This is a reservation bound, not an observed provider charge. The earlier [proposal](UX-F/retry-proposal.json) is retained as historical pre-approval evidence.

The new launcher pins the verified JAR, approved manifest, previous closed grant, unchanged operator hash, completed review and receipt. Twelve isolated tests pass, including refusal before ledger/key access for a missing receipt, unapproved review or released reservation. The owner-terminal keyless command also passes against the real retained ledger:

```sh
python3 tools/run-title-schema-live.test.py
python3 tools/run-title-schema-live.py --check
```

The keyless preparation read no key and created no live grant or paid request. The owner then started the new process privately with this launcher and signed in in the retained Codex tab:

```sh
python3 tools/run-title-schema-live.py
```

The approved stop rule was applied after the first provider rejection. No second paid action was sent. Narration, physical devices and deployment remain untested.

## Observed live rerun — request rejected

The owner signed in in the retained Codex tab. The outgoing Hindi request was reviewed again: the same fictional 25-character excerpt, fantasy, hi-IN and the approved world setting, with no alias, facts, recap or unfinished thread. Replacement was explicitly confirmed once.

The provider returned **HTTP 400 / INVALID_REQUEST**. The app displayed PROVIDER_REQUEST_REJECTED and paused processing. Safe logs retain only service STORY, category HTTP, numeric status 400, allowlisted provider category INVALID_REQUEST and reservationRetained=true. No provider body or message was logged, copied or reconstructed. The exact rejected field is unknown; the title-pattern hypothesis is not confirmed by this error category. The [direct chat-completions documentation](https://docs.sarvam.ai/api/token-factory/chat-completions) describes strict JSON Schema output but does not establish support for these particular patterns.

| Check | Observed result |
| --- | --- |
| Hindi generation | One application operation / one provider request; rejected before a usable result |
| New Hindi scene and proposed book titles | Unverified; no replacement was stored |
| Title-and-scene translation | Not sent, following the approved stop-on-failure rule |
| Prior Hindi preview | Preserved, 289 characters, original negation still present; remains unaccepted |
| Accepted book | Same two chapters |
| Original translation source | Same 20-character title and 362-character scene; Kaelen and Blue Door each remain exact once |
| Saved translation | Not replaced; new translation quality and name preservation remain unverified |
| New reservation | 197,100 subunits (0.197100 ledger credits), within the two-credit cap |
| Retained ledger | Sequence 41, 12,712,547 reserved subunits, 19 operations, stopped UNCERTAIN_DEBIT |
| Grant | Closed automatically; all earlier closed scopes remain closed |
| Saved reading / health | Previous preview and original chapter remain readable; packaged app health UP |

The reservation is retained in full. Actual provider debit is not independently verified. The unused 1,802,900 subunits are not permission to bypass the stopped ledger or reopen this scope. No retry, repair, fallback, narration, translation, ledger review, refund or reset followed the failure.

No application code changed during this rerun, so the earlier offline suite results above remain separate from this failed live check. Only this thread’s scope, ledger and UX-F evidence changed; other-thread work and servers are untouched. [Structured live results](UX-F/live-rerun-results.json).
