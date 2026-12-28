# Latest source publication verification

Verified 28 December 2026 UTC for the pending story/Hindi fixes, P8 demonstration materials and P9 release review. This task made **zero paid requests** and used **zero Sarvam credits**. No live launcher was started, and this task did not read or change existing spending records, approvals or real keys.

A fresh isolated source copy passed `./gradlew --offline clean check bootJar --console=plain`, with cached dependencies and a sanitized environment. Its JAR SHA-256 is `ffab9bfe697d67ac1058e923de240139143dab7a5e177649699260c9a35afe6a`, matching the UX-H candidate. The selected source and historical report bytes matched the isolated snapshot before staging.

| Verification | Observed result | Evidence |
| --- | --- | --- |
| JUnit / MockMvc | 218 passed; zero failures, errors or skipped | [Build](commit-latest/build.json) |
| Vitest, TypeScript and frontend production build | 322 tests passed; type check and build passed | Build |
| Provider stub and combined JAR | Passed | Build |
| Packaged browser flows | 84 passed; zero skipped, flaky or unexpected | [Browser](commit-latest/browser.json) |
| Packaged profiles, routes and safe errors | 13 scenarios passed | [Packaged application](commit-latest/packaged.json) |
| Live-access rejection | Six scenarios passed; no paid client or request | [Admission](commit-latest/admission.json) |
| Python fixture tools | 222 tests across 20 suites passed; zero failures, errors or skipped | [Python](commit-latest/python.json) |
| Public-file syntax and dependencies | JSON parsed, changed JavaScript tools parsed, repository links resolved | [Publication checks](commit-latest/publication.json) |

Commands used for the additional checks, from the isolated source tree unless otherwise stated:

```sh
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --port 18307 --report <verification-output>
python3 tools/verify-p7-admission.py --java "$JAVA_HOME/bin/java" --port 18308 --report <verification-output>
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18309 npm run test:e2e -- --workers=1 --reporter=json
python3 -B tools/<suite>.test.py
node --check tools/<changed-tool>.mjs
```

The packaged browser app used mock processing and disposable Chromium profiles. Startup/admission checks used fictional credentials and temporary inputs. The Python suites used their normal test semantics with live key/session variables removed; all 45 Python source files matched their hashes before and after the run. The disposable application processes were stopped afterward. The fresh browser run captured no screenshots and did not verify audible quality or physical devices.

Observed tools include Java 21.0.13.0.3, Node 26.12.1, npm 11.20.0 and Python 3.15.2. The existing 540.61 kB frontend chunk warning and deprecated test-API/CDS notices were nonblocking. Chromium ran outside the macOS command sandbox; the app still used fictional mock inputs and no live provider configuration.

The publication review found no credential values, provider account balances, owner diary content, public symlinks or private runtime artifacts in the selected materials. Screenshot metadata identifies fictional fixtures; this review did not visually reinspect every historical image. Repository Markdown links resolved; five START-HERE links intentionally target extracted archive roots, and external links were not fetched. Intentional two-space Markdown line breaks are retained, while other staged whitespace checks pass.

The [P8 report](P8-report.md) and [P9 report](P9-report.md) describe their older frozen demonstration artifact. They remain historical evidence. This fresh verification does not establish live Hindi wording, current provider HTTP acceptance, Pro narration, physical-device behavior, hosted HTTPS or Mac-off operation. See [UX-H](UX-H-language-final.md) for the latest candidate's pending live checks and [P9 owner actions](P9/Owner-actions.md) for release holds.

Publication includes related application changes, fictional evidence, guarded tools, P8 materials and P9 review. Existing social, design, leaderboard and checkpoint drafts, plus the associated plan/repository-rule edits, remain local. Private JARs, ZIPs, recordings, runtime scopes and ledgers remain excluded from Git.
