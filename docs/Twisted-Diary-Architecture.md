# Twisted Diary · Technical architecture

**Sarvam continuity extension · owner authorised 31 December 2026 IST.** Add optional `context.lastSceneEnding` (160 Unicode code points), derived from the last accepted take inside the existing Dexie snapshot transaction. Display it in request review and allow omission. Removing an identity or fact clears this excerpt along with other indirect memory. It is derived, not a second stored summary, and requires no database migration. Forward and reserve the complete field in local and paid adapters. Sarvam uses concise provider-specific continuation priorities and an opening direction selected from the reviewed three-opening window; identity remains a writer-reviewed proposal, with first-chapter title and alias requested and nulls requested later. Absent active questions constrain the resolution flag to false. Prose uses a short-sentence target while retaining the shared 800/240-character ceilings and the existing 768-token cap, avoiding decoder clipping from tighter character limits. Retain one active question, three approved closed questions, three facts and the 240-character rolling state. No server diary storage or hidden full-history retrieval.

**Paid continuation comparison · owner authorised 31 December 2026 IST.** Preserve `recentChapters` and `resolvedThreads` through `PaidProcessing.validatedStory`, including strict bounds, provider serialization, request-aware validation and the complete-prompt reservation. The local comparison launcher defaults to a keyless offline forecast and opens only disposable ledger/anchor copies for preflight. Explicit `--run` uses a fresh STORY-only CLI grant, retained integration ledger, private existing credential, CSRF-protected operator session and loopback app. Maximum fourteen calls across the native probe and fresh controlled book / five newly reserved credits total / one hour per grant; close the grant and child on exit. No narration, transcription, translation, automatic retries, fallback, new allowance or historical reservation release. A private, explicitly approved STORY grant may set `storyComparison:true` to match Muse sampling (temperature 0.2, reasoning disabled using JSON null). It defaults off and is rejected on writer-transcription grants. The conservative story bound covers both encoded presets; environment flags alone still cannot enable paid traffic.

**Muse continuity contract · owner authorised 31 December 2026 IST.** `context.recentChapters` optionally carries at most three accepted `{title, opening}` excerpts (80/160 Unicode code points), derived from accepted takes inside the guarded Dexie snapshot. `context.resolvedThreads` optionally carries the last three approved closed questions (160 each). `proposal.resolvesPreviousThread` is an optional boolean for legacy compatibility and required in generation schemas when `recentChapters` is supplied; the acceptance review defaults it only when the outgoing and accepted active questions match. Closing archives the prior question in the chapter memory snapshot; legacy records need no schema migration. Rolling `recap` remains bounded at 240. Omission of any identity/detail clears state, active question, openings and resolved questions to prevent indirect leakage. Rollback/reset reuse existing transaction and workspace guards. No full-history retrieval, server diary storage, background summaries, automatic retries or paid requests. Supersedes earlier statements forbidding every historical excerpt or changing no memory fields.

**Local comparison extension · owner authorised 31 December 2026 IST.** `twisted-diary.ollama.model` selects one exact installed model from `contracts/local-story-models.json`; the default remains `qwen3:8b`. The owner-selected alternatives are `muse-glimmer-1.5:30b`, `orcarouter/Qwen3.8-27B-Uncensored:mlx-4bit`, `nemotron-3.5-lightning:30b-mlx` and `huihui_ai/gpt-oss-abliterated:20b`. Reject unapproved model names at startup. Keep loopback-only routing, no redirects/retries/fallback and provider response model matching. Capabilities and `X-Model` identify the configured model; the browser checks the model it reviewed and retains it on the take/cache identity. The request body cannot select a model or URL. No paid-profile behavior or memory contract changes.

**Beta navigation and continuity follow-up · owner authorised 30 December 2026.** Accepted fantasy readers derive their exact original-entry link from `take.entryId` through the current workspace path; retain the independent contents return and never embed original words in the chapter view or URL. Build the initial, visible context from the accepted head snapshot using `approvedFantasyContext`, stripping local IDs and omitting historical prose. Preserve the existing three-fact/one-recap/one-thread contract. Five/ten-entry fixture journeys and a 100-chapter growth check verify the boundary; literary quality requires separate model output and human review. No server diary storage, background summary call, paid traffic or retrieval service is introduced.

**Feedback extension · owner authorised 30 December 2026.** `/feedback` is a known public shell route that bypasses personal workspace creation, including during authentication failure. React holds only the three explicitly entered feedback fields in component memory and builds a fixed-recipient, encoded `mailto:` draft. Copying provides a fallback, with selectable prepared text if clipboard access fails. No feedback API, database, mail provider, account metadata attachment or AI request is introduced. Email is delivered only when the person sends it in their email app.

**Hackathon v1.1 · 24 December 2026 · Design ready for implementation**

A writer saves a real memory, chooses what to share, then hears it as epic fantasy or dry comedy. Only the writer can turn a fantasy preview into part of a continuing book.

