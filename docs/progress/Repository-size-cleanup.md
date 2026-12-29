# Days Retold · repository size cleanup

The owner asked to pause the large push, remove unnecessary files and retry. No transfer remained running when cleanup began. Remote main still pointed to `4dad1664995f88de87719c284ce0e9b6a5d852a4`; the large `29c1049` candidate had not been published.

## Reduced source

The source snapshot falls from **310.36 MiB to about 17.3 MiB**, a **94% reduction**. This compact report and its summaries add only a few kilobytes.

| Excluded from Git | Files | Size |
| --- | --- | --- |
| Generated screenshots, video/HTML galleries, raw browser output and event/social drafts | 1,296 | 216.12 MiB |
| Generated design sheets, iterations and duplicate illustration exports | 41 | 69.51 MiB |
| Superseded, unimported application illustrations | 3 | 7.41 MiB |
| Total | 1,340 | 293.04 MiB |

`.gitignore` prevents these artifacts from being added again. `git rm --cached` removed them from the index and retained every local copy. The local backup branch `backup/main-before-asset-cleanup` preserves the original unpublished candidate. The final commit replaces that candidate so its removed additions are excluded from the main branch being pushed. Merely adding a cleanup commit afterward would still upload the large earlier commit.

Source, tests, fictional fixtures, contracts, the required original concept, three current runtime illustrations, fonts/licences, all 23 approved matching sample WAVs, release metadata and the four source-of-truth documents remain versioned. Written phase reports and compact summaries remain. Historical screenshots and galleries are local evidence; [the policy](README.md) explains this.

Published history is retained. Earlier published artifacts can still exist in it, and the local backup retains the larger candidate. This reduces the current public tree and new upload; it does not prune all local Git storage.

## Fresh verification of the reduced checkout

| Check | Observed result |
| --- | --- |
| JUnit / MockMvc | 247 passed; zero failures, errors or skips |
| Vitest | 412 passed across 55 files |
| TypeScript, production frontend and combined JAR | Passed; build completed in 25 seconds |
| Provider-stub test | 1 passed |
| P8 packaging fixture suite | 10 passed |
| Chromium regression | 142 passed; zero unexpected, skipped or flaky |
| Packaged profiles, routes, health/capabilities and security | 13 passed |
| Paid-admission negative cases | 6 passed; zero paid clients or requests |
| Layout spot checks | 390 × 844 and 1440 × 1000; mobile sample and desktop welcome inspected; no sample overflow or page errors |
| Preservation | All 2,300 initially present files remain on disk |

The first build exposed an existing timing-sensitive deletion test: the article disappeared before the router finished updating the URL. `DiaryWeek.test.tsx` now waits for both final conditions together. All five targeted cases and the full suite passed afterward. No application runtime code changed. The five intentional edits concern ignore rules, documentation and that test wait. Two event-note files changed independently during the task; they were preserved locally and are excluded from the upload.

The rebuilt JAR is **byte-identical** to the pre-cleanup verified candidate: SHA-256 `7c2081ab1de1a62c40fa2da7e7199d2c421fed4c59cf60ad65acb5e812b4fec1`, 42,213,021 bytes (40.26 MiB). Its static bundle contains the three current illustrations and no documentation tree. Repository screenshots were never bundled in the app. Upstream font-licence whitespace, frontend chunk-size and Java compiler warnings remain nonblocking; licence text is retained.

[Verification aggregate](Repository-size-cleanup/verification.json), [packaged checks](Repository-size-cleanup/packaged-verification.json), [admission checks](Repository-size-cleanup/admission-verification.json) and [layout metadata](Repository-size-cleanup/layout-verification.json) are versioned. Full browser output and four fictional screenshots remain local and ignored.

## Commands and versions

Checks ran in `/private/tmp/days-retold-clean-upload-fkcsaaxx/source`, copied from the reduced tracked/nonignored files without prior build outputs or node modules. The environment was sanitised, existing dependency/browser caches were reused, and the keyless mock JAR used loopback port 18887.

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
npm test -- --run src/diary/DiaryWeek.test.tsx  # from web/, after correcting the wait
python3 tools/package-p8.test.py
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18887 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18888 --report /private/tmp/days-retold-clean-upload-fkcsaaxx/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18889 --report /private/tmp/days-retold-clean-upload-fkcsaaxx/admission-verification.json
```

Versions: Java 21.0.13.0.3, Gradle 9.8.2, Spring Boot 4.2.1, Node 26.12.1, npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1 and Chromium 161.0.8219.4.

This is source/upload cleanup, not a new feature phase. Processing checks use fictional fixtures or loopback stubs. Zero Sarvam credits were used; no real provider keys, private diaries or retained ledgers were read. Live models, physical microphones/devices, audible live narration and public deployment remain untested. Pro stays disabled. The reduced candidate is ready for the authorised ordinary push of main; no force push or published-history rewrite is needed.
