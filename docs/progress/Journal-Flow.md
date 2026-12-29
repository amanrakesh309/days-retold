# Days Retold — journal, languages and book flow

Verified 28 December 2026 UTC. This implements the owner's requested recording, language, story-style, book and Settings changes. The owner explicitly selected service-specific language lists for all supported features. The four source-of-truth documents and existing design assets remain unchanged; this is an authorised extension of the earlier two-language scope, not a new phase or a claim that deferred live quality checks passed.

## 1. Honest verdict

The missing Diary-to-book action was a discoverability problem, not a chapter-count requirement. **One accepted fantasy retelling starts a book.** Dry comedy remains a separate Diary retelling. Diary now leads to the appropriate action: Make a book chapter, Add to my book, Read chapter N, or Update book preview when the book changed after generation. Acceptance still requires reviewing and confirming memory.

Language coverage was artificially limited by shared English/Hindi assumptions. The app now separates each selected model's published coverage. Recording playback and opt-in transcription remove the need to send a clip merely to inspect it. Included illustrations provide a book identity without transmitting private writing to an image service.

Coverage: isolated source/build, 247 JUnit/MockMvc tests, 369 Vitest tests, 102 packaged Chromium journey checks, 13 packaged configuration/HTTP cases, six startup-admission cases, 17 launcher tests, and 24 fictional screenshots at 320, 390, 768 and 1,440 pixels. A temporary in-app-browser tab also exercised sample Book and Settings and was then closed. The existing live tab and the other thread's processes were left alone.

**No real microphone, new Sarvam generation, live language fluency, audible Flash voice quality, physical phone or hosted deployment was verified in this pass.** The model prompt should produce more specific comedy, but improved humour is not established by offline tests. All paid-client substitutes were loopback stubs or explicitly labelled browser simulations. This pass used zero Sarvam credits.

## 2. What already works

- Originals, staged drafts, takes, chapters, translations and audio remain browser-owned. Existing repository identity/revision guards and explicit memory review stay in force.
- Existing world setup, translation title-and-scene replacement, exact approved-name handling (including `Blue Door`), prior-version reference and matching-audio requirements are preserved.
- The approved warm paper, serif reading typography, restrained controls and bundled illustrations are reused. No dependency or schema migration was needed.
- Existing session controls remain explicit: no provider fallback, Pro narration, automatic repair, automatic retry or budget refund/reset.

## 3. Feature and navigation map

| Surface | Verdict | Result |
| --- | --- | --- |
| Today / writing | Refine | Existing first-use world setup remains; the repeated selected-world dropdown is removed. Recording options are local to the editor. |
| Stopped recording / transcript review | Extend | Native playback before upload, speech-language hint, transcript format and optional transcription after Stop; insertion remains a separate reviewed action. |
| Diary / saved entry | Connect | Contextual book action follows the selected entry; outdated previews lead to updating instead of an unexplained disabled Add button. |
| Story sharing review / reader | Refine | Service-specific story languages, stronger grounded style instructions and translated-title handling. Existing sharing and memory confirmations remain. |
| My Book / chapter reader | Extend | One-chapter explanation, selected cover artwork and chapter imagery drawn from included assets. |
| Settings | Consolidate | World settings remain here; recording defaults and three artwork choices have an explicit Save preferences action. Settings sits at the far right of the header. |
| Guide | Update | Explains supported languages, local artwork, recording consent and the one-chapter book path. |
| Delete/reset, sample workspace, authentication | Keep | Existing behaviour retained; regression checks exercise relevant paths. No new destructive workflow was introduced. |

## 4. Ranked issues and resolution

| ID | Priority | Evidence / consequence | Resolution |
| --- | --- | --- | --- |
| JF-1 | High | Diary had retelling links but no clear book action; the user inferred a hidden chapter threshold. | Entry-specific creation, review, accepted-chapter and stale-preview actions; two-entry browser test preserves both originals and accepts chapter 2 after an explicit update. |
| JF-2 | High | One English/Hindi type flowed across services with different coverage. | Separate speech and generation/translation/narration language types, capabilities, selectors and exact server validation. Unsupported selections fail before reservation. |
| JF-3 | High | A stopped clip lacked a clear inspect-before-transcribe path. | Local native audio player; opt-in auto-transcription applies only to newly started clips, sends once, and leaves the editor unchanged until Insert. |
| JF-4 | Medium | World choice distracted from recording, while global Settings lacked a consistent position. | Remove repeated selected-world control from Today; keep world in Settings; far-right Settings at all checked widths. |
| JF-5 | Medium | Book artwork was not carried through cover and chapters. | Three approved local choices, persisted per workspace and reused on cover, contents and reader. |
| JF-6 | Medium, live quality pending | The user found comedy generic. | Prompt asks for a specific reviewed plan/outcome contradiction, varied rhythm and understated ending; avoids stock morals, cue words and invented personal details. Live model quality remains to be assessed. |