**The browser owns the diary and the book. Spring Boot handles AI requests and spending.** This division lets a writer save an entry even when an AI service is down. It also makes accepting a chapter a local action that costs zero credits.

This is a design for one developer, four build days and one test day. The existing project plan defines the journey and tests T01–T30 and B01–B06. This document settles the implementation choices for that scope. References to models describe planned integrations. Live access, voice quality and phone compatibility remain to be tested.

## 1 · System boundary

```mermaid
flowchart TD
    W["Writer on phone or desktop"] --> UI["React app"]
    UI --> D["IndexedDB diary and book"]
    UI --> S["Prepared sample"]
    UI -->|"Reviewed requests only"| B["Spring Boot"]
    B -->|"Local story"| O["Ollama on the Mac"]
    B -->|"Test responses"| F["Fixed examples"]
    B -->|"Live session"| G["Check access and reserve cost"]
    G --> L["H2 spending records"]
    G -->|"After commit"| A["Sarvam APIs"]
```

| Decision | Choice for this build | Reason |
|---|---|---|
| Delivery | One repository, one Spring Boot process serving a built React app and a same-origin API over HTTPS | One deployment and one access boundary |
| Interface | React, TypeScript, Vite, CSS and a small router. Component state plus one application service per operation | Three destinations share one editor and one reader |
| Browser storage | IndexedDB through Dexie, with versioned migrations and transactions | Keep originals, chapter snapshots and audio blobs together |
| Server | Java 21, Spring Boot 4.2, Gradle wrapper 9.x, Spring MVC, RestClient, Validation, Security, JDBC | Direct HTTP clients keep model settings visible and testable |
| Server storage | One embedded file-backed H2 database on a persistent volume for spending only | Survives a restart without adding a separate database service |
| Testing | Vitest and fake IndexedDB for domain tests, Playwright in real browsers, JUnit and MockMvc with a local HTTP stub | Repeat failure and privacy tests without a paid provider |

Use a stable origin, including the same development port on every restart. Separate browser profiles, devices and origins have independent diaries. Clearing site data or browser eviction can remove them. A shared browser profile exposes its saved diary. There is no account, sync, encrypted vault or recovery service in this release.

**Deployment contract.** Run one packaged JAR behind an HTTPS reverse proxy with a stable host name. The selected host must support Java 21 and a persistent writable volume. Map the production web build into the JAR’s static resources. Return the application shell for known UI routes only. Keep all API and authentication errors separate. A redeploy keeps the same origin and volume. Back up the ledger before a release, and never restore an older spending total during a software rollback.

**Scope boundary.** One world per personal diary. Third-person stories in English or Hindi. Hinglish input. No embeddings, vector index, message queue, separate memory service, per-chapter image generation or streaming pipeline. Bundle the reader illustration. Show text before audio. An already loaded page can save and read locally without AI. Opening the app from a cold browser without a network connection is outside this build.

## 2 · Code ownership and runtime modes

| Area | Owns | Must never do |
|---|---|---|
| `web/src/diary` | Setup, drafts, originals, excerpt review, correction impact | Write provider output over an original |
| `web/src/book` | Context selection, preview acceptance, rollback, recap | Trust the model to accept a chapter |
| `web/src/player` | Recording, consent, playback, translations, audio cache | Start paid work on mount or on narrator selection |
| `web/src/storage` | Transactions, revisions, migrations, sample reset | Keep a database transaction open during network work |
| `web/src/api` | Typed client, operation IDs, error mapping, cancellation | Choose a provider, URL, spending bucket or model |
| `server` | Packages for API, story, speech, translation, providers, access and budget | Store diary content, expose provider credentials or proxy arbitrary URLs |
| `contracts` and `fixtures` | Story schema, synthetic requests, expected invariants and labelled samples | Include private entries, real keys or raw test recordings |

Define four provider interfaces in the server — `StoryGenerator`, `Transcriber`, `Translator` and `Narrator`. Wire one implementation per interface at startup. The React app always uses the application contract in section 5.

| Profile | Story | Other three services | Access |
|---|---|---|---|
| `mock` · default | Deterministic examples | Fixed responses and simulated failures | Automated tests and hosted rehearsal |
| `local` | Local `qwen3:8b` via Ollama | Fixed responses | Loopback on the Mac mini, Days 1–3 |
| `sarvam` | `sarvam-105b` | Saaras, Mayura and a verified Bulbul configuration | Authorised final testing and demonstration only |

