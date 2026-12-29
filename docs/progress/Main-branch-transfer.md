# Days Retold · main branch transfer

This records the initial local transfer candidate. The owner subsequently requested a smaller upload; [repository size cleanup](Repository-size-cleanup.md) records the final candidate. Screenshot links in this historical report refer to local, ignored evidence.

The owner explicitly authorised moving the current branch's work to `main`, committing it and pushing it to GitHub. This report records fresh checks before that commit. It adds no application behaviour or new development phase.

## Preserved work

The starting branch was `feat/p7-live-readiness` at `e01f02ca4adaa31e3c8c5f74129d08ce9cc6c749`. Local and remote `main` both pointed to `4dad1664995f88de87719c284ce0e9b6a5d852a4`. A fresh fetch and `git rev-list --left-right --count origin/main...HEAD` established five incoming commits and no divergent main commits.

Local `main` was advanced to that existing descendant, then the working tree switched to `main`. The feature branch was retained. All **1,282** pre-existing modified or untracked files matched their SHA-256 hashes after the switch and again after verification. The source copy contained 2,285 public, nonignored files. No stashing, resetting, history rewriting or deletion of user files was needed.

Builds and browser checks used `/private/tmp/days-retold-main-transfer-3jcy70uy/source`. Existing dependency caches were reused; shared application build outputs, running applications, browser diaries and private runtime files were not used as test inputs. Only the task's isolated server processes were stopped.

## Fresh observed checks

| Check | Result |
| --- | --- |
| JUnit / MockMvc | 247 passed; zero failures, errors or skipped |
| Vitest | 412 passed across 55 files |
| TypeScript, production frontend, combined JAR | Passed from the fresh source copy |
| Loopback provider-stub test | 1 passed |
| Three launcher fixture suites | 12 + 17 + 17 passed; 46 total |
| Chromium regression | 142 passed; zero unexpected, flaky or skipped |
| Packaged routes, health, capabilities, security and profile startup | 13 passed |
| Paid-admission negative cases | 6 passed; zero paid client/request creation |
| Welcome and fictional sample layouts | Four captures inspected at 390 × 844 and 1440 × 1000; sample had no horizontal overflow, processing requests or page errors |
| Working-file preservation | All 1,282 initial changed files retained their hashes |
| Credential-pattern scan | No matches in 1,042 current public text files or 648 historical blobs introduced ahead of remote main |

The first browser attempt could not launch Chromium inside the execution sandbox. The complete suite was rerun with the required launch permission and passed. This was an execution restriction; no application code or tests were changed to make the rerun pass.

[Verification aggregate](Main-branch-transfer/verification.json), [packaged checks](Main-branch-transfer/packaged-verification.json), [admission checks](Main-branch-transfer/admission-verification.json), [layouts](Main-branch-transfer/layout-verification.json), [source scan](Main-branch-transfer/source-hygiene.json), [history scan](Main-branch-transfer/history-hygiene.json) and [transfer preservation](Main-branch-transfer/transfer-preservation.json) contain the scoped evidence. Screenshots are adjacent: [mobile welcome](Main-branch-transfer/mobile-welcome.png), [mobile sample](Main-branch-transfer/mobile-sample.png), [desktop welcome](Main-branch-transfer/desktop-welcome.png) and [desktop sample](Main-branch-transfer/desktop-sample.png).

## Commands and environment

Commands below ran in the isolated source copy with a sanitised environment, Java 21 selected, the existing `.gradle-user-home` / `.npm-cache` caches, and the installed Chromium cache at `web/.browsers`. The browser server was a keyless mock JAR bound to loopback port 18887.

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
python3 tools/run-days-retold.test.py
python3 tools/run-journal-flow.test.py
python3 tools/run-negation-finish.test.py
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18887 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18888 --report /private/tmp/days-retold-main-transfer-3jcy70uy/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18889 --report /private/tmp/days-retold-main-transfer-3jcy70uy/admission-verification.json
```

Versions: Java 21.0.13.0.3, Gradle 9.8.2, Spring Boot 4.2.1, Node 26.12.1, npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1 and Chromium 161.0.8219.4. The combined build completed in 31 seconds. Existing frontend chunk-size and Java deprecation/unchecked warnings were nonblocking. The staged whitespace check flags one existing upstream trailing space in each of four SIL font-licence copies; those third-party texts were preserved. The staged check passes with exactly those four licence files excluded.

Verified isolated JAR SHA-256: `7c2081ab1de1a62c40fa2da7e7199d2c421fed4c59cf60ad65acb5e812b4fec1` (42,213,021 bytes).

## Limits and readiness

These checks use fictional examples, mock processing, silent decoder fixtures and loopback stubs. **Zero Sarvam credits** were used, and no real API keys were read. Real model quality, account voice access, audible live narration, physical microphone/device behaviour, hosted HTTPS and deployment were not verified. Bulbul Pro remains disabled. Credential-pattern checks are scoped hygiene checks, not a complete security audit; ignored credential files were not read.

The public README retains its earlier P8 description. This Git transfer does not resolve the separate README, final-video, deployment, submission or live-quality work listed in [Final submission readiness](Final-Submission-Readiness.md). The source is ready for the owner's authorised commit and ordinary push to `main`; broader release claims remain bounded by those reports.
