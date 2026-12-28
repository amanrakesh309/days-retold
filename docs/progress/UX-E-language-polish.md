# UX-E — Hindi titles and translation polish

Recorded 2026-12-27 UTC. Product: **Days Retold**. The live Hindi attempt was rejected by the title-language guard; translation was not sent. See the observed outcome below.

## Change and contract

The owner explicitly requested Hindi titles, more natural translation wording, exact preservation of names such as Blue Door, and translation of the title whenever the scene is translated. This extends the earlier scene-only boundary in architecture sections 4–5. The four provider interfaces, browser-owned originals, approved book memory and server persistence boundary remain intact. The shared source-of-truth documents were left untouched because another thread is editing repository documents; this report records the authorised contract extension.

`POST /translations` now accepts an optional source `title` and `preserveNames` list in addition to the existing scene and language pair. Names must occur in the visible title or scene. A title-bearing command returns both translated fields and is saved atomically under the existing take/source/draft/translation revision checks. Legacy scene-only API commands and saved translations remain readable. No database reset or indexed-store migration is required for these optional fields.

The reader switches its heading and scene together and restores both original fields on return. Both fantasy and comedy use the same behavior. Prepared samples have paired Hindi titles, including a read-only title match for older sample copies; their existing prose/audio are not rewritten. The local translation editor can correct the title, retains provider wording/title, and uses no credits. An explicit confirmed refresh can update an older translation; its previous title/text remain available for reference. Nothing refreshes or generates on mount, login, selection or reload.

