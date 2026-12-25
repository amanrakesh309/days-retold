# P1 · A real diary before AI

**Status: PASS · 25 December 2026 IST. P2 has not started.**

P0 was already committed and pushed before P1 began: [`84b1526`](https://github.com/amanrakesh309/days-retold/commit/84b15268c6aea60bc1007d8d8f7bb76b23d84109), `feat: establish Days Retold P0 foundation`. Verified that local and remote `main` matched and the tree was clean. No empty commit or published-history rewrite was needed.

P1 was completed for local review on **`feat/p1-local-diary`**. Before P2, the owner authorised committing and pushing this phase with the message **`feat: add local world setup and recoverable diary entries`**. The publication result is recorded in the subsequent phase report. The packaged app was left running at **http://127.0.0.1:8087** for review.

## Implemented

- Welcome with Start my diary and a separate Try a sample path.
- Optional world setup; blank or Skip saves The City of Doors setting locally. Custom settings allow 240 Unicode code points. Returning writers resume without repeating setup. Setup creates no chapter.
- A paper-style Today editor with recoverable drafts, explicit Save entry, committed success state, New entry and multiple originals on one device-local date.
- Dated Diary list and original reader, with staged edits, Save changes, Cancel edit, delete confirmation and safe handling of concurrent changes.
- Clear my diary and Reset sample with explicit confirmation. Each reset rotates only its selected profile/purpose workspace ID and atomically purges its records. The other workspace survives.
- An isolated editable fictional sample original and the existing prepared Blue Door reader. The scene stays labelled as prepared; it is never presented as newly generated from edited sample text.
- Storage denial, failed-save and retry paths that retain typed words, offer copying, and never claim a failed write was saved. Earlier drafts are preserved during recovery. Old-ID volatile buffers cannot be silently imported after a reset.
- Versioned Dexie stores and migrations, including legacy takes without cues. No microphone data or narration is created or persisted by the P1 UI.

## Engineering boundaries

`web/src/storage/` owns the five IndexedDB stores (`diaries`, `entries`, `takes`, `chapters`, `audio`), models, transactions and safe errors. `web/src/app/` owns workspace resolution and ordered draft sessions. Diary components own presentation and explicit user actions. No new server routes, endpoints, provider integrations or dependencies were added.

Workspace ownership combines the server profile and personal/sample purpose. Committed originals use `revision`; staged writes use a separate `draftRevision`. Mutations compare expected revisions inside a transaction. A deleted/reset ID cannot be recreated by an arriving old write. Editing/deleting a source with accepted chapters is blocked until P5 implements the approved rollback flow.

Original text is never trimmed, clipped, interpreted as markup or replaced by generated output. Only blank-entry validation uses trimming. An unchanged save preserves the original's source revision and derived content. Changed originals and deletion remove their own derived takes/translations/audio transactionally. The original local date and first saved timestamp remain stable during editing.

Schema v1 declares the required compound keys and uniqueness constraints. Schema v2 adds an empty cue set only to legacy takes that lack it, preserving prose, originals and existing directions. The implementation follows [Dexie transaction](https://dexie.org/docs/Dexie/Dexie.transaction%28%29) and [versioned upgrade](https://dexie.org/docs/Dexie/Dexie.version%28%29) contracts. No network operation runs inside a database transaction.

Capabilities metadata is read at startup to determine the workspace profile. If unavailable, a known cached profile supports local access. With no known profile, writing remains volatile until the profile can be confirmed. Volatile buffers are scoped by profile, purpose and known diary ID; unknown/new buffers may recover into their first confirmed workspace. A reset mismatch requires an explicit copy/discard choice.

## Verification

| Check | Final observed result |
| --- | --- |
| Backend JUnit/MockMvc | **16 passed**, no failures/errors |
| Frontend Vitest | **42 passed** across five files, including 24 storage/migration tests |
| TypeScript | **PASS** |
| Loopback HTTP fixture test | **1 passed** |
| Frontend production build | **PASS**, Vite built 47 modules |
| Combined `check bootJar` | **PASS** |
| Packaged browser suite | **22 passed**, final run 7.7 seconds |
| Health/capabilities/deep links/safe errors | **PASS** on the packaged JAR |
| Profile isolation, conflicts, missing live config, enable flags | **PASS**, 11 packaged startup scenarios |
| Responsive browser checks | **PASS** at widths 320, 390, 430, 768 and 1440 |
| Screenshot capture and inspection | **PASS**, 12 fictional screenshots at the three documented viewport sizes |
| Source whitespace checks | **PASS**, tracked and new source files |
| Provider POSTs/external requests | **ZERO** in all browser acceptance flows |
| Sarvam clients/requests/credits | **ZERO**; no real API keys read |

Final JAR SHA-256: `13492bf1b93ea52678e186a0846967fa1220b2d02dcbd8cccb22b67c1568f343`.

Evidence: [runtime-verification.json](P1/runtime-verification.json), [browser-capture.json](P1/browser-capture.json), [P1 browser tests](../../web/e2e/p1.spec.ts), [responsive tests](../../web/e2e/foundation.spec.ts), and local build/test reports. All browser test contexts and screenshots use fictional material. Native quota/denial faults were injected only into isolated test browsers; no production fault switch was added.

### Acceptance scope

| Plan check | P1 status |
| --- | --- |
| T02 | **PASS**: explicit plain-text save survives reload with processing disabled; literal tags, whitespace and Hindi negation round-trip exactly |
| T17 | **PASS for P1 data**: sample/personal markers, reset, clean second context and volatile-buffer isolation verified; playable audio isolation belongs to P3/P6 |
| T18 | **PASS for local reset**: ID rotates, setup returns, all five stores purge selected records, sample survives; derived records were inert synthetic fixtures |
| T20 | **PASS**: failed native IndexedDB writes retain text, show failure and never report a committed entry |
| T22 | **Setup portion PASS**: custom world persists, setup stays dismissed and book stays empty; generation/context checks await P2 |
| T23 | **Setup portion PASS**: Skip and blank choose the default, saving works without AI and no sample history appears; first real fantasy check awaits P2 |

Additional observed cases cover immediate reload protection, two entries on one date, staged-edit cancellation, confirmed edits/deletions, local calendar dates across a UTC boundary, transaction rollback, stale writes, old-ID reset protection and legacy cue migration.

## Failures found and corrected

The test-first process produced real failures before implementation or fixes. Notable regressions caught and corrected:

- A single volatile buffer let unsaved personal text enter a sample after storage denial. Buffers now remain scoped to their owner.
- Today could select a staged edit of a saved original. It now resumes only uncommitted entries; staged edits are recovered through Diary.
- Reopening a failed editor could drop its protected buffer without confirmation. Reopening now requires an explicit discard decision.
- Retry storage could leave an unchanged workspace stuck opening, or overwrite an earlier draft with recovered text. Retries explicitly reload the page state and preserve earlier nonempty drafts as separate entries.
- A known old-ID buffer could return after another tab reset the workspace. It is retained for explicit copy/discard rather than silently restored into the replacement.
- The first full packaged browser run passed 21/22 cases and found that Save on Today followed by Diary/Edit reused a committed read-only session. A focused regression reproduced it; explicit Edit now starts a fresh clean editor while retaining pending/staged sessions. The final full suite passes all 22 cases.

No browser test was weakened to hide that edit failure. The final package was rebuilt after the last source change and all browser/runtime checks were rerun. Historical P0 evidence was preserved.

## Visual evidence

Inspected all twelve captures. Viewport emulation was 390 × 844, 768 × 1024 and 1440 × 900; full-page captures include content below the viewport. No clipped controls, obscured prose, overlapping navigation or horizontal overflow was observed. The final recapture was byte-identical to the inspected images except one desktop editor capture, which was inspected again.

| Viewport | Setup | Today draft | Saved Diary | Prepared sample |
| --- | --- | --- | --- | --- |
| Mobile | [setup](P1/screenshots/mobile-setup.png) | [editor](P1/screenshots/mobile-today.png) | [diary](P1/screenshots/mobile-diary.png) | [sample](P1/screenshots/mobile-sample.png) |
| Tablet | [setup](P1/screenshots/tablet-setup.png) | [editor](P1/screenshots/tablet-today.png) | [diary](P1/screenshots/tablet-diary.png) | [sample](P1/screenshots/tablet-sample.png) |
| Desktop | [setup](P1/screenshots/desktop-setup.png) | [editor](P1/screenshots/desktop-today.png) | [diary](P1/screenshots/desktop-diary.png) | [sample](P1/screenshots/desktop-sample.png) |

Each capture journey read capability metadata twice and made zero provider requests, server writes or external requests. A separate development-origin mobile editor was also inspected before final packaging; canonical evidence above comes from the packaged JAR.

## Commands

On this Apple Silicon Mac, at the repository root with the application stopped:

```sh
export JAVA_HOME="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew check bootJar --console=plain
java -jar server/build/libs/twisted-diary.jar
```

With the JAR running, browser/evidence commands executed were:

```sh
cd web
PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers" npm run test:e2e
cd ..
PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" node tools/capture-p1.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P1/runtime-verification.json
```

During implementation, scoped storage/UI Vitest tests, the full frontend suite and type checks ran at each relevant boundary. A temporary Vite server on 5177 provided early native-browser checks and was stopped before final packaging. Java 21.0.13.0.3, Node 26.12.1, npm 11.20.0 and all pinned package versions are unchanged from [P0 dependency verification](P0-dependency-compatibility.md).

## Limits and next phase

No P1 blocker remains. Work is ready for **P2: reviewed excerpt and first local story**. No P2 feature has been implemented.

No real Ollama/Sarvam requests, microphone capture, translation, chapter acceptance/rollback or narration/cache playback were added. The full two-chapter sample and approved audio remain later-phase work. No hosted HTTPS deployment, physical phone, Safari, screen-reader session or 200% zoom release claim is made.

Denied-storage text is intentionally volatile and can be lost if the writer explicitly leaves or force-closes the page despite its warning. IndexedDB remains specific to this browser profile and origin; eviction or clearing site data can remove it. There is no sync, encrypted vault or recovery service. Future provider actions must require fresh capabilities/reviewed mode rather than dispatching anything from cached metadata.

Suggested P1 commit message: `feat: add local world setup and recoverable diary entries`.
