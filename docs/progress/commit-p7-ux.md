# P7 and diary UX · Combined source verification

The guarded live-processing implementation, reviewed story memory and completed diary/composer/reader polish are committed together as **`7adceb35c97fe84e31a70b7deefe13c02c74701b`** on **`feat/p7-live-readiness`**. The source commit was verified on origin before this documentation checkpoint. Full P7 live quality and release readiness remain incomplete.

## Fresh checks

| Check on the combined source | Observed result |
| --- | --- |
| Clean isolated Gradle `check bootJar` | Passed with existing dependency caches and Gradle/npm offline |
| Java / MockMvc | **178 passed**, zero failures/errors/skips |
| Frontend | **297 Vitest passed** in 35 files; TypeScript and Vite production build passed |
| Full Chromium suite | **82 passed**, zero failed/flaky/skipped, **56.69 seconds**, one worker |
| Packaged security/runtime | **13 scenarios passed** |
| Packaged P7 admission | **6 scenarios passed** |
| Python launchers and budget tools | **132 tests passed** across 12 suites, with fictional credentials/ledgers and mocked child/network processes |
| Paid requests issued by this verification | **0** |

Verified JAR: **36,300,609 bytes**, SHA-256 **`e8e37232dba2d44e51cb6e76af965e740dd0ed35df0dd047cba73ad4223fafef`**, matching the reader-polish artifact. All **123 implementation/required-manifest paths** matched the fresh isolated copy. Existing private runtime, budget data, running apps and owner browser profiles were not changed. The disposable build copy and test servers were removed/stopped.

Evidence: [build](commit-p7-ux/build.json), [browser](commit-p7-ux/browser.json), [runtime](commit-p7-ux/runtime.json), [admission](commit-p7-ux/admission.json), [Python tests](commit-p7-ux/python-tests.json), [combined verification](commit-p7-ux/verification.json).

The build itself passed on its first run. The private report parser initially missed ANSI-decorated Vitest counts; stripping those formatting codes recovered the recorded passing result without repeating the build. Existing bundle-size/deprecation/JVM notices remain nonfatal. Dependencies were not changed. Java **21.0.13.0.3**, Boot **4.2.1**, Gradle **9.8.2**, Node **26.12.1**, npm **11.20.0**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2** and Playwright **1.66.1** were exercised.

## Scope and limits

Implementation includes explicit private live sessions, preserved spending/operation ceilings, safe provider failures, reviewed named details and physical fantasy-place guidance, local translation edits, bounded one-use launchers, and diary/recording/reader usability improvements. Example approvals remain disabled. No historical scope is reusable, and publishing documentation does not authorise paid traffic.

The [P7 report](P7-report.md), [physical-place evidence](P7/blue-door-place-fix.md), and [UX A](UX-A-report.md), [UX B](UX-B-report.md), [UX C](UX-C-report.md) reports retain their own artifact and observation scopes. Historical budget and live-server statements are snapshots. This commit check did not inspect or change an operational live grant or provider credentials. Mock/intercepted responses, virtual recording and CSS viewports do not establish actual model quality, physical microphone/phone behavior or hosted operation.

Current remaining work is controlled live continuity/language quality, Pro access/pricing/voices and B06, authorised hosted HTTPS/device/Mac-off observations, a fresh-tester walkthrough and a freeze decision. Narration remains disabled. Independent restricted demo preparation can continue with these limits explicit.

Publication includes source, tests, example configuration, fictional manifests, P7/UX verification and the already-public fictional Checkpoint 2 evidence needed by report links. Runtime, real environment/key/ledger files, social drafts, unrelated checkpoint drafts, design explorations and separate leaderboard/checklist edits remain local. No public deployment, submission, feedback message or additional paid call is part of this commit/push task.

Reproduce with Java 21 and the existing caches:

```sh
./gradlew --offline clean check bootJar --console=plain
```

Start a separate keyless mock JAR on loopback, then run `npm run test:e2e -- --workers=1` from `web` with `PLAYWRIGHT_BASE_URL` and `PLAYWRIGHT_BROWSERS_PATH` pointing to that isolated setup. The packaged verifiers used ports **18097/18098**, and browser tests used **18099**. No existing live app was a test target.