- **Public sample.** In every profile, Try a sample loads two fictional chapters and matching saved narration from the bundle. It makes zero provider calls. Reset replaces only this copy. Arbitrary entries never receive unrelated sample output presented as their story.
- **Personal workspace.** Local writing, saved reading and playback remain available without an operator session. In a live deployment, fresh provider calls require an authorised session. Public visitors see the sample option and a clear availability message. A live demo can start from an independent copy of the fictional chapters. In an anonymous live browser, expose a distinct read-only provider mode called restricted. Loading capabilities or logging in never submits pending content.
- **Local development.** Run the server beside Ollama, with Vite proxying the API and session paths in development. Keep Ollama bound to loopback. No Sarvam client or credential is required in mock or local. An unavailable model yields a recoverable error. A dummy key must not change routing.
- **Live deployment.** Only an explicit `sarvam` profile can instantiate paid clients. Reject conflicting profiles. A missing key, spend configuration or volume disables paid work while the sample stays usable. Initialise H2 only inside the live spending component. If opening it fails, mark that component unavailable without failing the static application. A live deployment works with the Mac powered off. No automatic fallback between providers.

## 3 · The diary data model

Use opaque IDs. Use the device’s local calendar date for the diary and UTC instants for ordering and change tracking. Multiple entries on one date are allowed. Only chapter acceptance determines book order.

The active workspace maps each combination of server profile and purpose to a stable `diaryId`, such as local personal, hosted sample or authorised demo. Allocate a new ID only on first use or reset. A session change affects access and never reassigns draft ownership. Switching modes cannot silently send a local draft or preview to Sarvam. After sign-out the same browser retains saved entries and replay, with paid requests disabled. Provide a clear-local-data action for shared devices.

| IndexedDB store | Key and constraints | Essential data |
|---|---|---|
| `diaries` | `diaryId`, unique active workspace key | World setting, setup completion, latest chapter number, monotonic book revision |
| `entries` | `[diaryId, entryId]`, date index | Local date, timestamps, original text, revision and recoverable draft text. Editing a saved entry stages a draft until confirmation |
| `takes` | `[diaryId, takeId]`, unique `[diaryId, entryId, style]` | Source revision, reviewed excerpt, base book revision for fantasy, language, title, scene, optional validated cues, proposal, saved translation, provider and model. A take is one story version |
| `chapters` | `[diaryId, number]`, unique `[diaryId, entryId]` | Accepted take ID, accepted time and the complete approved memory after this chapter |
| `audio` | Diary, take, exact rendered text version, language, speaker, model, provider, format, delivery, cue revision, part index and final script | Playable part blob, size, last playback time. Never store raw microphone recordings |

An accepted chapter references an immutable story. Translations and audio can be added without changing the accepted prose. A confirmed regeneration can replace an unaccepted take only after a valid replacement arrives. At commit, recheck that the expected old take ID still matches and remains unaccepted. Check that the slot is still empty for first generation. Give the replacement a fresh ID and remove the old translation and audio in that transaction. Keep the previous successful take during a failed retry. Evict old replay audio first under storage pressure. If saving still fails, retain the on-screen input and report that it is unsaved.

### How memory works

The latest accepted snapshot contains a book title, a protagonist alias, up to three recurring details, one short recap and at most one unresolved thread. A recurring detail has a local stable ID, kind, display name and one fact. The world setting lives separately. The empty book has no alias, history, sample character or invented past.

1. **Review.** Copy the saved entry into an editable excerpt. For fantasy, show the setting, alias, selected facts, recap and thread exactly as they would leave the browser. For comedy, send the excerpt, style and language only. Remove omitted details from the outgoing facts. If anything is omitted, clear the recap and thread from the request by default and let the writer review any replacement. Block sending while a withheld name still appears in any field. Let the writer edit the outgoing copy or explicitly reselect the name. A human review is still needed for indirect references.
2. **Propose.** The model can suggest a first title and alias, one new or updated fact, a recap and a thread. It cannot supply database keys or promote text into memory. Check names against the reviewed context. For a corrected name, show the edit in an optional reviewed `context.nameHint` (up to 80 characters) and regenerate only on explicit request. Never attach the discarded scene as hidden context.
3. **Approve.** Show the resulting memory before acceptance. Keep existing approved details unless the writer replaces them. Omission for one request leaves the stored fact intact. At three facts, let the writer choose a replacement or skip the new fact. A chapter with no new fact is valid.
4. **Commit.** Within one IndexedDB write transaction, find an existing chapter for the source first. Return it on a repeated acceptance of the same take. Otherwise verify diary, source revision, take ID, style and base book revision. Append the chapter with the approved snapshot, advance the head and increment the book revision. A conflicting tab must refresh its preview. A failure aborts all writes. Acceptance calls no provider.
5. **Correct.** Preview how many chapters an edit or deletion would remove. On confirmation, recheck the revision and affected count. In one transaction remove the affected chapter through the end, their fantasy takes, translations and audio, plus all derived material for the changed source. Remove unaccepted fantasy takes based on discarded history. Restore the previous head and advance the revision even if the book is empty. Keep the setting, unrelated originals and their comedy. Cancel changes nothing.

**Stale results.** Each pending request remembers the diary ID, source revision, current action ID and relevant take or book revision. Recheck them inside the write transaction after the response. Abort superseded requests and discard stale results, including late audio. A reset deletes that workspace’s records and changes its ID. Never recreate a diary from an arriving response. After a normal append, older previews can be read but require refresh before acceptance.