Mayura remains the sole translation provider/model. The adapter explicitly uses `classic-colloquial` and international numerals. The official [translation reference](https://docs.sarvam.ai/api-reference/text/translate-text) documents the supported modes and per-input limit; the [translation guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation) describes classic-colloquial as the balanced conversational option. This is a deliberate mode choice, with no provider/model fallback or extra editing model.

Reviewed names use collision-free numeric slots during translation. Every slot must return with its expected count before names are restored exactly. Both server and browser verify name counts against each source field. Missing/changed slots or unusable fields reject the new pair without replacing the saved translation. Expanded provider inputs are checked against Mayura's 1,000-character limit before admission. No arbitrary provider output is rewritten into new facts.

One explicit title-and-scene translation uses two fixed provider requests under one aggregate reservation, made before either request. The whole result succeeds or fails together. A real ledger/stub test verifies the expanded inputs are fully reserved and both parts can finish if the grant closes after admission. There is no repair, retry, synthesis or background extraction request. The bundled browser action has a 40-second overall timeout; the legacy scene-only API retains its 20-second timeout.

Both story prompts now apply the selected language to the title and newly proposed book title, as well as the scene and other new memory text. Server and browser reject an entirely English title for a Hindi request, allowing an exact reviewed proper name. The existing original and previous take survive rejection. This is a narrow script check, not a general proof of fluent Hindi or preserved semantics; those still require live review.

## Offline evidence

Implementation and builds use `/private/tmp/days-retold-language-fix-01a2b834/source`, an isolated copy of the working source, with separate dependency copies and the previous thread-owned Gradle/browser caches. Subprocess environments contain only an explicit system allowlist. No key was read and no paid request was made by these checks.

| Command/check | Observed result |
| --- | --- |
| `./gradlew --offline --no-daemon check bootJar :server:livePreflight --console=plain` | Pass: 208 server JUnit/MockMvc tests, 322 Vitest tests, TypeScript checks, production frontend and combined JAR |
| `playwright test --workers=1 --reporter=list,json`, mock port 18217 | 84 passed; zero skipped/flaky/unexpected on the pinned build |
| `python3 tools/verify-packaged.py --java …/bin/java --port 18218 --report …` | All 13 packaged scenarios passed; zero paid provider requests |
| `python3 tools/run-language-polish.test.py` | Nine passed: fresh scope, intact prior reservations, closed-parent checks, original money ceiling, exactly two newly authorised operations, no password prompt/restart |
| `node tools/capture-language-polish.mjs` | 18 fictional captures at 320/390/430/768/1440 CSS pixels and native 200% Chromium zoom; reader, editor and refresh review; no horizontal overflow, external request or unexpected POST |

Regression tests first exposed the rejected bundled contract, unchanged reader heading, missing Hindi-title checks, missing local title validation/editing, and absent confirmed-refresh path. The aggregate reservation test failed with the former scene-only bound (10 units instead of the required 25), then passed after reserving the expanded scene and title together. A named mock pair initially failed name validation; the fixture now selects an explicitly written name-preserving pair. All fixture prose is independent and fictional.

The broad browser run initially failed three local-edit cases because their simulated provider responses omitted the newly requested title and transliterated a protected name. Those doubles were updated to the new contract; the final suite passes. Layout inspection found an undersized native title input, which was given full width, a 48px minimum height and visible keyboard focus before the final build and recapture.

Versions exercised together: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1 and Chromium 161.0.8219.4.

Pinned JAR SHA-256: `1c42b0f432c9610523cc40eee7cdf25de83384e0a4edbaa97d15ac711608a066`.

## Bounded live rerun — observed rejection

The owner authorised rerunning the two checks. A fresh scope permits two application operations and at most three provider requests: regenerate only the existing unaccepted fictional Hindi preview, then explicitly refresh the first accepted fictional English chapter's Hindi title and scene. Leave the preview unaccepted; preserve the two accepted chapters. Check names, events, negation, title language, wording and cached reading. Stop on a failed required review, invalid response or provider failure; never retry automatically.

The retained baseline is sequence 36, 12,325,927 integration-reservation subunits and 17 operations, healthy and not stopped. All previous grants remain closed. The new operation ceiling is 19, reflecting the two newly authorised operations; the original absolute money ceiling remains 19,694,840 subunits. No earlier reservation is refunded or reset. Narration, transcription, demo spend and unrelated generation remain excluded.

The Codex browser confirmed the existing source has a 20-character title, a 362-character scene, and one occurrence each of Kaelen and Blue Door. The expanded translation inputs total 387 billing units. A pure offline quote of the exact Hindi request and those translation counts yields 189,520 + 1,548,000 = **1,737,520 reserved subunits (1.737520 ledger credits)** at the retained conservative rates. The hard remaining session cap is 7,368,913 subunits. This quote is an application reservation bound for the reviewed inputs, not an observed provider debit or a claim about account balance.

[Rerun inputs](UX-E/live-rerun-inputs.json) · [Offline quote](UX-E/rerun-forecast.json) · [Layout evidence](UX-E/browser-capture.json).

At 21:16 UTC, after the owner launched the pinned build and signed in, the existing fictional Hindi input was reviewed again. The outgoing fields were Hindi fantasy, the exact fictional sentence, the approved world and empty facts; alias, recap, thread and required detail were omitted. One explicit preview replacement was confirmed. The result failed `STORY_LANGUAGE_MISMATCH`, so it was not saved. The safe error does not reveal which title field failed; the discarded provider body was neither read from logs nor stored for diagnosis.

The earlier unaccepted preview remained readable with its former heading and scene. My Book still listed the same two accepted chapters. No translation request, repair, retry, acceptance or deletion followed the failure. The ledger stopped with `UNCERTAIN_DEBIT` under its existing catch-all rejected-response policy, and the launcher closed the grant automatically.

Observed final state: sequence **38**, integration reservations **12,515,447 subunits**, **18 operations**, stopped. The one attempted operation retained **189,520 subunits (0.189520 ledger credits)**. Actual provider debit was not independently checked. Every earlier reservation remains retained. The estimated translation reservation was not created. [Machine-readable outcome](UX-E/live-rerun-results.json).

Consequently, a successful Hindi title, live title/scene translation wording and exact Blue Door preservation are **not verified** by this run. The UI/storage/name-protection checks above remain offline evidence. Physical microphones/devices, live mobile/200%-zoom behavior, narration and hosted deployment are untested here.

Follow-up inspection found that the model-facing schema still allowed generic English strings for both title fields. A separate offline candidate adds request-level Hindi patterns and field descriptions while retaining exact reviewed proper names and the independent response guard. This follow-up is not a live success claim. Clearing the stopped ledger and attempting additional paid work requires explicit operator review; no review or resumption has been applied.

## Preservation and access

Only this task's changed source/test/tool/fixture files and new UX-E evidence/report files are transferred after checking each destination against the starting hash. Other-thread files, branches, commits, images and servers are untouched. No push, publishing or external message is performed. The live replacement is limited to this thread's closed-grant reader server on port 18157, retaining the same browser origin and storage.

The owner entered the API key privately and signed in with the existing temporary operator password. The launcher reused only the opaque password hash. The key was not read from an existing process, saved or placed in a command, report or chat. The used scope remains closed and cannot be reopened. The old server remains available for local saved reading with paid work stopped.

`python3 tools/run-language-polish.py --check` passed in the shared workspace after stopping only this thread's closed-grant predecessor. It verified the pinned artifact, unused new scope and exact retained ledger, without a key, grant, paid client or provider request. All 41 transferred source/tool/fixture hashes match the isolated verification. [Machine-readable offline evidence](UX-E/offline-verification.json).
