# Sarvam continuity follow-up

31 December 2026 IST. **The story-quality goal remains unmet.** All ten unchanged fictional inputs were tested in the final sequence, but only four responses passed the application checks. Those four still contain continuity and perspective mistakes. The prompt and memory work is reviewable on a feature branch; this report does not recommend promoting Sarvam as a reliable continuing storyteller.

Read the [ten input dates, exact retained prose and visible rejections](Sarvam-continuity/book.md), or open the local [reading page](Sarvam-continuity/book.html). The [reviewed data](Sarvam-continuity/reviewed-book.json) preserves every accepted scene and supplied context verbatim. Editorial notes are the assistant's assessment, not independent human ratings. A rejected response has no substitute prose.

## What changed

The browser derives `context.lastSceneEnding` from the last accepted take inside the existing guarded Dexie transaction. It sends at most 160 Unicode code points from that scene's final sentence, alongside the existing three facts, 240-character current-state recap, one active question, three recent opening excerpts and three recently resolved questions. The ending is visible and removable in request settings. Removing an identity or fact also clears this indirect context. It is derived locally, requires no database migration and adds no server diary persistence.

Sarvam receives provider-specific continuation priorities and an opening direction chosen from the reviewed three-opening window. The final prompt uses no concrete state examples that could be mistaken for story facts. It asks for complete short sentences, exact named details, stable physical state and explicit closure of earned goals. The existing 800-character scene and 240-character recap limits remain intact. An absent active question constrains `resolvesPreviousThread` to false in the provider schema.

The application and browser now reject a punctuation-only recap or unfinished question as `STORY_MEMORY_UNUSABLE`. Existing guards still reject copied recaps, exact repeated opening prefixes, exact recently closed questions and structurally invalid resolution proposals. These are limited checks; they do not establish semantic continuity or prove an earned resolution. Memory changes still require writer review and local acceptance.

The commit also collects the earlier authorised beta navigation, exact source-entry links, local-model selection and Muse/paid comparison work that remained uncommitted in this checkout. Unrelated hosting files and README changes are excluded.

## Actual model results

This was an iterative experiment, not one unchanged prompt run. Four development runs used fifteen requests before the final ten-input sequence. That sequence used the retained shared memory prompt plus priorities for inputs 1–4; after the rejected fourth input, inputs 5–10 used the final shorter instructions without concrete examples. Rejected dates were skipped explicitly, using only the last accepted memory. No rejected response became context and no failed date was automatically retried.

| Input | Observed result |
|---|---|
| 1 | Passed technical checks. Invented an already repaired lamp before the repair entry. The concrete priority example contaminated the fiction. |
| 2 | Passed. Repair and steady light appear, but the lamp changes location without a transition. The sealed-parchment question is marked resolved without its seal being opened or explained. |
| 3 | Passed. Mira and the marked turn appear. The proposed fact assigns an action to the wrong character; the scene and recap disagree about the lamp's light. |
| 4 | Rejected: `STORY_RECAP_UNCHANGED`. |
| 5 | Rejected: `INVALID_PROVIDER_RESPONSE`. Safe diagnostics record `finishReason=length`; no prose or provider reasoning was retained. |
| 6 | Passed. Door remains ajar, but the text copies a first-person diary sentence, repeats input 3's title and returns to an entrance already traversed. |
| 7 | Rejected: `STORY_RECAP_UNCHANGED`. |
| 8 | Rejected: `STORY_MEMORY_UNUSABLE`. |
| 9 | Rejected: `STORY_REQUIREMENT_UNMET`; the required name was absent from the scene. |
| 10 | Rejected: `STORY_RECAP_UNCHANGED`. |

There are zero alias-led openings among the four retained scenes, compared with eight of nine in the [previous Sarvam comparison](Sarvam-ten-day.md). That narrow metric improved, but one title repeats and a first-person sentence is copied. It is not evidence of good opening variety across ten successful chapters.

The door remains open/ajar in the retained scenes, avoiding the earlier explicit open-to-shut flip. Spatial continuity still resets, and the lamp state drifts. The model also closes a question without a payoff. The completed-letter arc cannot be assessed because several intervening dates and the delivery response were rejected. **Repeated openings, physical continuity and earned thread closure are not collectively fixed.**

The previous [Muse experiment](Muse-continuation.md) remains the stronger observed book, with its own documented limitations. No fresh Muse inference was run here. Neither experiment establishes quality for arbitrary diaries or long books.

## Retained attempts and spending

