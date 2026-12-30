# Muse continuation: prompt, memory and ten fictional days

31 December 2026 IST. Local owner-authorised follow-up. No publishing, deployment, paid inference or personal diaries.

Muse now receives a bounded, reviewed working state, recent accepted openings and recently resolved questions. The final ten-day sequence gives four explicit questions an on-page answer, keeps the day-eight letter unsent and delivers it on day ten. Openings are more varied. This is a useful improvement, but spatial continuity and the precision of proposed memory still need writer review.

[Read the final book](Muse-continuation/book.md) · [Side-by-side reader](Muse-continuation/book.html) · [Exact responses and editorial notes](Muse-continuation/reviewed-book.json). The HTML and screenshots are local generated artifacts. The Markdown, JSON, fixtures and report are versioned evidence.

## What the actual reading showed

The same ten fictional diary excerpts, world and deliberately selected recurring details were used throughout. Nothing from the authored fixture scenes was substituted into model output. Each run kept the model's own prose, recap and thread proposals. The harness simulated approval of the fixture-selected detail, deliberate Mira-to-Bell-Tower replacement and resolution flags; it did not perform real writer acceptance in Dexie. Unselected detail proposals remain visible in the response.

| Experiment | Completed chapters / story requests | Editorial finding |
|---|---:|---|
| [Earlier Muse baseline](Local-model-comparison/muse/book.md) | 10 / 10 | Letter arc completes, but dusk openings and the route question repeat. |
| [First rolling-state run](Muse-continuation/first-book.md) | 10 / 10 | One question resolves, but every opening starts with Mira. The chosen alias collides with the helper Mira, and the final recap ends incompletely. |
| [Opening and goal refinement](Muse-continuation/second-book.md) | 10 / 10 | Subjects vary and Mira remains a separate helper. An invented waiting-letter question stays unchanged through all ten chapters. |
| [Final on-page-payoff refinement](Muse-continuation/book.md) | 10 / 12 | Questions resolve in chapters 2, 3, 4 and 10. The letter leaves an empty hand at the end. Some spatial and memory errors remain. |

This follow-up made **32 local story requests: 30 completed chapters and two rejected first-chapter attempts**, with **zero automatic retries and zero paid requests**. The prior comparison is separate. The two final-prompt rejections returned `STORY_REQUIREMENT_UNMET`; neither produced an accepted chapter. Their failed records are retained in [attempt one](Muse-continuation/run-three-attempt-one.json) and [attempt two](Muse-continuation/run-three-attempt-two.json). Both subsequent resumptions were explicit and appear in the final report. The exact failing field was not captured for those two attempts, so no root cause is claimed.

The last explicit resumption used a loopback-only observation relay with the same JAR, model, prompt, schema, temperature and output cap. It forwarded the provider response unchanged and recorded only types, lengths and match flags in [shape diagnostics](Muse-continuation/provider-shape-diagnostics.json). It retained no raw provider reasoning or rejected prose. The relay is stopped. Its ten completed responses matched the requested model. The transport change is not claimed to have fixed the earlier failures; sampling was not seeded.

### Final sequence, read as a story

| Day | Development observed | Thread/state consequence |
|---|---|---|
| 1 | One route is selected; Blue Door leads into a lantern-lit lane. | The other sketches stay unchosen. The question concerns the lane's end. |
| 2 | Repairing Lantern reveals the descending stair at the lane's end. | The old question is answered on the page and marked resolved. |
| 3 | Mira helps mark the turn while they reach the stair bottom. | Mira stays distinct from the protagonist; the stair question resolves. |
| 4 | The corrected map leads to the entrance without getting lost. | The turn question resolves; the next thread is null. The return to the same Blue Door is spatially unclear. |
| 5 | Bell Tower becomes the next stop. | No forced mystery. The detail proposal reverses the scene's mark-then-climb order and should be corrected or skipped in review. |
| 6 | A knock answers the tap at Blue Door. | The explicit thread stays null. The prose nevertheless creates an implicit hook, showing the field is not a complete plot inventory. |
| 7 | Lantern enables reading the sign at the marked stop. | The recap incorrectly keeps Bell Tower as a future destination despite the marked-stop arrival. |
| 8 | The letter is deliberately kept unsent for checking. | The negation survives. The opening resembles day nine's folded-letter construction. |
| 9 | The corrected letter returns to Bell Tower; the collection slot is found. | A concrete delivery question is introduced. The recap's correction/return order needs attention. |
| 10 | The slot accepts the letter, leaving an empty hand; a new page is imagined. | Delivery resolves, next thread is null, and the final state is a complete thought. |

