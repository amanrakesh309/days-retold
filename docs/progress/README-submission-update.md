# Days Retold · README and submission documentation

The owner requested a detailed current README, a Checkpoint 5 review, then commit and push. The runtime baseline is public main at `914b2a8ec270ce80174d328d1ac3be89ec960038`. This pass changes documentation only and introduces no application phase or provider call.

## What changed

The root README now covers product intent, current screens and diary-to-book journey, source/JAR and Vite setup, exact prerequisites, profile behaviour, limits, consent and optional automatic transcription, service-specific language sets, the 22 catalogue-only Flash voice pairs, recorded live outcomes and unresolved quality issues, browser/server data boundaries, spending/access controls, architecture/API, verification, repository size, licences, troubleshooting and final-submission status.

The readiness checklist now identifies current published main and completed offline verification instead of presenting the older P6-only/default-branch and dirty-tree observations as current. Those original observations remain labelled historical. Internal storage/player READMEs were corrected where they still described the completed two-chapter sample and bundled speech as future or absent features.

Current source and approved Journal-Flow behaviour take precedence over those stale subordinate descriptions. The original two-language architecture scope was previously extended with owner authorisation; README coverage distinguishes those implemented service contracts from unverified live fluency. No source-of-truth behaviour, dependency, API, storage schema, security gate or runtime asset changed.

## Checkpoint 5 and video findings

Local event records and accessible project conversations supplied acknowledgements for Checkpoints 1–4, but no Checkpoint 5 link/completed record/receipt. Development phase P5, which implements book memory and acceptance, is a different milestone. The README marks event Checkpoint 5 unverified.

The owner answered **“no video locally”**. No final public video URL was supplied. The two earlier published checkpoint clips are identified as older saved-output/mock footage and do not replace the final demonstration. No final video or completion receipt is invented.

The [official final form](https://tally.so/r/GeLR4p) was inspected read-only on its first page. It states one submission by the team leader and **Dec 30, 12:00 AM IST**, and asks name, email and Solo/Team. No identity was entered, no option selected, and no Next or Submit action was used. The [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) confirms the midnight after Dec 29; the owner's earlier 23:59 IST cutoff remains the planning deadline. Later conditional questions were not inspected. Open Initiative remains the recommendation, consistent with Checkpoints 2–4; the final owner selection is not asserted.

## Fresh verification

| Check | Result |
| --- | --- |
| JUnit / MockMvc | 247 passed, zero failures/errors/skips |
| Vitest | 412 passed across 55 files |
| TypeScript, production frontend and combined JAR | Passed; build completed in 32 seconds |
| Provider stub / packaging fixtures | 1 / 10 passed |
| Chromium | 142 passed; no unexpected, skipped or flaky cases |
| Packaged routes/profiles/security | 13 passed |
| Paid-admission negatives | 6 passed; zero paid clients/requests |
| Credential-pattern scan | No findings in 937 current text files, 1,276 text blobs from all main-reachable history and 149 first-party packaged entries |

The verified JAR is byte-identical to the published runtime: **42,213,021 bytes**, SHA-256 `7c2081ab1de1a62c40fa2da7e7199d2c421fed4c59cf60ad65acb5e812b4fec1`. Final documentation checks passed: 37 local public-checkout links, six same-page anchors, 130 table rows and syntax for ten shell blocks. Code blocks were parsed, not used to run a paid operation. These text edits do not affect the artifact.

[Verification](README-submission-update/verification.json), [packaged checks](README-submission-update/packaged-verification.json), [admission](README-submission-update/admission-verification.json), [layout metadata](README-submission-update/layout-verification.json) and [scoped hygiene](README-submission-update/hygiene-verification.json) contain compact evidence. Screenshots and full browser output stay local and ignored under the repository policy.

Checks ran from `/private/tmp/days-retold-readme-7caupohp/source`, using a fresh public-source copy, sanitised environment, existing dependency/browser caches and a keyless loopback mock JAR on 18887. Commands:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
python3 tools/package-p8.test.py
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18887 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java java --port 18888 --report /private/tmp/days-retold-readme-7caupohp/packaged-verification.json
python3 tools/verify-p7-admission.py --java java --port 18889 --report /private/tmp/days-retold-readme-7caupohp/admission-verification.json
python3 /private/tmp/days-retold-readme-7caupohp/hygiene.py
```

Java 21.0.13.0.3, Gradle 9.8.2, Spring Boot 4.2.1, Node 26.12.1, npm 11.20.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, Playwright 1.66.1 and Chromium 161.0.8219.4 were used. Existing font-licence whitespace and nonblocking build warnings remain preserved.

## Limits and remaining work

These are offline application checks, not new live-model, voice-quality, microphone-fidelity, physical-device, hosted deployment or final-video observations. Real provider keys, private diaries and retained spending state were not read; Sarvam credits used were zero. The pattern scan excludes ignored private/runtime files, binary media and nested third-party JARs and is not a complete security certification.

The source/README can be committed and pushed as authorised. The final reviewed video URL, actual Checkpoint 5 instructions/receipt, final track/team confirmation and final form acknowledgement remain outstanding. No deployment, paid processing, external message, video publication or form submission is included in this task. Existing local event/social edits and ignored media remain untouched.