## 5. Redesigned journey and service coverage

Write or record → play the stopped clip locally → choose Transcribe (or explicitly opt in before starting a new recording) → review and insert the transcript → save the original → Done → Diary → Make a book chapter → review sharing and create fantasy → Add to my book → confirm memory → read chapter 1. Existing fantasy previews can enter memory review directly from Diary. A preview based on older book memory must be reviewed and regenerated before acceptance.

| Feature / selected model | Enabled live language set |
| --- | --- |
| Recording / Saaras v4 | English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu; additionally Assamese, Bodo, Dogri, Konkani, Kashmiri, Maithili, Manipuri, Nepali, Sanskrit, Santali, Sindhi and Urdu — **23**; plus automatic detection. |
| Stories / Sarvam 105B | English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu — **11**. |
| Title and scene translation / Mayura v1 | The same **11**, with explicit source/target codes and exact approved names. The selected translator was not silently replaced with another model. |
| Listen / Bulbul v4 Flash | The same **11**; **22** reviewed catalogue pairs, two per language. The grant must explicitly include them. Earlier four-voice grants do not gain extra voices automatically. |

Coverage was checked against official [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras), [105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b), [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura), [translation API](https://docs.sarvam.ai/api-reference/text/translate-text), [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) and [voice catalogue](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) documentation on 28 December 2026. [Selected catalogue facts](Journal-Flow/voice-catalogue-verification.json) establish identifiers and language tags, not successful account-level audition. No catalogue audio was fetched.

Mock/local continue to advertise only their actual English/Hindi fixture capability. Browser multilingual checks explicitly intercept the paid boundary; they do not establish real provider fluency.

Recording defaults are automatic language detection, mixed-language transcription and **manual** sending after Stop. Settings can persist original-language format, a language hint and automatic sending for future clips. Enabling it after a clip exists never sends that clip. Stored audio is played locally; discarded object URLs are revoked. The existing two-minute recording, 2,000-character entry/excerpt and 500-character world limits remain.

Book artwork comes from the existing `blue-door`, `city-of-kites` and `quiet-book` assets. It sets an atmosphere rather than claiming to depict a private memory. No image generation service or credit charge was added.

## 6. Shared UI and integrity rules

- Header navigation, compact Settings access, labelled selects, 44-pixel touch targets, restrained button weight and existing reading widths remain consistent across checked layouts. Mobile retains its existing bottom navigation.
- Native script language attributes follow displayed story/translation language. Translation changes include the title and scene, retain the previous version for reference and select only a matching narration voice.
- Settings writes are atomic Dexie repository operations scoped to the active workspace. They preserve chapters, entries and narration defaults and reject removed workspace IDs. Late callbacks cannot update an unmounted Settings/editor.
- Diary action data is keyed by workspace and entry together, preventing another entry's accepted-chapter action from flashing during navigation. Pending/error states avoid guessing that the book is empty.
- Native title and explicit Hindi negative-past guards remain rejection rules, not general semantic guarantees. All languages still need human review of fidelity.

## 7. Execution, verification and readiness

Implementation and checks ran in `/private/tmp/days-retold-journal-flow-01a2b834/source` with separate dependency/build caches. Only the 45 changed application/test files and 14 new application/tool files were selected for transfer. A new report/evidence directory and private future runtime bundle were added; prior reports, source-of-truth documents, 48 retained private files, frozen artifacts and the shared build were preserved. [Preservation receipt](Journal-Flow/isolation-receipt.json) records the final transfer and preflight result.

| Check | Result | Evidence |
| --- | --- | --- |
| JUnit / MockMvc | 247 passed, 40 suites, no failures/errors/skips | [Summary](Journal-Flow/unit-summary.json) |
| Frontend type check / Vitest | Type checks pass; 369 tests in 43 files pass | [Combined build](Journal-Flow/combined-build.log), [final type check](Journal-Flow/web-check.log) |
| Production frontend + combined JAR | Pass, isolated output | [Combined build](Journal-Flow/combined-build.log) |
| Packaged routes, errors, modes, environment isolation | 13 cases pass | [Packaged checks](Journal-Flow/packaged-verification.json) |
| Startup admission / missing live configuration | Six cases pass, zero paid requests | [Admission checks](Journal-Flow/admission-verification.json) |
| Browser journeys | 102 passed, zero skipped/flaky/unexpected | [Browser report](Journal-Flow/browser-tests.json) |
| Responsive inspection | 24 fictional screenshots; no horizontal overflow at four widths | [Gallery](Journal-Flow/gallery.html) |
| Remaining-budget launcher | 17 tests pass; actual preflight safely waits for the earlier live process to close its ledger | [Launcher tests](Journal-Flow/launcher-tests.log), [preflight](Journal-Flow/live-preflight.txt) |

The stale-preview browser check uses two ordinary packaged mock openings followed by an explicit fictional continuation: the generic mock repeats its opening recap and is correctly rejected as a continuation. This test verifies navigation/storage/confirmation, not model quality. The multilingual browser case simulates Urdu transcription, Tamil story, English/Hindi title-and-scene translation preserving `Blue Door`, and Tamil Flash delivery with a silent test MP3. Server integration tests independently exercise loopback multipart, translation and audio contracts. The main book/recording journey uses the real packaged mock routes, including confirming one chapter, persisting artwork/defaults, local playback with no upload and reload.

Commands (from the isolated source, with sanitised environment and separate HOME/cache directories):

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
./gradlew --offline --no-daemon webCheck --console=plain
node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 18668 --report /private/tmp/days-retold-journal-flow-01a2b834/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java --port 18669 --report /private/tmp/days-retold-journal-flow-01a2b834/admission-verification.json
python3 tools/run-journal-flow.test.py
python3 tools/run-journal-flow.py --check
```

Browser commands set `PLAYWRIGHT_BASE_URL=http://127.0.0.1:18667` and use the task's existing Chromium installation. Packaged/admission harnesses use isolated ports and temporary fixture state; see their JSON evidence for exact cases. Java 21.0.13.0.3; Spring Boot 4.2.1; Gradle 9.8.2; Node 26.12.1; React 19.3.1; TypeScript 7.1.2; Vite 8.4.6; Vitest 5.1.2; Dexie 4.4.7; Router 7.18.8; Playwright 1.66.1 / Chromium 161.0.8219.4. Dependencies and lockfiles are unchanged.

Verified updated JAR SHA-256: `6228656092ef64b2f045a967850112156aef6fa5274e1a3a792a2538768369e8`.

The owner's earlier live use retained 18.736661 cumulative reserved credits at sequence 63 / 29 operations. The original five-credit session ceiling remains 19.683747 cumulative reserved credits: **0.947086 credits remain**, not a new five-credit allowance. The new one-use launcher resumes only that remainder, retaining every prior hold, scope and stop state. Preflight opens a disposable ledger copy and never resets or writes the original ledger. No fresh grant, key read or paid request is created by `--check`.

The actual post-transfer preflight is **pending owner shutdown**, not passed: the earlier Java process still listens on 18657. A disposable copy has sequence 62 with one pending finalisation; the untouched saved anchor is sequence 63. Reserved totals and all 29 operations are already present, but the open database's file snapshot is not consistent with its anchor. The launcher reports `JOURNAL_UPDATE_LEDGER_WAITING_FOR_STOP`, refuses to launch and reads no key. Normal closure of the owning server must finish its database checkpoint before the new process can validate it. If the ledger still fails validation after that closure, the launcher continues to fail closed; no repair, reset, refund or copying over of the original is attempted.

The update uses the **same** `http://days-retold-01a2b834.localhost:18657` origin so existing browser-owned writing and audio remain accessible. The owner must stop the earlier Days Retold live Terminal with Ctrl+C, then run `python3 tools/run-journal-flow.py` and enter the API key at its hidden Terminal prompt. The key was never saved; a new JAR process requires private re-entry. The operator password is reused privately. The launcher never replaces an occupied process and refuses changed baseline/retained files, reused scopes or an active parent grant. A long recording or large story/translation/Listen request may exceed the small remainder and will be rejected before transmission.

Ready for the updated live app to be started by its owner. Live comedy quality, multilingual fluency and audible narration still need observation within the retained remainder; earlier deferred quality or deployment readiness holds are not cleared by this implementation.
