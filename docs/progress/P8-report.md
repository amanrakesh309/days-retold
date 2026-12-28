# P8 — local demonstration package

Days Retold · Your days, another way.  
Verified 27–28 December 2026 UTC. **Local package ready; final live/owner-voiced recording and public submission remain pending.** Hindi title quality and fresh title/scene translation are deferred at the owner's request. P8 made zero paid requests and retained every earlier reservation.

## Delivered

- A rewritten [README](../../README.md) with tested setup, current models, browser/server data boundaries, costs, provider status and deployment limits.
- A Java-21-only ZIP with the pinned application, [START-HERE](P8/START-HERE.md), approved fictional materials, three recorded local A/B/C WAV files and a silent 90-second UI rehearsal. Its manifest hashes every included file.
- A [demo script](P8/Demo-script.md), [recording checklist](P8/Recording-checklist.md), [feedback note](P8/Feedback-note.md), [deployment handoff](P8/Deployment.md), [submission draft](P8/Submission-draft.md), [provider status](P8/provider-status.json) and [deferred fixes](P8/Deferred-fixes.md).
- Explicitly allowlisted packaging and isolated browser-rehearsal tools. Packaging rejects altered artifacts/clips, unapproved clips, unsafe source paths, symlinks, invalid recordings and existing output. The frozen P8 JAR avoids overwriting any shared build artifact.
- [Verification metadata](P8/verification.json), [package verification](P8/package-verification.json), [rehearsal proof](P8/rehearsal-verification.json), [responsive captures](P8/browser-capture.json), [local clip measurements](P8/comparison-verification.json) and [isolation/reservation evidence](P8/isolation-and-reservations.json).

The local deliverables are `runtime/p8-demo/Days-Retold-P8-offline.zip`, `runtime/p8-demo/Days-Retold-P8-rehearsal.webm` and the read-only `runtime/p8-demo/twisted-diary.jar`. These private runtime files are not proposed for source control. No application behavior, Java package, frontend route, public sample, provider adapter, shared build output or other-thread document changed in P8.

## Actual demonstration and limits

The recorded mock journey starts with the saved public sample, opens a separate prepared fictional diary with one chapter, types and saves the new memory, reviews sharing, shows a Blue Door callback, plays all three saved local voice/delivery variants, creates voluntary standalone comedy and accepts the fantasy once. It finishes with two rehearsal chapters and the unchanged original. A separate fictional entry and the public sample's original two chapters remain intact. The script uses normal UI writes; database inspection is read-only.

The WebM is VP9, 1280×900, approximately 90 seconds and **has no audio track**. Native media playback advanced through the complete saved passages, but that does not establish independently heard audio quality. The three separate short comparison WAVs are approved existing **macOS system speech**, not Sarvam/Bulbul. Browser click-to-observed-playback times are recorded in the feedback note; provider cold latency is unmeasured. No microphone was used: the Hinglish line was typed. Fixed mock comedy is independent of its input and establishes UI behavior only. The scripted duration is not a measurement of first-time onboarding speed.

The plan's suggested copy of a sample conflicts with the implemented public-sample guard against generation. This rehearsal preserves that guard: it prepares the fictional personal diary through normal save/generate/accept actions before recording, then separately visits the public sample. No sample-to-personal copy feature was added. The older architecture translation table describes scene-only input; the later owner-approved title/scene/name contract is documented in the README without altering the other thread's source documents.

The first rehearsal exposed three harness assumptions: generation in the public sample, an ambiguous language label and audio-element reuse. The harness was corrected to prepare a separate fictional diary, target the existing language select and observe active native media. Subsequent smoke checks and timed takes passed. Earlier takes remain in private temporary evidence; only the final take is packaged. Frame review led to pauses on memory review, the visible confirmation button, the chapter count and the original. These were tooling fixes, with no product code change.

## Verification

All application checks ran in an isolated source copy with a sanitised environment, cached dependencies, no real API key and loopback-only fixtures/stubs. The resulting JAR is byte-identical to the preceding verified candidate:

`1390aaba1abe59e666a698058f5797c010c5058130d227db36077bf9dc0221a7`

