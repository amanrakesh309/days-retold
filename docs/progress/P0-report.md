# P0 · Deployable foundation

**Status: PASS · 25 December 2026 IST. P1 has not started.**

The approved foundation builds from a fresh source copy, runs as one Spring Boot JAR, serves the React shell and known deep links, and keeps every processing operation disabled. The running local app is at **http://127.0.0.1:8087**. No public deployment, push, submission or paid operation was performed.

## Implementation

The workspace initially contained no files or Git repository. Located the approved handoff archive in Downloads, read all four documents completely, inspected the concept image, and initially copied its five files unchanged into `docs/`. Before public repository creation, removed personal account-balance figures from the plan and architecture while preserving all approved spending limits. Initialised local Git metadata; no commit was created during P0 and no prior user work was replaced.

- Java 21/Spring MVC server with typed health, capabilities, errors and four provider interfaces: `StoryGenerator`, `Transcriber`, `Translator`, `Narrator`.
- `GET /api/v1/health` and `GET /api/v1/capabilities`, with no secrets or balances. API responses use `Cache-Control: no-store`.
- Default `mock`, prepared `local`, and restricted `sarvam`; conflicting or unsupported profiles stop startup. Local Ollama settings accept HTTP loopback IPs only and reserve `qwen3:8b` for P2.
- Deterministic fictional mocks, typed unavailable implementations and no paid adapters. Every write is rejected before reading a diary payload. Neither keys nor enable flags can create live traffic.
- React/TypeScript/Vite shell with Today, Diary and My Book destinations. Fictional sample reader has original bundled Blue Door SVG artwork, clean HTML story text, original-text disclosure, back navigation and restored focus.
- Shared TypeScript request/response contracts, prepared versioned story response schema, plain/directed Blue Door comparison, empty approved clip manifest and standalone loopback-only HTTP fixture server.
- Disabled Bulbul v4 Pro foundation: model/rules/capability revisions, 500-character/eight-part declarations, no verified voices, no generated or bundled audio.
- Dependency pins, npm and Gradle lockfiles, wrapper integrity checksum, development proxy, combined build, placeholder environment template, `.gitignore`, README and durable `AGENTS.md`.

## Repository structure

```text
web/                  React shell, UI tokens, bundled artwork, typed client, Vitest/Playwright
server/               API/config/provider/story/speech/translation packages; JUnit/MockMvc
contracts/            Shared TypeScript contracts and prepared story JSON Schema
fixtures/             Fictional Blue Door comparison and approved audio manifest
tools/                Loopback HTTP stub; clean-source/runtime/browser verification scripts
docs/                 Original approved documents and design reference
docs/progress/        This report and dependency research
docs/progress/P0/     Machine-readable verification evidence and screenshots
gradle/               Checked-in, checksum-verified Gradle wrapper
```

## Architecture decisions

Followed the approved browser/server boundary. P0 creates no diary records and adds no server diary CRUD or content persistence. Dexie is pinned and its ownership boundary documented; versioned IndexedDB stores and saving begin in P1. Network story integration begins in P2. Access control, JDBC/H2 ledger and paid adapters remain in P4 rather than adding unused infrastructure now.

Capabilities honestly advertise an empty `allowedOperations` list. All POSTs receive safe JSON 503 responses; an unavailable operation cannot accidentally invoke a fixture or paid provider. `sarvam` keeps the static app available in `restricted` mode, including with missing live configuration. No environment property can override the hard P0 disablement.

The production JAR bundles Vite assets. Only `/`, `/today`, `/diary`, `/book` and `/sample` receive the frontend shell. Unknown APIs, missing assets, `/error` and unknown UI routes return safe JSON even with `Accept: text/html`. API/authentication errors do not become a frontend fallback.

Fixed development ports are **8087** (Spring Boot) and **5177** (Vite). Ports 8080/5173 were already used by an unrelated application, which was left untouched. Spring binds to loopback by default; the development proxy remains same origin. The optional provider stub binds only to `127.0.0.1:9091` and has no forwarding code.

## Dependencies

