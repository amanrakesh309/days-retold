# UX-D — story quality and remaining Hindi checks

Recorded 2026-12-27 UTC. Public product: **Days Retold**.

## Implemented

New story requests tell both local and Sarvam models to preserve the reviewed event, choices and negation. Comedy uses understatement instead of adding people, audiences, dialogue, errands, durations or personal history. Continuing fantasy must recap the new scene rather than copy earlier history. Voice directions have explicit JSON cue fields and remain outside prose.

Both server and browser reject a new response when its recap exactly repeats the included prior recap after Unicode, case and whitespace normalization; when it introduces bare uppercase sound controls absent from the reviewed material; or when comedy introduces an explicit quantified duration absent from its excerpt. These errors are safe, nonretryable categories. No automatic repair call, provider fallback, local prose rewrite or replacement memory is created. An unusable replacement preserves the original and earlier take, including after reload.

The duration check recognizes digits, English number words through twenty, Hindi number words through ten, and common English/Hindi time units. It permits equivalent reviewed forms such as digits versus number words. Indefinite “a day” idioms remain allowed. Reviewed literal cue words remain valid, as do structured cue fields. These narrow guards do **not** prove general factual accuracy or detect semantically repeated paraphrases; prompt constraints and human review still matter.

The labelled mock continuation now adds a new action and recap for a required detail. Existing saved chapters and earlier generated prose are not rewritten.

## Observed offline verification

Work was built in `/private/tmp/days-retold-quality-fix-01a2b834/source`, with a sanitized environment and the existing isolated Gradle/browser caches. No real key or paid client was used.

| Check | Result |
| --- | --- |
| `./gradlew --offline --no-daemon check bootJar :server:livePreflight --console=plain` | Pass; 200 JUnit/MockMvc tests, 316 Vitest tests, TypeScript checks, production frontend and combined JAR |
| `playwright test --workers=1 --reporter=list,json` against mock port 18207 | 83 passed, zero skipped/flaky/unexpected in the final run |
| `python3 tools/verify-packaged.py --java …/bin/java --port 18208 --report …` | All 13 packaged profile/startup scenarios passed; zero paid provider requests |
| `python3 tools/run-quality-finish.test.py` | 9 passed; closed-parent checks, intact retained budget, fresh scope, unchanged total ceilings, no password prompt and no restart |
| `node tools/capture-story-quality.mjs` | 12 fictional screenshots; 320/390/430/768/1440 CSS pixels and native Chromium 200% zoom; no horizontal overflow, external request or unexpected POST |

The new Java and TypeScript quality suites share 19 independent fictional golden cases. The initial tests exposed eight missing rejections. A subsequent ordinary-day regression exposed an overstrict indefinite-duration check, which was removed. An HTTP-stub adapter test first exposed loss of the safe quality category, then passed with exactly one request per rejected response. Two new language-parameterized mock-continuation tests failed before the mock change and passed afterward. The finishing launcher’s security tests likewise failed before its parent-scope checks were implemented.

The first broad browser run found the mock recap regression and an intermittent sample-audio assertion. After the fixture fix, a sandboxed rerun was blocked by Chromium process-launch restrictions. The final run outside that sandbox passed all 83 tests, including sample audio. This observes browser playback state, not audible sound or physical-device behavior.

Captured layouts were visually inspected at every required width and at native 200% zoom. [Capture metadata](UX-D/browser-capture.json), [320px error](UX-D/screenshots/320-quality-error.png), [1440px error](UX-D/screenshots/1440-quality-error.png), [200% error](UX-D/screenshots/zoom-200-quality-error.png) and [preserved story](UX-D/screenshots/390-preserved-take.png). The captures use only independent fictional inputs and mocked responses.

Versions: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1, Chromium 161.0.8219.4. These versions were exercised together by the build and browser checks.

Verified JAR SHA-256: `21629dde58b27327890ee0f2c6cb6ecdea2e57ae8e87f6a8baa6d07caa230277`.

## Observed live continuation

