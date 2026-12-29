# Diary columns, footer navigation and Retwist

29 December 2026 · Days Retold · local UI polish

Diary keeps the entry index on the left and selected original on the right from 850 CSS pixels, including the smaller desktop widths in the user’s screenshot. Previous/Next entry controls now share the bottom footer beside the chapter CTA. Narrow phones wrap the footer and stack the reading layout while preserving tap targets and readable prose.

An entry with a saved fantasy or comedy retelling for its current original revision shows Retwist. The label reacts to local changes and stays scoped to the current diary/entry. Retwist opens the existing review; it does not generate or replace anything automatically. Replacement confirmation, source protection, chapter history and return focus remain intact. The same label applies on the saved notebook page.

Offline TypeScript, all 412 frontend tests in 55 suites, production Vite and combined `check bootJar` passed. All 247 JUnit tests in 40 suites passed. Thirteen packaged checks and six admission checks passed. A pre-existing language-switch test now waits for the asynchronously persisted interface label; no settings implementation changed.

The initial automatic native-browser permission review timed out before launch. Following the user’s explicit retry/speed request, all three focused browser scenarios passed. They cover columns at 850/900/1024/1117/1440/1920px, footer alignment, phones/tablets at 320/390/430/768px, Retwist after a saved story, explicit replacement confirmation, Hindi labels, reload, unchanged originals and existing Diary return navigation. Eleven fictional screenshots were captured; the 1117px columns and Retwist screens were visually inspected. The full browser suite was not rerun; no broader current-build browser pass is claimed.

[Verification and versions](Diary-columns-retwist/verification.json), [browser scope](Diary-columns-retwist/browser-summary.json), [packaged checks](Diary-columns-retwist/packaged.json), [admission checks](Diary-columns-retwist/admission.json), [screenshots](Diary-columns-retwist/gallery.md).

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test diary-columns.spec.ts diary-desktop.spec.ts --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19658 --report /private/tmp/days-retold-columns-retwist-01a2b834/packaged-first.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19659 --report /private/tmp/days-retold-columns-retwist-01a2b834/admission-first.json
```

Work ran in `/private/tmp/days-retold-columns-retwist-01a2b834/source` with isolated HOME/caches and cleared environments. Tests used mock services on loopback 19657; the Retwist case creates one fixture story. No real key, paid traffic or credits were used. The original Vite bundle-size advisory remains. Physical devices, Safari, live quality and a full screen-reader audition were not tested. Ready for local UI review.

The guard covers 6,669 public files, 67 retained private files and the shared JAR. Only reviewed UI/tests/docs are transferred. All reservations and the separate live server on 18657 stay intact. Only this thread’s mock preview on 19367 is updated; refresh the current app tab. [Transfer](Diary-columns-retwist/transfer.json), [preview](Diary-columns-retwist/preview.json).
