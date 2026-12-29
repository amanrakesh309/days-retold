# Days Retold — deferred Hindi and translation fixes

The candidate passes offline verification and the live Hindi request now returns both titles in native Devanagari. The live scene failed semantic review: a completed past non-event became a future intention. Paid work stopped under the approved stop rule, so fresh title/scene translation remains untested. One story operation retained **0.217760 credits** of the approved **1.847460-credit** cap; **1.629700 credits** remain unused. All earlier reservations remain intact.

## Changes

- Hindi story requests end with native-language instructions requiring both the scene title and any proposed book title in Devanagari. The existing application guards remain strict. An invalid title now identifies only the fixed field category (`title` or `proposal.bookTitle`), without retaining or returning provider text. The four-field API error contract is unchanged.
- English-to-Hindi title and scene translation requests use Mayura's `modern-colloquial` mode and `fully-native` output script. English-target requests retain their prior options. Existing numeric name masking and exact restoration preserve **Kaelen** and **Blue Door**, including spacing and case. Both translated fields must pass validation before the browser replaces the saved translation.
- There is one fresh, single-use launcher for precisely one Hindi story operation and one title/scene translation operation. It verifies the closed parent, cancelled unused continuation, completed retained-reservation review, unchanged anchor, copied operator hash and pinned candidate. It never resumes an old scope or reapplies a budget review.