The final run has ten unique titles, no repeated first-five-word prefix within the last three chapters, four marked resolutions and a final closed-history queue of three questions. Its ten completed requests averaged 33.70 seconds; scenes averaged 493 characters, with a maximum of 638. These are observations from this machine with other verification running, not controlled performance benchmarks. Prefix success is partly enforced by the new guard and is not a literary score: the day-eight/day-nine sentence pattern still repeats. [Mechanical comparison](Muse-continuation/comparison-metrics.json).

The preferred alias is now a fantasy epithet to reduce given-name collisions; the final alias, “The Sketch-Chooser,” avoids the earlier Mira collision but is stylistically awkward. The first scene also uses the generic label “The protagonist.” Original prose is retained, rather than polished after generation. All editorial observations are the assistant's subjective assessment; `qualityVerified` remains false and independent human review is pending.

## Memory and prompt changes

The owner request supersedes the earlier fresh-scene-only recap rule and the prohibition on every historical excerpt. The four source-of-truth documents record that scope change. Full historical prose still stays local.

| Visible request field | Bound | Source and purpose |
|---|---|---|
| `recap` | 240 Unicode code points; prompt target 160–200 | Approved rolling state: useful completed choices, current goal and changed object states. Replace obsolete details rather than append every event. |
| `facts` | 3; names 80 / facts 160 | Writer-approved recurring people, places or objects. Existing replacement/skip rules remain. |
| `thread` | One question, 160 | Current actionable obstacle; null is allowed after a payoff. Preserve an unanswered goal rather than swap in an unrelated mystery. |
| `recentChapters` | 3; title 80 / opening 160 | Title and first-sentence excerpts from accepted takes, derived inside the guarded repository snapshot. No rejected previews, full scenes, IDs or full diary history. |
| `resolvedThreads` | 3, each 160 | Recently closed questions, archived only by a locally approved resolution. Older closures can fall out of this queue. |

The prompt now asks for consequences, varied grammatical subjects and sentence structures, useful state instead of decorative summaries, short-term obstacles, and earned on-page fantasy answers. A fictional question may be resolved through current fictional staging consistent with the reviewed diary action; invented real-life history remains prohibited. Scene targets are 350–550 characters with the existing hard maximum of 800; completed sentences are requested below the limit. The 768-token completion cap and temperature 0.2 remain unchanged for the local comparison.

`proposal.resolvesPreviousThread` is optional for legacy response compatibility, and required in generation schemas when `recentChapters` is supplied. The memory-review checkbox defaults on only when the proposal resolves the exact thread that was reviewed. The writer can decline or manually approve a resolution. Approval archives the previous question and caps the queue at three. Existing chapter snapshots restore the earlier queue and openings during rollback; optional memory fields need no database/index migration.

The new history is visible in Story settings and can be left out. Withholding any approved alias or recurring detail also clears recap, active thread, opening excerpts and closed questions to avoid indirect reintroduction. The omitted names are checked across all outgoing text. Leaving a group out changes only the reviewed request, not the stored book.

Java and TypeScript reject a repeated normalized five-word opening, reactivation of an exact normalized closed question, or an invalid resolution claim. They never rewrite the prose or retry. These guards cannot detect every paraphrase, implicit hook, spatial error or mistaken event order. Shared Sarvam formatting and reservation calculations include the new fields, verified only with loopback fixtures; paid access rules remain unchanged.

## Growth and ownership

The model packet has a fixed bound as chapters accumulate. Full originals and accepted prose stay in browser storage; the server persists no diary content and runs no extra summary/retrieval call. A synthetic Dexie test at 5, 10 and 100 accepted chapters measured **754, 755 and 756 request bytes**, including three recent openings and three closed questions. The two-byte difference is the synthetic page number. [Growth evidence](Muse-continuation/context-growth.json).

Actual final-run packets reached 1,800 bytes because the generated state and excerpts were longer. Synthetic byte counts are not a universal packet size. The 100-chapter test verifies storage and bounded selection, not a 100-day literary arc. One active question, three facts and three recent closures can lose useful distant detail; robust multiple-arc books may need a separately designed, reviewed retrieval or hierarchical memory feature. This change does not claim that capability.

## Verification

[Verification manifest](Muse-continuation/verification.json), [final packaged checks](Muse-continuation/packaged-runtime-final.json) and [browser fixture flow](Muse-continuation/browser/ten-day-flow.json).

