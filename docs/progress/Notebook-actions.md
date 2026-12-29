# Saved notebook actions and page navigation

29 December 2026 · Days Retold · local UI polish

The saved notebook groups Edit, Twist/Retwist and New entry beside the title. They remain transparent underlined secondary actions; the old actions below the prose are removed. Phone layouts wrap the header while retaining 44px targets. Saved retelling links remain below the original.

Previous/Next browse existing pages only. Next is disabled on the last page; its handler cannot create a blank page. New entry explicitly creates or reuses a blank draft. Staged writes flush before navigation, repeated creation clicks do not duplicate drafts, and temporary recordings still block page changes and explicit saving until finished or discarded. Draft autosave remains separate from committing an original. English/Hindi help matches the revised navigation.

TypeScript, all 412 frontend tests in 55 suites, production Vite, the combined `check bootJar` build and all 247 JUnit tests in 40 suites passed. Thirteen packaged profile/startup scenarios and six admission checks passed, including deep links, safe JSON errors, conflicting profiles and fail-closed paid configuration.

All 13 focused Chromium cases passed in `diary-pages.spec.ts` and `saved-entry.spec.ts`. These cover existing-page navigation, disabled last-page Next, explicit blank creation, draft reload and commit boundaries, source-preserving edit/cancel/failure, review without dispatch, Hindi labels, settings confirmation and responsive action placement. Twenty fictional screenshots were captured; the dedicated 320px and 1117px header captures were visually inspected. The full browser suite was not rerun. Recording safeguards used a simulated MediaRecorder; physical devices, Safari, actual audio and live model quality were not tested.

[Verification and versions](Notebook-actions/verification.json), [focused browser scope](Notebook-actions/browser-summary.json), [packaged checks](Notebook-actions/packaged.json), [admission checks](Notebook-actions/admission.json), [screenshots](Notebook-actions/gallery.md).

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/vitest/vitest.mjs run src/diary/DiaryPages.test.tsx src/player/recording/editor-recording.test.tsx
node node_modules/playwright/cli.js test diary-pages.spec.ts saved-entry.spec.ts --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19668 --report /private/tmp/days-retold-notebook-actions-01a2b834/packaged.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19669 --report /private/tmp/days-retold-notebook-actions-01a2b834/admission.json
```

Work ran in `/private/tmp/days-retold-notebook-actions-01a2b834/source` with separate HOME/caches and clean environments. Browser checks used the isolated mock JAR on loopback 19667 and blocked external or processing requests. No real key was accessed and no paid traffic or credits were used. Existing dependency compatibility and the Vite bundle-size advisory are unchanged. Ready for local UI review.

The transfer guard covers 6,689 public files, 67 retained private files and the shared root JAR. Only reviewed UI/tests/docs are transferred. Every reservation and the separate live server on 18657 remain intact. Only this thread’s mock preview on 19367 is refreshed; reload the current app tab. [Transfer](Notebook-actions/transfer.json), [preview](Notebook-actions/preview.json).