**Blue Door test.** Accept a chapter naming the Blue Door at revision 1. Reject the next preview’s red tower. On the third entry send the approved door only. A second tab accepting that third entry cannot create another chapter. If the writer edits the first accepted entry, preview the removal of two chapters. Confirming leaves the three original entry records, with the first revised, an empty book and the chosen world.

## 4 · What leaves the browser

| Writer action | Sent for processing | Kept out of the request |
|---|---|---|
| Choose or skip a world, type, save, accept, delete, replay cached audio | Nothing | All diary content |
| Record, stop, cancel | Nothing until explicit transcription consent | Raw audio stays in memory only |
| Transcribe | One consented clip and mode | Existing diary, book, other recordings |
| Twist this | Reviewed excerpt, style, language and approved fantasy context where applicable | Full history, rejected drafts, local keys and excluded details |
| Read in another language | One generated scene and its language pair | Original entry, world, other chapters |
| Listen | Clean current passage in ordered parts, selected voice, language and bounded direction metadata | Original entry, memory, title and unrelated text |

A full original can be sent if the writer keeps the entire text in the reviewed excerpt. The live disclosure must say so. The app server processes payloads transiently. Local deletion cannot guarantee deletion from an external provider. Exclude payloads, raw audio, credentials and generated text from logs, traces, browser analytics and error reports. Review hosting logs too. Render plain text, keep the prompt separate from user content and disable tool use.

## 5 · Browser and server contract

Prefix the application endpoints below with `/api/v1`. Original entries and chapter operations have **no server CRUD endpoints**. Use JSON except where specified. Commands are explicit POSTs. Bind every request to the runtime the writer reviewed using an `X-Expected-Mode` header on each POST. Compare it with the effective server mode before provider dispatch. After the normal access and CSRF checks pass, return 409 on mismatch. Require a fresh review and never resubmit automatically. This is a safety check, independent of authorisation. Send a fresh random `Idempotency-Key` per user action (one per missing narration part), reuse it for duplicate dispatches, and merge concurrent identical clicks in the client. Never put story content in URLs. Responses use `Cache-Control: no-store`. Save the permitted results intentionally in IndexedDB.

| Endpoint | Request | Success |
|---|---|---|
| `GET /capabilities` | Current session | Effective mode, allowed operations, supported languages, voice IDs with labels and a session CSRF token and the server profile for workspace selection. Exclude provider secrets and balances |
| `POST /transcriptions` | A bounded WAV body, `audio/wav`, with mode `transcribe` or `codemix` as a query enum | `transcript` and nullable `detectedLanguage`. Always review before saving |
| `POST /stories` | `excerpt`, `style`, `language`, optional `context` for fantasy | `title`, `scene`, nullable `proposal` and server-supplied provider metadata |
| `POST /translations` | `text`, `sourceLanguage`, `targetLanguage` | `text` in the target language. Keep the original title and source scene available |
| `POST /narrations` | One part per POST, contract in §6.1 | One validated binary clip, actual MIME type and operation headers |

Return the effective provider, model and operation ID as `X-Provider`, `X-Model` and `X-Operation-Id` on AI responses, including audio. Include the configured voice model in capabilities so the browser can check the replay cache before sending. Distinguish a live generation, local generation, fixture and cached replay in test records. The browser cannot override model, upstream URL, provider or cost.

### Example fantasy exchange

A fictional request after one accepted chapter. This is the entire content body sent to the story endpoint.

```json
{
  "excerpt": "Someone listened to the story I wrote for the first time.",
  "style": "fantasy",
  "language": "en-IN",
  "context": {
    "setting": "A city where hidden doors appear at dusk.",
    "alias": "The Architect",
    "facts": [
      {"kind": "place", "name": "Blue Door", "fact": "The Architect chose it at dusk."}
    ],
    "recap": "A door was chosen but never opened.",
    "thread": "Who is listening on the other side?"
  }
}
```

The expected response body contains a proposal for review. For this later chapter, null title and alias fields inside the proposal preserve the approved identity.

```json
{
  "title": "A Knock in Reply",
  "scene": "The Architect slipped a story under the Blue Door. Halfway down the stairs, a knock came from the other side. Then another.",
  "cues": [{"sentence": 2, "emotion": "whisper", "soundAfter": null}],
  "proposal": {
    "bookTitle": null,
    "alias": null,
    "detail": {"kind": "object", "name": "Letter", "fact": "A story was sent under the door."},
    "recap": "The Architect sent a story and heard two knocks.",
    "thread": "Who answered?"
  }
}
```

**Validation decisions.** Use `fantasy` or `comedy` and `en-IN` or `hi-IN`. A comedy request cannot include context and its proposal must be null. Fantasy requires at least a setting. An alias may be omitted when withheld. The browser decides whether a first-chapter proposal can set the title and alias. If either is missing from the first preview, ask the writer to supply it before confirming. Never require another model call for this. Omitting a known alias never renames it. Use a short string for every allowed field, reject unknown fields and constrain fact kinds to person, place or object. Apply one shared JSON Schema at the model boundary and validate again in Java.