The [Translate API](https://docs.sarvam.ai/api-reference/text/translate-text) documents the selected Hindi options. The [Sarvam 105B API](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) and [pricing](https://docs.sarvam.ai/api/getting-started/pricing) were checked read-only. Existing conservative rates, complete-wire request bounds, 768 output tokens and low reasoning remain in force. No fallback, repair request or automatic retry was introduced.

The historical architecture table describes scene-only translation. The owner's later explicit instruction to translate the title as well governs this fix. The approved source documents and the other thread's materials are preserved.

## Observed verification

| Check | Result | Evidence |
| --- | --- | --- |
| JUnit/MockMvc | 218 passed; zero failures or skipped | [Aggregate verification](UX-H/verification.json) |
| Vitest / TypeScript / frontend production build | 322 tests across 36 files; all passed | Aggregate verification |
| Combined production JAR | Passed; SHA-256 `ffab9bfe697d67ac1058e923de240139143dab7a5e177649699260c9a35afe6a` | Aggregate verification |
| Playwright | 84 passed; zero flaky, skipped or unexpected | Aggregate verification |
| Packaged profiles, routes and security | 13 scenarios passed | [Packaged checks](UX-H/packaged-verification.json) |
| Live-admission rejection cases | 6 passed; zero paid clients/posts | [Admission checks](UX-H/admission-verification.json) |
| Fresh launcher | 17 fixture tests passed | Aggregate verification |
| Responsive translation screens | 18 captures at 320, 390, 430, 768, 1440 px and native 200% zoom | [Capture evidence](UX-H/browser-capture.json) |
| Existing real ledger, keyless | Sequence 45, 20 operations, 12.917987 credits reserved; anchor hash unchanged | [Ledger evidence](UX-H/keyless-ledger-check.json) |

Application tests first showed four expected failures against the previous code. Launcher tests first showed 15 expected failures; a subsequent public-plan permissions regression was also observed and fixed. The final suites pass. Offline browser tests use fictional fixtures and disposable profiles, not the owner's diary. All 18 captures passed overflow, page-error, external-request and unexpected-mutation checks. Images at 320 px, desktop title editing and native 200% zoom confirmation were inspected directly. These checks establish layout and contract behavior, not live model fluency or physical-device verification.

The aggregate evidence records reproducible commands, sanitized environments, tool versions and log digests. Work used an isolated source copy, separate build/cache directories and separate loopback ports. The candidate is staged under a new private runtime directory; the shared build and frozen P8/P9 packages are preserved.

## Budget and exact live inputs

| Item | Reserved credit bound |
| --- | ---: |
| Existing retained reservations | 12.917987 |
| Current retained remainder | 1.597460 |
| Explicitly approved addition | 0.250000 |
| Fresh cap | **1.847460** |
| Hindi request: 8,968 input units + 768 output tokens | 0.217760 |
| Full title and scene: 387 masked translation units | 1.548000 |
| Combined offline quote | **1.765760** |
| Quote headroom | 0.081700 |

The absolute integration reservation ceiling is **14.765447 credits**, with an absolute operation ceiling of **22**. The original broader ceiling is unchanged. No reservation is released, refunded or reset. The earlier unused continuation remains cancelled. See the [original quote](UX-H/offline-quote.json), [explicit approval](UX-H/budget-authorization.json) and [approved inputs](UX-H/approved-live-inputs.json).

The Hindi check uses the approved fictional negation sentence and world-only context. Review both native titles, the scene's negation and the proposed memory; leave the resulting preview unaccepted. The translation check uses the complete first accepted fictional chapter: a 20-character title and 362-character scene. Do not shorten or rewrite it to fit a cap. Refresh title and scene together once; check fluent Hindi and exact occurrences of Kaelen and Blue Door. Toggle the original and translation, then reload, verifying local reuse without another paid operation. Both accepted chapters and original prose remain unchanged.

There are at most two operations and three provider requests. Stop on any provider, validation, budget or required-content failure. No narration, repair, automatic retry, chapter acceptance or old-scope restart is authorized by this scope. If a bound no longer fits, stop before dispatch.

The transferred launcher also passed its real keyless `--check`; all 17 fixture tests and capture syntax passed again in the shared workspace. [Launcher evidence](UX-H/launcher-check.json) records the pinned artifact and unused scope. [Isolation evidence](UX-H/isolation-verification.json) confirms that 1,144 protected files were compared, the other thread's concurrent document edits were preserved, and the shared build and retained private files were unchanged.

## Observed live result and stop

The owner started the pinned candidate privately and signed in. The operator session, active fresh grant, exact artifact hash, full approved plan, sequence 45, 20 operations and all previous holds were verified before submission. The Hindi review showed the approved negation sentence, Hindi selected and only the world setting. Alias, Blue Door detail, recap and thread were omitted from this request. Exactly one replacement of the unaccepted preview was submitted.

Both the scene title and proposed book title were visibly native Devanagari. The application accepted and rendered the response; the former HTTP rejection and English-title failures did not recur in this attempt. The fixed provider transport accepts only HTTP 200, but no raw network response was captured. The resulting scene was 314 characters and its title 20 characters.

**Semantic review failed.** Negation remained present as a word, but the completed past fact became a future intention. The proposed recap also omitted the central non-event. This does not pass the plan's meaning-preservation check. The preview was left unaccepted. No paid retry, repair, translation or narration followed.

The two accepted chapters remain. The first chapter's complete 20-character original title and 362-character scene compare exactly with the reviewed source. Kaelen and Blue Door each still occur once with exact spelling. The old saved translation remains available. Exact names in a *new translation*, fluent translated wording, translated title and local reuse after a new translation are still **untested live**; no translation was submitted.

The single-use grant was closed and its child stopped. The other existing server remains listening. Read-only H2 metadata confirmed that all 20 earlier operations still retain 12.917987 credits and the one new STORY operation is COMPLETED with a 0.217760-credit reservation. Final state: sequence **47**, operations **21**, integration reserved **13.135747 credits**, beta/demo zero, ledger healthy with stop reason NONE. The fresh cap has **1.629700 credits unused**. These are retained conservative reservations; provider invoice debit was not observed. No refund, release, reset, replenishment or reuse of the closed grant occurred.

[Live review](UX-H/live-result.json), [read-only ledger proof](UX-H/live-ledger-check.json), [process closure](UX-H/live-process-check.json) and [preflight](UX-H/live-preflight.json) distinguish observed results from untested checks. Earlier scope/review files, the shared build and frozen P8/P9 artifacts still match their retained hashes. No other-thread files or Git state were written.

## Remaining work

Preserve completed-past negation in the Hindi scene and proposed memory before another Hindi attempt. The new title/scene translation wording and exact-name restoration still need their live check. The current scope is used and sealed; any continuation must retain all reservations and use a fresh, explicitly bounded scope within the unused allowance. Do not restart or edit the closed grant. P8/P9 frozen evidence and their live-readiness holds remain unchanged.
