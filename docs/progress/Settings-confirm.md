# Days Retold · Settings, How to use and confirmation polish

Local implementation and verification, 28 December 2026. Public name: **Days Retold — Your days, another way.**

[Isolated mock preview](http://settings-confirm-01a2b834.localhost:18567/settings) · [Before/after gallery](Settings-confirm/index.html) · [Build verification](Settings-confirm/build-verification.json) · [Preservation receipt](Settings-confirm/isolation-verification.json).

## 1. Result and evidence

Settings now follows the shared journal frame and offers two clearly labelled sections: **Settings** and **How to use**. The first holds the world and browser-data controls. The second explains writing, recording, retelling, My Book and privacy, with expandable **Service details** for model names, current availability and processing access. A **Services** contents link opens that section directly.

Edit/delete confirmations now match design sheets 16 and 17: a quiet centred heading and ornament, the affected date and chapter range, a separate **What stays** block, and an outlined Cancel beside the explicit action. Desktop uses a centred sheet; phones use a sheet at the bottom. Long content scrolls inside the body while both actions remain reachable.

“Demo” and model-version labels were removed from normal writing, story-review, source and playback surfaces. Short **Fictional example**, **Example translation** and sample labels remain where they distinguish prepared material from processing the writer's own words. Actual sharing destinations, credit warnings, unavailable states and deletion consequences remain at the action that needs them. The example-transcript notice still explicitly says that the session is not transcribing the recorded speech.

Observation includes the previous and updated packaged mock build in separate browser origins, manual Settings/guide/delete/edit-cancel checks, automated browser regression, fictional screenshots and native Chromium 200% zoom. There was no real-key access, live model call, physical microphone/device test, screen-reader-output verification, public deployment or paid traffic.

The four source-of-truth documents matched their previously read hashes. Approved reference sheets **16-Days-Retold-Corrections-and-Deletion-v2.png** and **17-Days-Retold-Privacy-and-Reset.png** were inspected. The original concept and the existing shared visual system were retained. No material behavior conflict was introduced; the user's request authorises moving technical presentation into guidance.

## 2. Preserved behavior

- Originals, staged edits, takes, translations, audio and chapters still use the existing browser-owned Dexie repository. No schema migration, server CRUD, provider adapter or ledger change was made.
- Correction/deletion guards still recalculate affected chapters and reject stale source, draft and book revisions. Cancellation preserves originals and accepted chapters; an edit review retains its edited draft.
- **Done** remains primary after saving. **New entry** and **Twist this** remain secondary. Fantasy acceptance and comedy separation are unchanged.
- Personal clearing and sample reset retain their existing scope, ID rotation and late-write protections. Each confirmation names the workspace that survives.
- World descriptions remain 500 characters; entries and excerpts remain 2,000; capture remains up to two minutes. Consent, part splitting, retries, provider identity checks and media matching were not altered.
- Model/provider values remain in contracts, stored provenance, request validation and cache identity. Removing a display label did not change dispatch, select a different provider or add a fallback.
- The public sample remains explicitly labelled and separate from personal data. Missing matching audio is still unavailable.

## 3. Screen and navigation map

| Surface | Verdict | Implemented home/change | Reason and trade-off |
|---|---|---|---|
| Settings world and browser data | KEEP | Illustrated desktop spread, responsive stacking and consistent section spacing | Keeps essential local controls easy to find |
| Usage instructions | RELOCATE | **How to use** section within Settings; linkable writing/recording/story/book/privacy sections | Guidance is available without repeating it across task screens |
| Processing status, model configuration and operator link | RELOCATE | Expandable **Service details**, reachable from the Services contents link or a direct guide URL | Technical detail is one deliberate step away; current availability stays explicit |
| Edit/delete confirmation | KEEP | Date, affected chapter range, removed material, surviving material and reachable action row | Longer consequences scroll instead of pushing actions beyond the viewport |
| Clear/reset confirmation | KEEP | Same confirmation system with a highlighted surviving workspace | Existing transaction and destructive-action boundaries remain unchanged |
| Story/source/playback labels | KEEP | Plain language, concise example/source labels and optional guide links | Honest provenance survives without model-version clutter |
| Primary navigation, Diary, My Book and readers | KEEP | Existing shared shell and destinations retained | This pass adds no fourth primary destination or new server route |

Guide state is in the URL: `/settings?tab=guide`. Sample links retain `workspace=sample`. Section fragments survive reload and move keyboard focus to the relevant heading or service summary. Help from a story opens separately, preserving the current reviewed excerpt or translated title/scene; the link announces that it opens a new tab.

## 4. Issues and fixes

| ID | Observed issue | Severity / effort | Fix and acceptance |
|---|---|---|---|
| SC-1 | Settings mixed diary controls with service/debug language, and had no usage guide | Medium / M | Settings/How to use sections, contents links and expandable current-session details. Default Settings contains no Demo/model-version label; model detail is visible when deliberately opened |
| SC-2 | Confirmation consequences were one dense paragraph, with small Cancel and content-dependent action placement | Medium / M | Separate affected chapters and What stays; larger peer actions; scrollable body. Actions fit phone, landscape and zoomed viewports |
| SC-3 | Main surfaces repeatedly exposed Demo, provider/version and fixture wording | Low / S | Plain action copy and short truthful example labels, with technical configuration in the guide. Preflight still identifies the actual cloud destination and possible debit |
| SC-4 | Cancelling an edit confirmation did not reliably restore focus to Save changes after asynchronous review preparation | Medium / S | Explicit save-button return ref and current-ref resolution on dismissal. The edited draft stays, originals/chapters do not change, and Save changes receives focus |

One-chapter warnings now use singular grammar and identify the previous chapter. Removing from chapter one accurately says the book will be empty. Dates use the locale formatter while preserving their ISO `dateTime` value. These are presentation changes around the existing guarded transaction.

## 5. Updated journeys

Settings: open the masthead Settings control, inspect the active world and local data scope, or switch to **How to use**. Choose a contents link to reach the relevant instructions. **Services** expands current service details and provides the existing **Manage processing access** route. Return to writing retains the local draft.

Correction: Edit an original, change the draft and choose **Save changes**. If chapters are affected, review the exact range and surviving content. **Cancel** returns to Save changes with the draft intact. **Save and remove chapters** uses the existing revision guard and local transaction.

Deletion: choose **Delete** on the selected original, review its date and dependent chapter range, then either cancel or explicitly confirm **Delete entry**. No entry is removed merely by opening the sheet. Clear/reset follows the same pattern and states which workspace remains untouched.

Story help: expand source/playback information or follow **How story creation works**. The guide opens in a separate tab, retaining the source workspace. The current story, selected translation and unsent reviewed words keep their place in the original tab.

## 6. UI rules and verification

The existing paper/ink/rust/forest/midnight tokens, regular serif headings, readable prose and system-sans controls are retained. Approved Quiet Book and City of Kites artwork support Settings without carrying labels or instructions. No image-generation request, asset replacement, external font, dependency upgrade or new animation was added.

Confirmations have unique accessible heading/description IDs, focus Cancel initially, trap keyboard focus, ignore dismissal while busy, lock background scrolling and restore the previous scroll setting. Their fixed header/action row surrounds one scrollable body. Phone safe-area padding and 44px-plus actions remain in place. The memory review uses its own established sheet and is not restyled by these confirmation selectors.

Final JAR SHA-256: `64691c166b6d5d407b595be994754dcdaa561ea912e673ddc2946387ae829443`.

| Check | Observed result | Evidence |
|---|---|---|
| JUnit / MockMvc | 239 tests; zero failures, errors or skips | [build verification](Settings-confirm/build-verification.json) |
| TypeScript / Vitest / frontend and combined builds | Pass; 358 tests in 41 files; zero failures or unhandled errors | [build verification](Settings-confirm/build-verification.json) |
| Packaged Chromium regression | 96 passed; zero failures, flakes or skips | [browser results](Settings-confirm/browser-tests.json) |
| Packaged profiles, routes and security admission | 13 scenarios pass, including deep links, safe JSON, conflicting/unknown profiles and missing live configuration | [runtime checks](Settings-confirm/packaged-verification.json) |
| Synthetic live admission | 6 fail-closed cases; zero provider POSTs; no real ledger provisioning | [admission checks](Settings-confirm/admission-verification.json) |
| Responsive evidence | 40 final captures at 320, 390, 430, 768, 1024, 1440 and 1920px, plus three native-zoom captures; eight baseline captures | [gallery](Settings-confirm/index.html), [capture metrics](Settings-confirm/after/captures.json) |
| Short-window confirmation | 320×568, 390×844, 430×932, 768×900, 844×390 and 1440×900: actions in viewport, focus loop/Escape/return and unchanged originals/chapters | [browser results](Settings-confirm/browser-tests.json) |
| Native browser zoom | 200%; 1280→640 CSS px and ratio 1→2; What stays scrolled fully into view, both confirmation actions reachable, no horizontal overflow | [zoom evidence](Settings-confirm/zoom/verification.json) |
| Guide continuity | Draft preserved through guide/reload/return; sample guide retains scope; reader help preserves translated title/scene in its original tab | [browser results](Settings-confirm/browser-tests.json) |
| Unavailable service | Settings local controls stay available; guide safely explains the missing service details | [captures](Settings-confirm/after/captures.json) |
| Host isolation | Dedicated localhost subdomain; host-only preview cookie; eight synthetic other-host session cookies unchanged | [host proof](Settings-confirm/preview-host-proof.json) |
| Served artifact | Root HTML equals the pinned JAR's packaged `index.html` | [build verification](Settings-confirm/build-verification.json) |

Versions: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8 and Playwright 1.66.1. Lockfiles and dependency versions are unchanged.

Commands ran from `/private/tmp/days-retold-settings-confirm-01a2b834/source`, under a sanitised environment with a task HOME and private offline caches:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18567 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18557 CAPTURE_STAGE=before node tools/capture-settings-confirm.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18567 node tools/capture-settings-confirm.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18567 node tools/verify-settings-confirm-zoom.mjs
node tools/check-settings-confirm-host.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18568 --report docs/progress/Settings-confirm/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18569 --report docs/progress/Settings-confirm/admission-verification.json
```

The browser run exposed and verified the edit-cancel focus correction. Copy assertions were updated for the authorised wording changes. A unit deep-link check exposed the nonvisual test environment's missing scroll method; the section focus path now tolerates that environment. The screenshot tool was made to wait for the asynchronous confirmation before reading layout. The final build and regression are clean; the final screenshot pass completed with zero processing POSTs and all confirmations cancelled.

Limits: browser sizes simulate devices, and keyboard/focus checks do not establish screen-reader conformance. Recording/model/translation quality was not re-approved live. Existing PNG sizes and the production bundle size warning remain outside this UI pass. No push, publish, submission, message or deployment was performed.

## 7. Preservation and readiness

Implementation, dependencies, builds and tests used an isolated source copy. Only the explicitly changed/new UI, tests, tools and evidence are transferred after checking target hashes. The [preservation receipt](Settings-confirm/isolation-verification.json) records unrelated public files and **25 retained private guards**, including all three H2 ledger files, frozen review artifacts and earlier preview JARs/metadata. The shared server build is preserved. No other-thread process, owner tab, ledger reservation or closed live scope was modified.

The preview runs from `runtime/settings-confirm-preview` on its own host/port with a private JAR and metadata. Previous previews and the other thread's server retain their existing artifacts. Settings and confirmation polish are ready for review. The deferred Hindi/title/scene live checks remain a separate task under the existing stops, reservations and spending controls; **zero credits were used in this pass**.
