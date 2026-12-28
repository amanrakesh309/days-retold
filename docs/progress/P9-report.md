# P9 — release-readiness review

Days Retold · Your days, another way.  
Run on **28 December 2026 UTC**, ahead of the plan's final-day target at the owner's request.

**GO for the local fictional demonstration. HOLD for unrestricted live/hosted release and Beta Testers evidence.** The [36-check review](P9/Release-checklist.md) records 13 local passes, 13 simulated passes, five partial conditions, two untested checks, two blocked checks and one deferred check. B01–B06 are reported separately. No new local product blocker was found. Hindi and fresh title/scene translation remain deferred, as requested.

## Candidate and changes

The release under test is the unchanged P8 JAR:

`1390aaba1abe59e666a698058f5797c010c5058130d227db36077bf9dc0221a7`

The fresh source build passed but has SHA-256 `1e03f9beeaf5da711cec7ad98baab12934ba1314eb3cca9507af030e76d64dc4`. Comparing every ZIP member found only a different ordering in `BOOT-INF/classpath.idx`; the classpath entries, application classes, all 27 static assets and dependency bytes match. [Build equivalence](P9/build-equivalence.json) records this rather than claiming byte-identical rebuilds. The fresh JAR is retained privately, while browser and packaged runtime checks use the pinned P8 release.

P9 adds only its report/checklists/evidence, a fictional signed-out browser verification tool and a private review ZIP. No Java, React, storage, API or provider behavior was changed. The README, P8 package, shared build outputs, application sources and other thread's documents were left untouched. All work was prepared in an isolated source/cache copy. See [final isolation evidence](P9/isolation-and-reservations.json).

Hash checks observed concurrent updates to `docs/Hackathon-Posts.md`, `docs/Hackathon-Checklist.md` and `docs/progress/Thirteenth-X-post.md`. Those newer versions were preserved. They are not rolled back to the initial P9 snapshot or included as P9 edits.

## Fresh verification

| Check | Observed result | Evidence |
| --- | --- | --- |
| Clean offline Gradle check/build | 213 JUnit/MockMvc, 322 Vitest in 36 files, type checks, one provider-stub test, production frontend and combined build pass | [Summary](P9/verification.json), [server cases](P9/server-checks.json) |
| Existing browser suite | 84 pass, zero skipped/flaky/unexpected | [All cases](P9/browser-regressions.json) |
| Pinned packaged runtime | 13 profile/startup/security scenarios pass | [Packaged](P9/packaged-verification.json) |
| Pinned admission | Six keyless startup admission scenarios pass; no paid client or request | [Admission](P9/admission-verification.json) |
| Packaging and closed-scope tests | 10 package tests and 12 fictional scope tests pass | [Verification](P9/verification.json) |
| Actual signed-out restricted app | English Plain/Directed/narrator change, saved Hindi and offline replay complete; personal save/reload and sample preservation pass | [Browser proof](P9/signed-out-browser.json) |
| Restricted responsive reader | 11 fictional captures, including 320/390/430/1440 px English/Hindi, no horizontal overflow or browser errors | [Screenshots and dimensions](P9/signed-out-browser.json) |
| Backup/source correspondence | All 2,249 VP9 frames decode, 1280×900, 89.96 seconds, no audio; P8 archive/video/JAR hashes match | [Recording verification](P9/recording-verification.json) |
| Selected privacy/hygiene checks | No forbidden marker in compiled static assets or five synthetic-run logs; no private runtime paths in JAR or tracked private file paths | [Hygiene](P9/hygiene.json) |

Actual toolchain: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1, Chromium 161.0.8219.4 (revision 1260) and Playwright FFmpeg build 1013.

## Required failure and concurrency gates

- **Cross-tab acceptance:** actual concurrent dialogs create exactly one immutable chapter after reload. Acceptance winning a held regeneration prevents replacement of accepted prose. Late audio/translation/story results cannot recreate removed data.
- **Stale mock tab and expired session:** the full MockMvc/loopback test logs in a fictional operator, submits a reviewed `mock` action to effective `sarvam`, receives MODE_CHANGED and observes zero extra stub calls. Expired/anonymous requests fail and tokens rotate. This is a synthetic session test, not a hosted redeployment claim.
- **Restart/volume loss:** temporary H2 tests retain completed and uncertain reservations across reopen, stop after missing/deleted/replaced storage, reject stale database/counter restoration and preserve independent allowances. No real spending database was opened, provisioned, resumed or reset by P9.
- **Signed-out sample:** the real keyless `sarvam` process is actually restricted, not a browser-injected capability substitute. Local A/B/C and Hindi passages complete, offline replay adds zero asset GETs, and every processing POST/external request is blocked and counted. Stored audio remains fixture/macOS speech. No live Pro or Flash claim follows.
- **Backup:** full decode and content hashes establish technical integrity and source identity. They do not establish owner listening, a physical second device or a spoken live demo. The original silent recording and approved WAV files remain unchanged.