| Check | Observed result | Scope |
| --- | --- | --- |
| Gradle `check bootJar` | 213 JUnit/MockMvc tests, 322 Vitest tests in 36 files, TypeScript, provider-stub tests, production frontend and combined JAR pass | Synthetic fixtures and loopback HTTP stubs; no live quality claim |
| Playwright | 84 pass; zero skipped, flaky or unexpected | Packaged mock app, fresh browser contexts |
| Packaged startup/API/security | 13 scenarios pass | Default/mock/local/sarvam, missing config, conflicting/unknown profiles, JSON errors, deep links, CSRF/origin/session behavior and ignored environment-only enablement |
| P8 packaging tests | 10 pass | Allowlist, hashes, approved clips, source safety, output preservation, honest recording labels and pinned private JAR |
| Final UI rehearsal | Pass; one chapter added, all preservation checks true | Three fixture story calls including preparation; no other write or external request |
| Responsive capture | 18 captures; zero horizontal overflow, browser errors or unexpected/external POSTs | 320, 390, 430, 768, 1440 px and native 200% browser zoom; fixture translations only |
| Java-only extracted ZIP | Health, capabilities, shell deep link and unknown API verified | No Node, provider key, operator or spending database needed |
| Archive hygiene | Every manifest hash matches; only allowlisted files and approved audio | No runtime ledger, operator files, credentials, personal diary or raw provider output included |

Observed toolchain: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1 and Chromium 161.0.8219.4. Video metadata/frames were decoded with Playwright's existing FFmpeg build 1013. No new music, narration or speech was synthesised.

The existing 540.61 kB frontend chunk warning and deprecated test-API/CDS notices were nonblocking. Chromium requires execution outside the macOS command sandbox in this environment; the approved runs still use disposable contexts, mock processing and external-request blocking. There were no approval-review rejections. Physical devices, audible review, cold-start offline shell, hosted HTTPS, Mac-off operation, genuine Ollama inference, fresh Hindi/translation and Pro remain untested here.

## Reproduction

Use a clean isolated checkout for builds and select Java 21. Preserve another task's shared build outputs. These are the actual checks; temporary evidence locations are omitted from the public commands:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
python3 tools/package-p8.test.py
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --port 18258 --report docs/progress/P8/packaged-verification.json
java -jar runtime/p8-demo/twisted-diary.jar --spring.profiles.active=mock --server.address=127.0.0.1 --server.port=18257
```

With that isolated mock process running:

```sh
cd web
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18257 npm run test:e2e
cd ..
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18257 node tools/rehearse-p8.mjs --verify-only
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18257 node tools/capture-p8.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18257 node tools/rehearse-p8.mjs
python3 tools/package-p8.py --include-rehearsal
```

Existing recordings and ZIPs are deliberately refused. Preserve them before a new take and choose a new output for packaging; never overwrite an owner's recording. The exact isolated run evidence and file hashes are summarised in the linked JSON records.

## Spending, isolation and next phase

The unused translation continuation was sealed before launch, grant creation or key entry; its launcher refuses restart. The anchor remains at sequence **45**, **12,917,987 reserved subunits**, **20 operations**, with all reservations retained. These are app reservations, not verified provider debits. P8 neither resumes the ledger nor grants paid access. No real key, old operator secret or personal diary was read. The prior live-test browser origin and diary were left alone.

Work was prepared in a separate temporary source copy. Hash guards protect the shared README before replacement and leave the other thread's plan, repository rules, hackathon/checkpoint documents, application sources and processes untouched. The dedicated mock P8 process uses port 18257; earlier development servers are preserved. See the final isolation record for the exact comparison counts and transferred paths.

P8's local materials are ready as input to **P9**, not a release approval. P9 still needs the 36-check release decision, separately scoped final Hindi/translation fixes, controlled transcription fidelity, owner listening/voiceover, physical-device and hosted/Mac-off checks. Pro access/pricing/voices and genuine Pro A/B/C remain blocked and disclosed. No deployment, push, publication, message, feedback delivery or form submission occurred.
