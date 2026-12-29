# Days Retold · Saved actions and input limits

Owner-authorised follow-up, 28 December 2026. Deferred Hindi and title/scene quality checks remain paused.

## 1. Honest verdict

After saving, **Done** is the filled primary action. **New entry** and **Twist this** are equal outlined secondary actions below it. The logo text is smaller across desktop and mobile layouts. The world description accepts 500 Unicode code points; diary entries and story excerpts allow 2,000. Recording and local WAV preparation now support up to 120 seconds.

The owner's explicit limits replace the earlier 240-character world and 30-second capture defaults in the source documents. Sarvam's current synchronous REST endpoint still accepts at most 30 seconds per request. The browser therefore prepares the full clip locally and sends up to four valid, sequential WAV parts after explicit Transcribe consent. [Sarvam REST documentation](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api) was checked for that boundary; no protected or paid media was fetched.

Implementation and verification used an isolated copy. This is a packaged mock result, with virtual/synthetic recording checks. Physical microphones, mobile devices and live Sarvam speech quality were not verified.

## 2. What already works

The approved illustrations, palette, regular reading typography, Settings page and browser-owned data model remain in place. Done opens the saved original; New entry starts a separate draft; Twist this opens the explicit story-sharing review. The saved-original and derived-story distinction, matching-audio rules, correction confirmation, revision guards and workspace ID rotation remain intact.

Existing originals are never shortened by the new entry limit. An over-limit draft stays recoverable; the writer must shorten it before committing a changed original. Original and draft revisions are still checked inside the Dexie write transaction.

## 3. Feature and navigation map

| Area | Result |
|---|---|
| After-save actions | Done first and primary; New entry and Twist this secondary |
| Diary detail | Existing Twist this entry point retained |
| Branding | 24px desktop, 22px smaller/mobile, 20px narrow; smaller mark/tagline and retained 48px brand target |
| World setup | 500-character counter and validation, consistently applied in storage and both story request validators |
| Diary and excerpt | 2,000-character boundary; no silent clipping or automatic insertion |
| Recording | Automatic stop at 120 seconds under the tested foreground clock; local PCM preparation capped at 120 seconds |
| Transcription | Up to four independently validated 30-second requests, in order, only after consent |
| Recovery | Successful parts reused on explicit retry; cancellation stops dispatch and ignores late replies |

## 4. Findings and changes

The old action grid positioned secondary actions in one column. It now supports a full-width Done followed by two equal secondary controls. Keyboard testing at native 200% zoom put Done against the viewport edge; a 16px scroll margin now keeps its focus ring visible.

The former recording preparation capped PCM data at 30 seconds. Capture and preparation now share a 120-second limit. A separate, transient sequence splits the canonical mono 16kHz PCM16 WAV without dropped or overlapping samples, preserving the existing server and provider per-request limit of 960,044 bytes. Each part gets its own operation ID and passes through the existing capability, authentication, CSRF, mode and spending-reservation checks. No provider adapter, ledger authority, pricing table or fallback policy was changed. The pure offline forecast now accounts for a 500-character world and four transcription calls totalling 120 seconds; it grants no spending authority.

A retry resumes at the first unfinished part. Completed words and audio remain only in memory. Uncertain simulated live timeouts halt uploads for operator review, retaining completed parts for inspection. Discard, navigation and source changes cancel the sequence. Transcripts exceeding the available entry length stay editable, with Insert disabled until they fit. Insertion also checks the latest draft length to prevent a stale review from exceeding 2,000 characters.

## 5. Resulting journey

A writer can describe a world in up to 500 characters, write an entry in up to 2,000, or record up to two minutes. Stopping the recording prepares it on the device and explains the part count. Nothing is uploaded before Transcribe. The completed transcript is reviewed and edited before insertion; inserting does not commit the entry. After an explicit save, Done is the most prominent next step.

For a failed later transcription part, the writer can inspect completed text and choose whether to retry the remaining work or discard the recording. A transcript that is too long can be shortened without losing the original draft. No successful transcription part is automatically uploaded again.

## 6. Shared UI and data rules