The previous reader grant remains closed. Its five used operations and every reservation were retained. The finishing session began at sequence 32, with 10,697,307 integration-reservation subunits and 15 ledger operations, healthy and not stopped. It permitted STORY and TRANSLATION only, retaining the original absolute ceilings of 19,694,840 reserved subunits and 17 total operations. The owner launched the pinned JAR and signed in through the Codex browser. No narration, transcription, English quality retest or retry was performed.

[Approved finishing inputs](UX-D/live-finish-inputs.json): one world-only Hindi fantasy from the fictional negation sentence, left unaccepted; then one Hindi translation of the existing first fictional English chapter, capped at 800 source characters. Before generation, the visible outgoing JSON was checked: Hindi fantasy, the approved fictional sentence and world, empty facts, no alias, recap, unfinished thread or required detail. The empty facts array carries no book memory. The source for translation was 362 characters, within the 800-character limit.

| Live check | Observed result |
| --- | --- |
| Hindi fantasy, Sarvam `sarvam-105b` | One successful request; 289-character scene marked `lang="hi"`. Negation was preserved in both scene and proposed recap. Scene, proposed detail, recap and thread use Devanagari; no leaked uppercase cue words. The saved fictional source remained unchanged. Preview stayed unaccepted. |
| Hindi translation, Sarvam Mayura v1 | One successful request; a 393-character saved translation. The three paths, crescent marking, door action, mist and distant chimes remain recognizable. Source metadata identifies Mayura v1 and local storage. This is a functional pass with language-quality findings below, not a claim of polished translation. |
| Saved reading | Showing the original, reopening saved Hindi, reloading and reopening saved Hindi again produced exact text equality for both versions. The page explicitly said the saved translation opens locally. |
| Book preservation | My Book still listed exactly the same two accepted fictional chapters. The new Hindi take remained a preview. No original, take, chapter or workspace was deleted or reset. |
| Admission and ledger | Exactly two new operations. Final sequence 36; 12,325,927 integration-reservation subunits; 17 total ledger operations; healthy, not stopped. The finishing grant automatically moved to its closed marker. No additional paid operation occurred during cached viewing or reload. |

**Remaining language polish.** The Hindi story's proposed title remained English. The scene and recap passed the planned Hindi negation review, but the title did not fully follow the language selection. The independent translation test also exposed awkward Hindi wording and rendered the established proper name “Blue Door” as a descriptive Hindi phrase, with an awkward gender/word form. Its main events were recognizable, but name continuity and editorial quality are not accepted as fully verified. These findings are retained for follow-up; no repair, regeneration or additional translation was requested.

Live desktop screenshots of the fictional Hindi preview and translation were inspected in the Codex browser. Devanagari marks were readable and the story action remained in the document flow. These inline observations are separate from the exported mock screenshots; no live mobile, 200%-zoom, physical-device or audible-playback claim is made.

The two operations added **1,628,620 reserved subunits (1.628620 ledger credits)**: 180,620 for the story and 1,448,000 for translation. Across the original reader allowance, all seven operations have now been used and 2.631087 ledger credits reserved. These are retained application reservations; actual provider debit was not independently checked. Financial headroom does not reopen the exhausted operation grant.

The corrected English recap and comedy behavior has offline evidence only; no additional English provider call was made. Narration, hosted deployment and physical recording/device behavior remain unverified. [Machine-readable live results](UX-D/live-finish-results.json).

The owner entered the API key privately in their own Terminal. The launcher reused only the existing opaque operator-password hash. It did not read an existing process environment for a key, save a key, reopen an old scope, reset the ledger or refund holds. The server remains available for saved reading with paid admission closed.

## Preservation

Only this task’s 22 source/test/tool/plan files and new UX-D evidence/report files are transferred from the isolated tree, after comparing each destination to its initial hash. Other-thread documents, images, commits, branches and application processes are untouched. The only live-server replacement is this thread’s already closed reader app on port 18157. Browser storage remains at the same origin and is not cleared. No pushing, publishing or external messaging was performed.

The two bounded live checks are complete. Core generation, translation persistence and book preservation were observed; the language-quality findings above remain open. Broader model-quality acceptance is not implied.