**Explicit named detail (P7).** Fantasy review may optionally send `context.requiredDetail: {"kind":"place","name":"Blue Door"}` after the writer selects a kind and exact name. It contains no client-authored fact and is a requirement for this response, not approved history. The name must occur exactly in the reviewed excerpt or match an included approved fact of the same kind. Reject conflicting included kinds and a different `nameHint`; apply omitted-name checks to this field too. Comedy omits it. Without it, null details and manual identity recovery remain valid. Both adapters specialize the shared response schema for style and, when present, require a non-null detail with that exact name and kind. Server, client and local take-write boundaries check the matching detail, name occurrence in the scene and a fact containing letters or numbers before replacing a preview. Return safe non-retryable `STORY_REQUIREMENT_UNMET` on omission; preserve the old take and derivatives, never invent a fact or make a repair call. Semantic grounding and chapter acceptance remain human review. Include the actual specialized schema and extra field in the complete reservation bound. No first/later chapter state is inferred from absent identity.

**Fantasy depiction.** Both story adapters explicitly distinguish in-scene fictional staging from approved history. Reviewed everyday events may be transposed into fantasy without inventing real-life events or hidden past. An explicit required Place asks for a physical location and a spatial action/relation; Person asks for a character, Object a tangible item. The proposed fact must describe that depicted scene. These are shared generation instructions and visible review guidance, not a semantic classifier: the existing exact-name/kind/shape validator remains unchanged. The labelled mock supplies concrete kind-specific fictional scenes and preserves an included approved alias; its behavior does not prove live model quality.

| Proposed application limit | Value |
|---|---|
| Local original | No story-length limit applied to local saving |
| Reviewed excerpt and setting | 2,000 and 240 Unicode code points respectively |
| Fact names, aliases and titles | 80 each |
| Fact text, recap and thread | 160, 240 and 160 respectively |
| Scene | Aim for 300–450 characters. Accept 1–800. Never silently clip returned prose |
| Translation and speech | Translation input up to 1,000 characters. Split speech separately. Pro allows 500 characters per completed script including tags. Longer prose stays readable |
| Live story output | Cap at 768 billed tokens including reasoning. Reject truncated responses |
| Initial client expectations | Local story 60 s, live story 30 s, transcription and translation 20 s each. Pro read timeout 90 s per part, proxy 105 s, browser 115 s. Verify host limits before release |

**Failures.** Return a safe `code`, brief `message`, `retryable` flag and `operationId`. Use 400/413/422 for invalid input, 401/403 for session or access, 409 for duplicate operations, 429 for throttling, 502 for unusable provider results, 503 for unavailable services or stopped spending and 504 for a timeout. Treat an upstream 402 as a stop on paid calls. Preserve the last good result. A manual retry after an uncertain timeout is a new potentially billable action and must say so.

## 6 · Provider details and voice path

The live server uses its own credentials and fixed upstream URLs. The references below document public services. Check the event guide separately before enabling beta voices.

| Operation | Binding and conversion |
|---|---|
| Local story | Ollama at `http://127.0.0.1:11434/v1/chat/completions` with `qwen3:8b`. Use a local model tag and no cloud fallback |
| Live story | `https://api.sarvam.ai/v2/chat/completions` with `sarvam-105b`. Use the same messages and `response_format` JSON schema as local. Parse final message content only. Verify completion status, shape and limits |
| Transcription | Sarvam `/speech-to-text`, multipart `file`, `model=saaras:v4`, selected `mode`. Use `codemix` for Hinglish. Map `transcript` and nullable `language_code` |
| Translation | Sarvam `/translate`, `model=mayura:v1`, `input`, `source_language_code`, `target_language_code`. Read `translated_text` |
| Narration | Pro via REST as below. Separately configured Flash uses plain text, explicit speaker, language and verified MP3 codec. Decode and validate the response before returning it. Never switch providers automatically |

**Capture.** Use HTTPS on the phone. Probe MediaRecorder support, record one complete supported clip and stop the microphone tracks on cancel, stop or unmount. Cap recording at 30 seconds. Decode locally and render mono 16 kHz PCM16 WAV for a predictable upload. A canonical 44-byte header plus 30 seconds of samples fits in 960,044 bytes. Check header, sample count, duration, actual byte length and content type on the server before reserving or forwarding. Reject malformed or unsupported audio. Do not pass a browser recording off as WAV by changing its extension. If decoding fails, offer another recording or typing. Release buffers and object URLs after use. Never persist the original clip.

### 6.1 · Narration director and clip contract

Use the existing Spring Boot service and a small TypeScript planner in the reader. No extra LLM call. REST returns a complete clip. HTTP streaming requires a separate grant and WebSocket is unavailable for Pro. Use REST without installing a preview SDK.