| Component | Pinned/observed version |
| --- | --- |
| Java | Toolchain 21; installed Homebrew OpenJDK 21.0.13.0.3 |
| Spring Boot | 4.2.1 |
| Gradle wrapper | 9.8.2 with official distribution SHA-256 |
| Spring Framework / JUnit / Jackson BOM | 7.1.1 / 6.1.3 / 3.1.9, managed by Boot and locked |
| Node / npm used | 26.12.1 / 11.20.0 |
| React / React DOM | 19.3.1 |
| TypeScript / Vite / React plugin | 7.1.2 / 8.4.6 / 6.4.0 |
| React Router DOM / Dexie | 7.18.8 / 4.4.7 |
| Vitest / jsdom / fake-indexeddb | 5.1.2 / 31.3.0 / 6.2.9 |
| Playwright | 1.66.1; downloaded Chromium 161.0.8219.4, revision 1260 |
| Host | macOS 27.2.1 |

Exact frontend dev dependencies are in `web/package.json`/`package-lock.json`; resolved Java dependencies are in `server/gradle.lockfile`. Published compatibility, engines, peers and official sources are recorded in [P0-dependency-compatibility.md](P0-dependency-compatibility.md).

## Verification results

| Check | Observed result |
| --- | --- |
| Backend compile and JUnit/MockMvc | **PASS**, 16 tests, zero failures/errors/skips |
| Frontend type checking | **PASS**, including final Playwright configuration |
| Frontend Vitest | **PASS**, 8 tests in two files |
| Standalone loopback provider fixture | **PASS**, one test; fictional request count two, paid count zero; missing audio 503 |
| Frontend production build | **PASS**, Vite builds 31 modules; no external image/font requests |
| Combined `clean check bootJar` | **PASS** |
| Fresh source build without outputs/node_modules | **PASS**, installed 109 packages using `npm ci`, rebuilt both modules and passed all check tasks |
| Packaged JAR startup and health | **PASS**, default mock on loopback 8087 |
| Capabilities | **PASS**, schema revision 1, empty operations/voices, paid/direction false |
| Five known deep links | **PASS**, packaged shell served in each runtime scenario |
| Unknown API/UI/asset/error paths | **PASS**, safe JSON with HTML Accept, no SPA fallback |
| Default mock and dummy key isolation | **PASS**, one fixture provider per interface, zero HTTP client beans or Sarvam adapters |
| Conflicting/unknown profiles | **PASS**, all combinations and an additional-profile bypass attempt rejected |
| Missing live configuration | **PASS**, sarvam remains restricted with a dummy key and with key absent |
| Environment-only live flags | **PASS**, do not enable operations or Bulbul |
| Loopback enforcement | **PASS**, external/credential-bearing Ollama URLs rejected; counter receives zero local provider calls |
| Synthetic privacy markers | **PASS**, request text and dummy credential absent from packaged runtime logs |
| Packaged Playwright | **PASS**, 4 tests: sample navigation/reload/isolation plus three viewport suites |
| Sample browser network/storage | **PASS**, no API/external requests, localStorage writes or IndexedDB databases |
| Actual in-app browser mobile flow | **PASS**, sample, original disclosure, back navigation and focus restoration observed |
| Sarvam requests/clients/credits | **ZERO**; no live adapters, no key reads, no paid traffic or reservations |

Runtime verification exercised 11 startup scenarios: default/mock/local/sarvam, sarvam without a key, four conflicting profile combinations, an unknown profile, and a nonloopback local URL. Evidence: [runtime-verification.json](P0/runtime-verification.json).

Fresh source build evidence: [clean-source-build.json](P0/clean-source-build.json). The independently rebuilt JAR was byte-identical to the running artifact: **22,121,803 bytes**, SHA-256 `467f118597a553207a0edea543e6151bcb5a1a85d6186e0e495a640dfad52a06`. Dependency download caches were reused; build outputs and installed node modules were not copied. This is clean-source evidence rather than a Git clone, since this new repository has no initial commit.

## Commands executed

Inspection included Git status, repository/file searches, full document reads, concept image inspection, Java/Node/npm/Homebrew tool checks, package metadata verification and bounded port ownership checks. Build and verification commands were:

```sh
export JAVA_HOME="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew :server:test -x webBuild --console=plain
./gradlew :server:dependencies --write-locks --console=plain
./gradlew clean check bootJar --console=plain
./gradlew check bootJar --console=plain
node --test tools/provider-stub.test.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java"
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME"
"$JAVA_HOME/bin/java" -jar server/build/libs/twisted-diary.jar
```

