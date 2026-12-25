# P5 · A book the writer controls

**Status: implemented and verified locally; paid work remains disabled · 25 December 2026 IST.**

The owner authorised committing and pushing P4 before P5. Reviewed P4 source and fictional evidence were committed as [`aced706959928992afc6da6d7306289b10159f27`](https://github.com/amanrakesh309/days-retold/commit/aced706959928992afc6da6d7306289b10159f27), **`feat: add guarded provider adapters and durable spending controls`**, fast-forwarded to `main` and pushed. The remote reference matched that exact commit. Fresh publication checks passed 120 JUnit, 198 Vitest and 39 browser tests. Owner-authored plan/rules and hackathon/post documents were excluded and preserved.

P5 was completed locally on `feat/p5-book-memory`. The owner subsequently authorised committing and pushing the reviewed P5 source and fictional evidence, followed by P6 with zero Sarvam credits. Fresh publication checks passed 122 JUnit, 252 Vitest and 47 browser tests; all 13 packaged profile/startup scenarios passed. See [publication verification](P5/publication-verification.json). The public name is **Days Retold — your days, another way**; Twisted Diary remains the internal codename. No real provider credential was opened, no paid provider was contacted and **zero Sarvam credits** were used. No deployment or submission is included.

## Implemented behavior

- **Acceptance and memory.** “Add to my book” opens an editable local review. First acceptance establishes the writer-approved title and alias; missing names can be supplied manually. Later acceptance preserves that identity. The writer can include/skip a detail, update a matching detail, replace one when three are approved, and edit recap/thread. The resulting memory is shown before confirmation. There is no processing POST or background memory call.
- **Atomic revision guards.** Acceptance compares source, draft, take and book revisions, requires a resolved source edit, and saves immutable accepted text, chapter and memory together. Repeating the same acceptance returns its chapter. Competing sources cannot append from an obsolete revision. Failures leave original/take/book intact. Direction markup is rejected in accepted text and memory. New takes retain an independent copy of the exact reviewed context; legacy takes remain readable.
- **My Book.** Only accepted fantasy appears, in acceptance order, with chapter navigation and approved memory. The shared illustrated reader distinguishes Preview from Chapter N. Today’s last-chapter note uses the accepted head. Comedy stays voluntary and regenerable after fantasy acceptance. Date gaps create no chapter or penalty.
- **Outgoing context.** The review exposes the complete payload, including recap/thread. Omitting a detail clears those summary fields and blocks its name in every other outgoing field. Comparison uses NFKC normalization, trimming and case normalization, preserving exact original prose. Omission affects the next request, not stored approved memory. Visible name corrections become `nameHint` only on explicit generation; discarded prose is never hidden history.
- **Corrections and deletion.** Staging an accepted-source edit preserves original/book. The dialog previews the exact suffix. Confirmation rechecks source/draft/book revisions and atomically changes the original, removes the suffix and restores prior memory. Monotonic dependencies invalidate unaccepted fantasy derived from removed history, including after previous rollbacks. Later originals, unrelated comedy, world setting and the other workspace survive. Changed-source derivatives and all affected audio language/voice/delivery/part variants are purged. Late generation/translation/audio cannot recreate them. Conflicts protect the edit buffer and require fresh impact consent.
- **Fictional sequence.** Bundled, labelled, exact-input mock responses demonstrate Blue Door, an unaccepted red tower and the continuation. Generic input keeps generic fixtures. Reviewed approved context controls matching; an omitted door is not silently restored.

Dexie’s v2 five-store schema is unchanged. No migration, server diary CRUD or dependency was added. Server changes bundle the fictional sequence and strengthen existing fantasy proposal prompts with grounded detail, meaningful recap, entity-kind and identity instructions. Paid transport remains disabled.

## Verification

Final artifact: **32,553,407 bytes**, SHA-256 **`1b9e0daff6e7f862380cf839d2e6783ac9674c17f2a5affa185e6903d6fc7a61`**. The packaged mock application runs at http://127.0.0.1:8087. Build, clean-source, runtime, browser and privacy records match this artifact; actual local-model records retain their separately observed predecessor hashes.

| Check | Observed result |
| --- | --- |
| Combined build | [Record](P5/build-verification.json). `check bootJar` passed: **122 JUnit**, no failures/errors/skips; **252 Vitest in 33 files**, TypeScript and Vite production build, 76 modules. |
| Clean source | [Passed](P5/clean-source-build.json), matching final hash; fresh temporary source, no prior outputs or `node_modules`, dependency download caches reused, copy removed afterwards. |
| Packaged runtime | [Passed](P5/runtime-verification.json): **13 profile/startup cases**, six shell routes, five safe JSON error routes, capabilities, CSRF/origin/mode guards, missing/dummy live config and conflicts. Local startup uses an absent loopback service. |
| Browser | [47 passed in 15.1 seconds](P5/browser-test-results.json), including eight P5 journeys; [25 captures](P5/browser-capture.json) at **320, 390, 430, 768 and 1440 CSS px**. No horizontal overflow; initial memory heading visible/focused after async load; dialog actions reachable with focus/internal scrolling. |
| Privacy | [Scoped review](P5/privacy-review.json): **42 changed source files**, final mock log and 23 JUnit XML files; no credential files or private browser data. No recognisable secret shape, trailing whitespace or inspected fictional request/credential marker found. This limited scan does not establish absence of every possible secret shape. |

All 25 layouts were visually inspected. The final privacy-only refresh produced byte-identical PNGs to those inspected images; the comparison is recorded in the browser results. Root separately inspected the narrow memory review, mobile correction impact, Hindi reader and desktop accepted book. Captures use five isolated fictional profiles, each with four fixture story POSTs; **20 fixture POSTs total, zero acceptance/audio/paid/external requests**. These are local mocked application requests, not paid provider calls. All request/layout assertions passed, and no JavaScript page error was observed.

| Plan checks | Evidence and limits |
| --- | --- |
| T09–T10 | Fixed and actual local Blue Door sequence, reload, 25→26→29 December gap and unaccepted tower. Chapter counts **1 → 1 → 2**; only approved context returns. |
| T11 | Repeated Add/reload, two-tab same-source and different-source races, both acceptance/regeneration orderings. One append per current revision, immutable take, no acceptance POST. |
| T12 | Cancel/confirm exact suffix, prior memory, unchanged source, stale impact after append, previous rollback dependencies and atomic failure rollback. Later originals/comedy/world survive. |
| T13 | Omitted detail and recap/thread absent; withheld names block every outgoing text field, including padded/NFKC names. Stored memory is unchanged by request-only omission. |
| T16 | Existing deletion/clear guards plus correction during held silent audio, competing-tab acceptance during regeneration, and translation/audio late-write tests prevent resurrection. |
| T18 | Clear rotates personal workspace, removes original/draft/take/translation/chapter/memory/replay, preserves sample and returns to setup after reload. |
| T22 | Setup/reload and fantasy-only world context remain covered; book stays empty until acceptance. |
| B05 / storage failure | Every replay variant is purged. Synthetic chapter quota failure leaves all stores intact, preserves review fields and permits only explicit retry. Late response/reload checks pass. No physical microphone/narrator-quality claim. |

Red→green checks included transaction/uniqueness skeletons, acceptance integration, edit-buffer protection after competing source changes and dialog focus. At 320 px asynchronous fields moved focused Cancel below the viewport. Initial focus now stays on the visible heading; Tab/Shift-Tab stays inside, including backward movement from the heading. A regression first demonstrated escape to an outside button. Final source review found padded approved names could evade omission; **11 observed failures became 14 passing focused tests** covering padded fact/alias names, NFKC whitespace and all outgoing fields without changing original text. One earlier full-suite harness failure came from awaiting a dialog before its async fields; the test now awaits the populated field.

## Actual local Ollama evidence

The [first attempt](P5/local-book-attempt-1.json), artifact `cd087f28…d9d0a`, made **one explicit call in 11.91 seconds**. Its valid scene included door/alias, but the proposal had no detail and a punctuation-only recap. Verification stopped before acceptance. Schema success was not treated as usable continuity.

After the shared proposal-prompt correction, the [successful rehearsal](P5/local-book-verification.json) made **three explicit calls in 11.73, 9.13 and 15.32 seconds**, using exact installed **`qwen3:8b`**, digest `500a1f067a9f782620b40bee6f7b0c89e17ae61f686b92c24933e4ca4b2b8b41`, 5,225,388,164 bytes. It proposed usable identity, Blue Door and meaningful recap. The reviewed continuation contained only its selected excerpt, world and approved alias/detail/recap/thread. Actual continuation prose mentioned Blue Door and omitted red tower. Acceptance/reload yielded **1 → 1 → 2 chapters**, retaining all three originals. Total across both rehearsals: **four actual Ollama calls**, no automatic retry, substitution or paid request.

The successful rehearsal’s observed artifact remains **`a21a8b16fd3fcd36fed6a1666f7a597e1224827f7fbdb6b08524b9127c3e36da`**. It is not relabelled as the final artifact. Final changes affect only frontend dialog focus and withheld-name comparison. Sorted non-static backend entry fingerprint **`2491dd6c1f3260c65a4510bed4ea0bd839651bf25b4e3dc5f28ccc42ecb26311`** and storage/memory source fingerprint **`630a33da29ce2034ea414522fa6df40cc0399b8e124c6a708d9dee53abf2098d`** match the final artifact/source exactly, recorded separately in the JSON. The actual successful payload uses unpadded names and remains unchanged by the comparison fix. Regression and browser checks verify the final guard separately. No additional model calls were made. The isolated local app stopped successfully.

Literary limits remain: the third scene mostly repeats/explores the door and does not clearly reflect another person listening in the new entry; later recaps repeat the first. Later proposed titles were ignored in favor of approved identity. This demonstrates continuity/context/acceptance mechanics, not strong literary fidelity. Cues included cough/cry and mixed emotions; no speech was generated or auditioned. Evidence contains fictional validated application requests/responses, never raw provider envelopes or real diaries.

## Commands, versions and next phase

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
# Stop a running JAR before rebuilding its file.
./gradlew check bootJar --console=plain
"$JAVA_HOME/bin/java" -jar server/build/libs/twisted-diary.jar --server.port=8087
# In another terminal, against the packaged mock app:
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
npm run test:e2e
cd ..
node tools/capture-p5.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java"
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME"
# Optional explicit rehearsal; exact qwen3:8b must already be installed.
node tools/verify-local-book.mjs "$JAVA_HOME/bin/java"
```

Preserve prior local evidence before a separately authorised rerun: the helper overwrites its result path, uses at most three explicit calls and never automatically retries. Versions: Java 21.0.13.0.3, Gradle 9.8.2, Boot 4.2.1/Spring 7.1.1/Security 7.2.1, H2 2.5.252, Apache HttpClient 5.6.5, Node 26.12.1/npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Dexie 4.4.7, Vitest 5.1.2, Playwright 1.66.1/Chromium 161.0.8219.4, Ollama 0.40.25, Python 3.15.2 and macOS 27.2.1. Dependency pins and the previously verified Boot matrix are unchanged. Nonfatal JVM sharing/test-environment performance notices remain.

Browser work uses isolated fictional contexts; the owner’s open private diary was not inspected. Physical microphone/devices, mobile Safari, hosted HTTPS/proxy, actual 200% zoom, live Sarvam semantics/billing and approved speech/B06 remain pending. Silent WAV and synthetic cache fixtures establish ordering/admission/stale-write behavior only. Pro and all paid work stay disabled. P6 owns the complete isolated two-chapter public sample, approved matching audio, broader accessibility/device review and release checklist. No P6 sample rewrite or live check was substituted in P5.

P5 is ready for P6 within the existing zero-credit boundary. No material requirements conflict or unresolved implementation blocker was found. Approved commit: **`feat: add reviewed book memory and transactional chapter acceptance`**. The owner authorised P5 publication after the local handoff. Owner-authored hackathon/post documents remain outside this phase’s publication scope.