**Story output.** Extend the shared story schema with optional `cues`, up to eight records. A record has a zero-based integer `sentence`, nullable `emotion` and nullable `soundAfter`. Require unique, ascending indices in range. The example above directs “Then another.” Ask for short natural sentences with punctuation carrying the rhythm. No raw tags in title, prose or memory. Parse the bounded cue field separately before validating the core response. Discard malformed direction as a unit and preserve valid prose. Reject markup in generated prose, never interpret the writer’s own tags. Keep cues out of context, recap, chapter text and Mayura input. Old takes without cues work unchanged.

**Sentence rule.** Both layers use the same fixtures. Split after a run of . ! ? । ॥ followed by whitespace or end, keeping trailing closing quotes with the sentence. Keep internal ellipses with a continuing phrase, as in “The Blue Door... it knocked back.” Retain whitespace with its preceding span. Never split on decimals. Treat sentences with ambiguous boundaries as plain if alignment fails. Use plain playback for translations until separately directed. Never reuse source indices across languages.

**Direction.** For Pro accept only `happy`, `sad`, `angry`, `fear`, `confused`, `lust`, `whisper` and `shout` as provider emotion names, and `LAUGH`, `CRY`, `SIGH`, `COUGH` as sounds. The MVP generator uses only happy, sad, fear, confused, whisper, shout, LAUGH and SIGH. One emotion before the sentence and at most one sound at its end. Tags stay in English. Use native script for Indic words in generated passages. Preserve originals exactly. No SSML or free-form markup.

**Capabilities.** Return the configured model, verified language/voice pairs, default by style, codec, rule revision, part limit and whether direction is enabled. Separate paid availability from cached replay. Keep the chosen narrator per diary, style and language until the writer changes it. Candidate English fantasy voices are `rustom_en_suspense` and `varun_en_suspense`. Audition `girish_en_documentary` for deadpan comedy and `mukul_hi_suspense` for Hindi. Expose only verified choices. Reject a forged speaker or unsupported pair before reservation.

**Example application request** for one directed part. The client uses a random playback ID shared by the parts and a distinct idempotency key per part. The server derives the provider script from the fields and checks the rules again.

```json
{
  "playbackId": "965309f1-531a-4b66-8f64-f2223001e8f2",
  "partIndex": 0,
  "partCount": 1,
  "language": "en-IN",
  "voiceId": "rustom_en_suspense",
  "delivery": "directed",
  "text": "The Blue Door... it knocked back.",
  "emotion": "whisper",
  "soundAfter": null,
  "rulesVersion": 1
}
```

The server issues `POST https://api.sarvam.ai/text-to-speech` with the server-held subscription key. Confirm the beta base URL, headers, response envelope and actual codec against the event example before live use. The expected body is

```json
{
  "model": "bulbul:v4-pro",
  "speaker": "rustom_en_suspense",
  "language_code": "en-IN",
  "text": "<whisper>The Blue Door... it knocked back."
}
```

**Planning and execution**

1. For plain playback set both cue fields to null. For directed playback isolate each cued sentence so its effect cannot fade into another. Render the opener immediately before the words and a sound as a space plus bracketed token after the words. No closing tag is needed for an isolated clip. Combine adjacent plain sentences greedily. Reject literal markup and bracketed control tokens at the speech boundary. Do not edit the saved text.
2. Count the completed text including whitespace, tags and punctuation. Enforce both 500 Unicode code points and a conservative 500 UTF-16 unit ceiling on client and server. Split an oversized sentence at clause or word boundaries, repeat the opener on each fragment and add the sound only on the last. Recount every part. Never slice a grapheme. If no safe split exists or the plan exceeds eight parts, block before dispatch and offer plain playback or reading. Validate the full local plan before Listen. Server validates each part, rule revision and index range independently.
3. Check the exact local cache first. On explicit Listen request only missing parts in order, one at a time. Serialize work for the same take and settings across tabs with a browser lock where available. Recheck cache inside the lock. Reserve the maximum cost of each final script independently under §7, including minimum charges and rounding. Stop the queue on failure or cancellation. No automatic retakes, retries or Flash substitution.
4. Map the verified Pro envelope into one bounded, decodable audio blob. Check status, nonempty data, size and codec signature. Return its true MIME type. Treat a nonfatal warning with valid audio as playable. Map warnings to safe categories such as adjusted direction or incomplete quality checks. Expose only the category in `X-TTS-Warning`. Keep provider request ID, duration, model and category in restricted support diagnostics. Never log raw warnings, scripts, bodies or audio.
5. Cache each part only after confirming the diary, take and revision still exist. Reconstruct the ordered playlist from the deterministic plan on reload. Start playback when all parts are ready. Use sequential browser playback, never concatenate encoded bytes. Pause and resume at the current part. Replay starts at part zero. If autoplay is blocked show Play. Cancel on selection change, deletion, navigation or reset. Ignore late responses and revoke object URLs. Purge clips transactionally with their take. Eviction can make a later Listen billable, so disclose missing audio first.
6. On a failed part keep earlier clips. Retry starts at the first missing part with a fresh key after explicit confirmation of possible charges. Reconcile ambiguous timeouts before repeating. Cached replay remains local even with paid services disabled. Only a verified live Pro response counts toward B06.