Within `web/`: `npm install`, `npm ci --no-audit --no-fund`, `npm run typecheck`, `npm test -- --run`, `npm run build`, `npm run dev`, matching `playwright install chromium`, and `PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers" npm run test:e2e`. From root: `PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" node tools/capture-p0.mjs`. The temporary Vite server was stopped after its navigation and proxied health check passed. The final packaged app remains running for local review.

## Visual evidence

Inspected every final PNG below. These historical P0 screenshots use the internal Twisted Diary name; Days Retold was selected afterwards. Viewports were **390 × 844**, **768 × 1024** and **1440 × 900**; full-page captures include content below each viewport. They are browser emulation, not physical-device evidence. [browser-capture.json](P0/browser-capture.json) records routes, sizes and request assertions.

| Size | Today | Fictional reader |
| --- | --- | --- |
| Mobile | [mobile-today.png](P0/screenshots/mobile-today.png) | [mobile-sample.png](P0/screenshots/mobile-sample.png) |
| Tablet | [tablet-today.png](P0/screenshots/tablet-today.png) | [tablet-sample.png](P0/screenshots/tablet-sample.png) |
| Desktop | [desktop-today.png](P0/screenshots/desktop-today.png) | [desktop-sample.png](P0/screenshots/desktop-sample.png) |

The final screenshots show a warm paper surface, readable hierarchy, clear primary action, three labelled destinations, the original twilight illustration, clean prose, and honest missing-audio state. No horizontal overflow, clipped title, obscured prose or overlapping controls was observed. Source review corrections before capture included 16px interactive labels, removal of forced title breaks, full capability validation and return focus. No further visual defect required a post-capture UI change.

Supplementary manual verification in the in-app browser confirmed a real CSS viewport of 390 × 844 and focus returning to `sample-opener` after the source disclosure and Back. Its JPEG exports were removed during publication review because their capture geometry differed from the canonical Playwright PNGs above.

## Problems diagnosed and corrected

- First combined build failed because Gradle declared a nonexistent `web/public` directory as a mandatory input. Made it an optional file tree and added `tsconfig.json` to build inputs. Subsequent root and clean-source builds pass.
- macOS blocked sandboxed Chromium bootstrap. Local browser checks ran through approved elevated execution. The default headless shell then timed out on click stability/screenshot composition. Switched to the matching full Chromium with `--disable-gpu`; final navigation, screenshots and all four browser tests pass without forced clicks.
- A temporary Vite process encountered stale optimisation state during a parallel `npm ci`; a clean restart restored development navigation and the API proxy. No application change was needed.
- Rebuilding while an earlier process still had the JAR open caused its shutdown ZIP error. Stopped that old process, restarted the final JAR, reran packaged checks and documented stopping before rebuilding. The running final process is healthy.
- npm reports an unapproved optional `fsevents` install script and the JVM reports a class-data-sharing test warning. Neither caused a failure; no broad script approval or machine-wide setting change was introduced.

## Limits, risks and P1 readiness

**Ready for P1.** The build, application boundary, sample, UI foundation and zero-credit isolation are verified. Next is the optional world prompt, versioned Dexie stores, recoverable draft, explicit save and isolated sample workspace, following P1 only.

Not implemented or claimed: personal persistence, real Ollama/story requests, recording/transcription, translation UI, chapter acceptance, rollback, audio planner/cache/playback, live access controls, ledger or paid integrations. The schema and provider DTOs are prepared contracts, not proof of the later pipelines. Java and TypeScript mirrors must remain aligned as those phases add validation.

The audio manifest intentionally has no clips. Candidate voices, Pro account access, prices, actual codec and beta eligibility remain unverified. No narration or original audio was generated. No live-provider quality or timing claim is made.

No authorised HTTPS host was available. Public deployment, hosted mobile checks, physical phones, Safari, microphone permissions, Hindi rendering and screen-reader/200% zoom release checks remain untested or belong to later phases. The approved architecture's browser-origin data-loss and shared-profile risks remain relevant when P1 enables saving. Cold offline app startup is outside the approved build.

No P0 blocker remains. A repository commit is still the owner's choice. Suggested message: `feat: establish Twisted Diary P0 deployable foundation`.