- Counters and validators count Unicode code points consistently, including supplementary characters.
- Over-limit input is retained for editing; HTML maxlength and silent text truncation are not used.
- The existing 2,000-character story-excerpt boundary remains in both request validators; unrelated title, recap, memory and translation limits are unchanged.
- Controls retain at least 44px targets. Branding keeps its deliberate bold weight; the established typography tokens and semantic emphasis are retained.
- Original recordings, partial transcripts and the sequence are not persisted on the server or in the audio cache.
- Each paid-mode part would consume the existing per-operation allowance independently. No new allowance is approved, and no reservation is refunded or removed by this UI change.

## 7. Verification and handover

Final candidate SHA-256: `9035e56a29548b531a8d403c0d27a569c221c2ee3b254d3117f3850924f082d0`.

| Check | Observed result |
|---|---|
| JUnit / MockMvc | 239 pass, zero failures/skips; includes the 500-character world and retained excerpt boundary |
| TypeScript / Vitest | Type check and 355 tests in 40 files pass; long-part recovery, cancellation, uncertain outcomes, Unicode boundaries and legacy-original preservation included |
| Production / combined build | Frontend production bundle and Spring JAR pass; served HTML matches the pinned JAR |
| Browser regression suite | [88 pass, zero failures/flakes/skips](Entry-limits/browser-tests.json); real mock API acceptance of a 500-character world/2,000-character excerpt and four valid WAV requests |
| Layout and keyboard | [37 captures and manifest](Entry-limits/index.html) at 320/390/430/768/1440px, reduced motion and native 200% zoom; no horizontal overflow; Done focus ring visible |
| Packaged runtime | [13 cases pass](Entry-limits/packaged-verification.json), including deep links, unknown APIs, profile conflicts and missing live configuration |
| Live admission | [6 fictional cases pass](Entry-limits/admission-verification.json), with zero provider requests and no retained ledger provisioned |
| Preview isolation | [Four fictional other-host cookies preserved](Entry-limits/preview-host-proof.json); dedicated host-only preview cookie; owner cookies neither inspected nor changed |
| Workspace isolation | [File guard receipt](Entry-limits/isolation-verification.json); targeted copies only, shared build and 14 retained private artifacts/markers preserved |

Commands ran from `/private/tmp/days-retold-limits-01a2b834/source`:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18527 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18527 node tools/capture-entry-limits.mjs
node tools/check-entry-limits-host.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18528 --report docs/progress/Entry-limits/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18529 --report docs/progress/Entry-limits/admission-verification.json
```

Actual runs used an empty environment with task-specific HOME, Gradle/npm configuration and the existing read-only Chromium cache. [Build evidence](Entry-limits/build-verification.json) records Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8 and Playwright 1.66.1. Dependencies were not changed.

The earlier unlimited-entry test fixtures were adjusted to the newly authorised 2,000-character boundary while preserving exact-text, whitespace, growth, reload and zero-processing assertions. Separate checks preserve longer legacy originals and over-limit drafts. The simulated 30-second recording expectation was updated to assert continued recording at 30 seconds and automatic stop at 120. Capture scripts wait for asynchronous insertion and use a real keyboard sequence at native zoom.

All captures use fictional disposable profiles. The two-minute recording fixture is silent canonical PCM with a synthetic stream and accelerated clock; browser decoding, resampling, splitting and mock API requests are real. Older short-clip virtual-device checks also pass. Retryable HTTP 503 and oversized transcription replies in the captures are explicitly simulated. Physical microphone timing, device codec/memory performance, real speech at segment boundaries, audible quality, screen-reader output, live Hindi/translation quality and deployment remain untested. Segments have no overlap; transcript review remains necessary. No claim about the deferred Hindi or translation fixes is changed.

Preview: [Days Retold](http://entry-limits-01a2b834.localhost:18527/today), running from `runtime/entry-limits-preview/twisted-diary-ui.jar` in mock mode on loopback. The previous preview artifacts and shared build are not replaced. Only this task's earlier isolated mock process was stopped to rebuild; no other thread's process or tab was operated.

Zero paid requests and zero Sarvam credits. Every retained reservation and quality-stop marker remains retained. Blue Door and the deferred language work are untouched. No publishing, push, deployment, submission or messages to others.