**Contract fixtures.** A plain 500-letter ASCII string fits. A 501-letter unbroken word fails locally. A whisper opener adds nine characters, leaving 491 UTF-16 units. Test a multiword 492-unit sentence with that opener, a trailing sound, Hindi punctuation, surrogate pairs, stale rules and replay across a reload. Assert removal of generated markers reconstructs the same words in order.

## 7 · Live access and spending

**Access.** Use a dedicated Spring Security form login for a single operator with credentials from deployment secrets, a short-lived server session, secure HttpOnly SameSite cookies, CSRF protection and same-origin checks. Fetch a fresh CSRF token from capabilities after login and logout. Send it as `X-CSRF-TOKEN` on JSON and WAV POSTs. Return JSON 401/403 errors to the API client, never a login redirect. Rate-limit login and provider calls. Require the session for every live POST. Keep provider keys out of the client bundle, repository, URLs and logs. The operator controls the active allowance on the server. Public sample mode has no such control. Close the session after the demo. No writer accounts are introduced.

**Budget.** The initial project envelope stays at 100 credits. Account balances stay private and outside the repository. Cap live reservations at **30 integration + 20 beta evaluation + 40 demonstration = 90 credits**. The 10-credit buffer and all other account credits remain outside the app’s planned spending limit. Confirm credit conversion, model billing, rounding and taxes before the first live request. Unknown prices disable that model. These are app estimates. Other keys can still use the shared provider balance.

1. Provision the event budget once on the mounted volume outside application startup. Open the live database in existing-file-only mode. Store one row per allowance with its ceiling and reserved amount. Keep a separate operation record with the validated client `Idempotency-Key` as its unique operation ID, allowance, service, amount, timestamp and state. Use integer subunits with conservative upward rounding. Never persist input, output, audio, identity or a content hash in this ledger.
2. After authorisation and validation, estimate the maximum debit for that call. Use the verified audio duration, billable text length or a conservative bound for the entire prompt plus the output cap. Include model overhead and any billed reasoning. If the rate or safe bound is missing, do not dispatch.
3. In one database transaction insert the operation and conditionally reserve funds only if the ceiling still holds. Commit before the provider call. On collision, insufficient budget or storage failure, do not call the provider. A duplicate ID never sends the request twice. The browser uses its saved result or reports that status is uncertain.
4. Record completion after dispatch. Retain the reservation unless verified usage permits a lower charge. A timeout, process crash or cancelled browser request after dispatch stays charged until reconciled. Disable automatic retries in the HTTP client and hosting proxy. A restart must not restore a spent allowance.
5. Confirm dashboard spend after each live session and pause on a discrepancy. If the production volume is absent, reset or unwritable, serve the free sample only. Keep H2 off the public network and disable its web console.

## 8 · Build and release checks

| When | What to prove | Evidence |
|---|---|---|
| Day 1 · Dec 25 | Stable local origin, recoverable draft and saved original. Local story succeeds. Ollama failure keeps the original. Hosted mock opens on phone | Local and hosted run notes with zero Sarvam requests |
| Day 2 · Dec 26 | One entry, two third-person styles, editable transcript, excerpt removal, playback and mocked translation. Server contract tests include timeouts, duplicates and restart | Synthetic input and redacted operation counts |
| Day 3 · Dec 27 | Chapter transactions, correction preview, memory selection, sample isolation and narration cache work across reloads and two tabs | Blue Door test, rollback and quota failure evidence |
| Day 4 · Dec 28 | Authorised live test on a clean workspace. Verify one fresh Hinglish clip, one story, a translation, a verified voice and a text-only continuation. Freeze after critical fixes | Service and speaker IDs, balance deltas, latency and a labelled 90-second backup |
| Day 5 · Dec 29 | Test on phone and desktop. Complete T01–T30 and B01–B06 with observed results. Submit with time to spare | Release checklist, submission receipt or explicit outstanding blocker |

**Go or stop.** An exposed key, leaked source text, lost original, corrupted chapter history, unauthorised spend or broken primary flow blocks an unrestricted release. Retain a labelled demonstration of verified functionality. Treat unconfirmed beta access and billing separately from a successful public voice test. Confirm the deployment host has HTTPS and a persistent volume before enabling paid work.

**Additional checks.** Race regeneration against acceptance in two tabs and confirm the accepted story survives. Leave a mock tab open during a live deployment and a subsequent operator login. Its next POST must fail without reaching a paid provider. Verify the same protection after session expiry and a volume replacement.

**If time gets tight.** Cut decorative animation, extra clip formats, optional controls and additional voices beyond the tested pair first. Keep the saved original, separate reviewed excerpt, working fantasy callback, safe budget checks and honest provider labels. An optional control can be hidden if its service fails. Retain the failed test in the report.