## Limits and release decision

T01 requires an uncoached human save-to-hearing observation. T04/T05/T07 still need controlled live fidelity/quality. T19's current assets/log/path review is not a historical Git or hosted-log secret audit, and the candidate is not tied to a public release commit. T21/T24 still need actual devices and hosted HTTPS/Mac-off behavior. T29 has no current live scope, and T30's Hindi/title/scene checks remain deferred. B06 has no live Pro arms, verified access, billing or voices. These are open conditions, not passing tests.

The [public repository metadata](P9/public-repository-check.json) was available without authentication. Its public existence does not establish source correspondence or release readiness. The official [FAQ](https://www.sarvam.ai/year-end-hackathon/faq) and [event page](https://www.sarvam.ai/year-end-hackathon), checked read-only, still distinguish leaderboard updates from final submission instructions. Account notices and the actual final form were not accessed. See the [owner handoff](P9/Owner-actions.md) and [submission draft](P9/Submission-draft.md); no message or form was sent.

The recommendation is a restricted fictional demonstration until the open conditions are fixed or explicitly excluded from the submitted product. This report authorises neither a public deployment nor new paid work. No beta eligibility, live voice quality, hosted security or separate-device success is claimed.

## Setup corrections, warnings and reproducibility

The first npm invocation failed before web checks because user/global config pointed at the same empty file. Separate empty files fixed that. The first browser run had two API passes and 82 launch errors because cached Chromium 1255 did not match the pinned 1260 requirement; installing the matching binary in private P9 storage resolved the full suite. The signed-out probe initially expected Diary's article on the saved Today page; navigating through Diary corrected that harness assumption. An offscreen fixed skip link appeared in full-page captures while scrolled; normal viewport bounds proved it hidden, and capture now scrolls to the top. The optional scope-test copy initially lacked its public fictional manifest; restoring that file fixed setup. These were verification-environment/harness corrections, with no product code change.

Existing nonblocking notices remain: a 540.61 kB frontend chunk, deprecated test API, Java CDS and optional fsevents install-script notice. macOS browser/process checks needed approved execution outside the command sandbox; they still used only owned temporary processes, disposable profiles and fictional/loopback work. No approval-review rejection occurred.

Use an isolated source copy and empty configs; never replace another thread's build. The actual verification commands, with private cache paths omitted, were:

```sh
./gradlew --offline --no-daemon clean check bootJar --console=plain
python3 tools/package-p8.test.py
python3 tools/run-title-translation.test.py
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --port 18359 --report docs/progress/P9/packaged-verification.json
python3 tools/verify-p7-admission.py --java "$JAVA_HOME/bin/java" --port 18360 --report docs/progress/P9/admission-verification.json
```

After retaining the clean build separately, the frozen JAR was selected in that isolated tree for packaged runtime checks. Run the pinned JAR in mock on 18357 and keyless sarvam on 18358, then:

```sh
cd web
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18357 node node_modules/@playwright/test/cli.js test --reporter=json
cd ..
node tools/verify-p9-browser.mjs
```

The browser tool refuses a non-loopback/non-P9 origin or an authenticated/paid capability state. It uses normal UI writes and read-only database inspection. The release ZIP has an explicit member manifest and includes only the verified P8 payload plus selected P9 reports; runtime ledgers, credentials, raw logs and personal data are excluded. [Package verification — repository sidecar](P9/package-verification.json) records its exact hash and is deliberately outside the archive it hashes. Inside the ZIP, use the root `manifest.json` to verify payloads. Any final-day changes need affected checks rerun.

## Spending and handoff

Zero Sarvam credits were used. The anchor remains at sequence 45, **12,917,987 reserved subunits**, 20 operations; every reservation is retained. The unused translation scope remains cancelled and refuses restart before key entry. App reservations are not independently verified provider debits. The ledger's H2 files, prior operator secret and private browser data were not opened.

The local review app is on dedicated port 18357; the temporary restricted verification process is stopped at handoff. No other-thread process, source file, document, branch, index or commit was changed. No deployment, push, publication, feedback delivery or submission occurred. Next work is the [explicit owner handoff](P9/Owner-actions.md), including the deferred final language pass. Suggested commit message, when the owner reviews thread boundaries: `docs: record P9 release gates and verified local demo`.