| Development run | Requests | Technically retained responses | New reserved credits |
|---|---:|---:|---:|
| Initial concise prompt | 1 | 0 | 0.232300 |
| Tighter decoder character limits | 1 | 0 | 0.232300 |
| Required first identity | 7 | 6 | 1.749900 |
| Short-scene revision | 6 | 5 | 1.422020 |
| Final ten-input sequence, including explicit continuations | 10 | 4 | 2.679000 |
| **Total** | **25** | **Not one combined book** | **6.315520** |

The tighter decoder limits clipped some sentences despite valid JSON. They were removed. The second start passed the app's JSON checks but failed simulated memory approval; its candidate was not retained by the then-current harness, so the exact cause is unverified. The harness now retains such a validated fictional candidate separately if that happens again. All development runs, failed starts and spending records remain in this report's directory.

The initial five-credit task ceiling was revised to 6.5 before the final sequence, under the owner's existing credit authorisation and retained 30-credit integration allowance. No integration allowance was increased and no earlier hold was released. Each continuation required an explicit retain-all operator review and a new one-use STORY-only grant. There were no automatic retries, fallback providers, narration, translation or transcription requests.

[Spending evidence](Sarvam-continuity/spending-result.json) confirms 25 new ledger operations, 6.315520 credits reserved and all temporary grants closed. These are conservative reservations, **not verified invoice debits**. The final rejected request paused the local integration ledger at `UNCERTAIN_DEBIT`. An explicit [final retain-all review](Sarvam-continuity/final-closure.json) restored its prior unpaused status without releasing any hold, creating a grant or making another provider request. The separately hosted transcription configuration was not changed.

Reservations retain the already confirmed account conversion and twice the published token rates. Public [pricing](https://docs.sarvam.ai/api/getting-started/pricing) and [chat-completion documentation](https://docs.sarvam.ai/api/token-factory/chat-completions) were rechecked. Every comparison used temperature 0.2, JSON-null reasoning effort and a 768-token completion cap. One length-rejected response reported a reasoning field's presence; its contents and token accounting were not inspected or retained, so the reason for that behaviour is unverified.

## Verification

Observed on Java `21.0.13.0.3`, Spring Boot `4.2.1`, Gradle `9.8.2`, Node `v26.12.1`, TypeScript `7.1.2`, Vite `8.4.6`, Vitest `5.1.2` and Chromium through Playwright `1.66.1`. Dependency versions remain locked; no dependency upgrade was needed.

- `JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home GRADLE_USER_HOME="$PWD/.gradle-user-home" ./gradlew check :server:bootJar --offline` passed: **298 JUnit tests, 465 Vitest tests in 61 suites**, frontend type checks, production frontend and combined JAR build.
- Four Python test scripts passed **29 tests**: paid evaluation, local evaluation, comparison rendering and rejected-date rendering. A translation-focus test now waits for the asynchronous focus restoration; no product behaviour was changed for that timing fix.
- `tools/verify-packaged.py` passed **13** startup/profile/security cases against the final JAR: health/capabilities, known deep links, unknown APIs, conflicts, missing live configuration and zero paid-client/request creation in restricted configurations.
- Two real Chromium journeys passed against the final packaged mock app. They cover ten explicitly accepted authored fixture chapters, exact original-entry navigation, memory review/removal, rollback-related state, feedback visibility, Hindi and zoom. Layouts were checked at 320, 390, 430, 768, 1000 and 1440 pixels. These checks establish the UI and storage flow, not generated prose quality.
- The local reading page was inspected at five widths. All four retained scenes and originals matched the report exactly; all six rejected slots were visible. It made **zero network or provider requests**.
- Application logs were checked for the provider credential, full fictional originals and accepted prose; those contents were absent. Private runtime files remain ignored. [Verification metadata](Sarvam-continuity/verification.json), [privacy checks](Sarvam-continuity/hygiene.json), [quality metrics](Sarvam-continuity/quality-metrics.json) and [packaged checks](Sarvam-continuity/packaged-verification.json) separate these observations.

The same constant context limits apply at 100 chapters in fixture tests; the new ending adds at most 160 code points. This is a bounded request, not indefinite semantic memory. Older facts and resolved questions can leave the active window. No real 100-day model book, physical device, audible output, deployment or independent human literary review was verified.

## Readiness

The memory review and rejection plumbing is verified. Sarvam's narrative quality is **not ready for a reliable long-book claim**. A next iteration should validate entity state and earned goal completion explicitly, and should stop early when a provider repeatedly fails these criteria. More credits and model size alone did not solve this fixture. Preserve the observed failures when deciding whether to continue with Sarvam or retain Muse for story-quality work.