## Implementation references

- [Spring Boot requirements](https://docs.spring.io/spring-boot/system-requirements.html) · [Static resources](https://docs.spring.io/spring-boot/reference/web/servlet.html) · [Spring Security form login](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/form.html) · [CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
- [IndexedDB transactions](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) · [Dexie transactions](https://dexie.org/docs/Dexie/Dexie.transaction%28%29) · [H2 embedded mode](https://www.h2database.com/html/features.html)
- [Microphone access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) · [Audio decoding](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData) · [Offline rendering](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext)
- [Ollama chat](https://docs.ollama.com/api/openai-compatibility) · [Ollama structured output](https://docs.ollama.com/capabilities/structured-outputs) · [Sarvam chat V2](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2)
- [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) · [Mayura](https://docs.sarvam.ai/api-reference/text/translate-text) · [Bulbul](https://docs.sarvam.ai/api-reference/text-to-speech/convert)
- [Pricing](https://docs.sarvam.ai/api/getting-started/pricing) · [Shared credit limits](https://docs.sarvam.ai/api/platform/faq) · [Event FAQ](https://www.sarvam.ai/year-end-hackathon/faq)

[Sarvam Bulbul v4 Pro beta guide](https://sarvam-preview-01a2a6dd-b898-7320-b77f-85dbd2eaa570.docs.buildwithfern.com/api/api-guides-tutorials/text-to-speech/bulbul-v4-pro) · Preview reviewed 24 December 2026. Recheck access, speaker availability and billing at kickoff.


## Writer-account extension · owner authorised 29 December 2026

The new writer-account interface is independent of operator processing access. Add `/auth/session`, `/auth/register`, `/auth/login` and `/auth/logout`, plus Spring's Google authorization/callback endpoints. `/login` and `/register` serve the app shell; personal UI routes require a confirmed writer session. Public sample routes remain available.

Use a separate private H2 account file under `runtime/accounts/`, never the retained spending database/anchor. Store no diary content, raw password, OAuth access/refresh token or provider credential there. Account IDs are opaque UUIDs. Passwords use Spring's PBKDF2-HMAC-SHA256 encoder with unique salts and 600,000 iterations, allowing 15–128 Unicode characters without truncation. Google identities are keyed by validated issuer plus subject; do not automatically link accounts by email.

Spring Security maintains separate writer and operator security contexts in the server session. A writer identity change clears operator approval; operator sign-out preserves a separately signed-in writer. Writer sign-out closes both. All authentication mutations use CSRF and same-origin checks, and rotate session identifiers/tokens. Change SameSite from Strict to Lax for the top-level Google callback, retaining HttpOnly, Secure in the live/HTTPS configuration, CSRF and Origin enforcement. This is the standard OAuth redirect compatibility change; no token is stored in browser localStorage.

Google uses Spring Security OIDC authorization code with state, nonce and PKCE, fixed Google endpoints and an explicitly configured public callback origin. Missing/partial Google configuration leaves the option unavailable. Tests substitute a loopback provider and fictional credentials; startup and ordinary fixtures must not contact Google or Sarvam. The owner creates/configures a Web client privately after implementation.

For the owner-authorised public installation, production OAuth uses a separate Google project/client and only `https://days-retold.vercel.app/login/oauth2/code/google`. Load its credentials from a private server configuration outside the JAR and repository. `/privacy` is a known public shell route that bypasses personal workspace creation, even if authentication is unavailable. Adding Google preserves the native provider, account database and separate durable spending state.

Extend personal IndexedDB workspace keys with writer ID while retaining old unowned keys and the shared fictional sample. Preserve owner ID during resets and guard any explicit legacy transfer transaction against concurrent changes or an occupied target. No new server diary endpoints are introduced. Sessions and unsaved buffers must not cross users; stop pending recording/playback on sign-out. UI gating is not encryption or protection against someone directly reading the browser profile's IndexedDB files.

## Hosted transcription extension · owner authorised 30 December 2026 IST

The owner approved real Saaras transcription for all signed-in writers at the existing public origin, with **10 credits total shared across them**. A separate private schema-3 grant authorises only `TRANSCRIPTION`, pins the retained ledger baseline, limits operations, and lasts at most 30 days. It requires hosted ingress, the explicit `sarvam` profile, a CLI grant path, intact durable spending state and a privately supplied key. Environment settings or writer registration alone never enable it. Reserve before dispatch; expiry, exhaustion or uncertain debit closes access without resetting reservations or falling back to fixtures. Writer sessions gain no operator role, story, translation or narration permission.

Capabilities can therefore expose live mode with only transcription allowed and operator access false. The browser accepts that narrow contract, keeps review/insertion explicit, and shows unavailable recording visibly. Moving an existing owned mock diary into an empty live diary requires an explicit local choice, an atomic ID rotation and ownership/empty-target checks. Preserve originals and all derived content; turn automatic transcription off until explicitly chosen again. No diary content moves to the server.