- Offline combined `check bootJar` passed: **288 JUnit tests**, **461 Vitest tests in 60 suites**, frontend type checking and production Vite build, and the bundled JAR.
- **8 Python evaluation tests** passed, including continuation selection, closed-history bounds and refusal to resume under a different memory protocol.
- **2 Chromium fixture journeys** passed against the final packaged mock app: ten explicit acceptances, exact source links, next-request closed-question visibility/omission, beta navigation, Hindi sample navigation and zoom. The extra eleventh fixture entry is review-only; no eleventh story is generated.
- Review and resolution layouts were exercised at **320, 390, 430, 768 and 1440 px**; sample navigation also at 1000 px. Actual captures were inspected. The 390 px follow-up review confirms leaving closed questions out preserves approved memory. Desktop Chromium viewport checks are not physical-device verification.
- **13 packaged scenarios** passed: default/mock/local/sarvam admission, deep links, health/capabilities, safe unknown APIs, profile conflicts/unknown profiles, missing live configuration and dummy-key/zero-paid-client behavior. The final selected Muse server truthfully reports `ollama` / `muse-glimmer-1.5:30b`.
- All three local reading artifacts were inspected in Chromium at the five sizes above, comparing each displayed diary excerpt and scene with its report. No network or provider request is made by the self-contained readers. This is display verification, separate from the assistant's reading.
- Legacy proposals, legacy memory, first identity recovery, fact replacement, closed-question caps, Unicode spacing, privacy omission, accepted-only openings, reload and correction rollback are covered. No personal diaries, real API keys, paid audio, physical devices or live Sarvam generation were tested.

The first full check uncovered two pre-existing UI fixtures with chapter references but no accepted take; those fixtures now include the referenced take. A new quality category also needed to be preserved through the loopback Sarvam adapter. Routine syntax/selector issues were corrected and affected checks rerun. Final checks pass; no failure was hidden by weakening a guard.

The final JAR SHA-256 is `1feecc7adf9aeb25841570c25be9b7472bb07aab02cd720be38d39f36ccb6a1a`. Immutable per-run JAR and prompt hashes are in the three `run-*-config.json` files. Runtime JAR copies and application logs remain local under `runtime/muse-continuation/`.

Versions observed: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, Python 3.15.2, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Dexie 4.4.7, Vitest 5.1.2 and Playwright 1.66.1. The loopback model service reports 0.40.26. Installed Muse metadata identifies the MLX runner and NVFP4 weights, size 19,300,097,401 bytes, digest `48d59e0e5f2db7772de3d77408f35ee67da3ee92d29a181ff4fed31e64c1e156`. [Model metadata](Muse-continuation/model-metadata.json).

### Reproduction

The verification manifest records the exact build, browser, Python and packaged commands. No real key was read; the build uses a clearly fictional dummy key to verify environment isolation.

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
SARVAM_API_KEY=fictional-muse-continuation SPRING_PROFILES_ACTIVE=mock \
./gradlew --offline --no-daemon check bootJar --console=plain

/usr/bin/env -i PATH=/usr/bin:/bin:/opt/homebrew/bin \
/opt/homebrew/opt/openjdk@21/bin/java -jar server/build/libs/twisted-diary.jar \
--spring.profiles.active=local --server.address=127.0.0.1 --server.port=18868 \
--twisted-diary.ollama.model=muse-glimmer-1.5:30b \
--twisted-diary.accounts.database-base="$PWD/runtime/muse-continuation/accounts-payoff/accounts"

python3 tools/evaluate-long-book.py --base http://127.0.0.1:18868 \
--model muse-glimmer-1.5:30b --entries 10 --continuity \
--report runtime/muse-continuation/new-run.json
```

The final ten valid calls were observed through a temporary loopback relay on 18871 and app on 18872, then those processes stopped. The direct final Muse preview is on 18868. Earlier servers created for this follow-up and the final mock test server were stopped after verification; older pre-existing previews were preserved. The supported local default remains `qwen3:8b` for compatibility; Muse is explicitly selected for this work. No provider fallback or public model picker was added.

## Why Sarvam 105B was not called

The hosted story adapter already targets `sarvam-105b`; choosing Muse for local iteration is not a judgment that Muse is better. The current owner instruction keeps this work at zero Sarvam credits, and the separately authorised signed-in-writer grant covers Saaras transcription only. Reading public model documentation does not enable paid inference.

Sarvam's official documentation lists the hosted model and token pricing. Its November release also provides open weights, so Sarvam is not inherently limited to paid API use; this repository has no verified local 105B installation. [Hosted model and pricing](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b), [open-weight release](https://www.sarvam.ai/blogs/sarvam-105b-1711).

A separately authorised, budgeted Sarvam comparison should use the same fictional inputs and reviewed memory selection before making a production-quality model choice. The new prompt/schema are not live-Sarvam verified. This follow-up is ready for the owner to read and review, not a quality sign-off for arbitrary long books.

Prior deployment/README work and older previews were preserved. Nothing was committed, pushed, published or deployed. Suggested commit title: `Improve reviewed story state, opening variety and thread resolution`.
