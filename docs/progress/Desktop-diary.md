# Days Retold · Diary illustrations and website polish

Owner-authorised follow-up, 28 December 2026. Scope: the approved Diary reference and desktop/tablet presentation. Live Hindi and title/scene verification remains deferred.

## 1. Honest verdict

The implemented Diary had lost much of reference sheet 06's illustrated-book treatment: retellings were small text links, the date index and original formed a plain bordered panel, and the introduction and Write today occupied separate rows. This was a presentation gap. The [desktop baseline](Desktop-diary/before/1440-diary-before.png) records the actual packaged mock app, rather than treating the generated reference as an implemented screen.

The revised Diary uses the approved Blue Door and kite-city artwork as decorative retelling thumbnails, a landscape flourish, subtle page edges and a book gutter. A quiet-book illustration accompanies the empty Diary. The website frame has a more compact header and a wider Diary spread, while Today keeps its readable writing column. The tablet header gives navigation its own row instead of squeezing it beside branding.

Evidence covers fictional first-use and returning journeys in packaged Chromium, including missing illustrations and native zoom. This is a scoped visual and interaction refinement, not an exhaustive product audit or physical-device/conformance assessment.

## 2. What already works

The three destinations, small branding, Settings page, ordinary writing and separate originals/retellings remain. Done is still primary after saving, with New entry and Twist this secondary. World descriptions remain capped at 500 Unicode code points; entries and story excerpts at 2,000; recording at two minutes. Provider adapters, contracts, storage transactions, spending authority and language instructions are unchanged.

The approved illustrations are reused without modifying their files or the design gallery. Functional text and controls remain real HTML. Artwork is decorative and does not claim to depict a writer's actual memory.

## 3. Feature and navigation map

| Surface or feature | Verdict | Result |
|---|---|---|
| Diary | KEEP | Illustrated index and original on one spread; stack into one column at narrower widths |
| Saved retelling links | RELOCATE | Illustrated rows immediately after the original, followed by a quieter Twist this link |
| Write today | KEEP | Prominent contextual action beside the desktop introduction, full width on phones |
| Empty Diary | KEEP | Existing writing entry point with approved quiet-book artwork |
| Today / saved entry | KEEP | Existing action hierarchy and writing width; shared header refinement |
| Welcome / world / My Book / reader / Settings | KEEP | Existing routes and behavior; inspected representative desktop layouts with the refined shared frame |

## 4. Findings ranked by impact

| ID | Severity / effort | Evidence and correction | Acceptance |
|---|---|---|---|
| DD01 | Medium / S | `web/src/diary/Diary.tsx`, `EntryRetellings.tsx`: reference 06's illustrated hierarchy was missing from the baseline. Reuse the approved bundled artwork; put readable titles beside thumbnails; add a restrained landscape and page edge. | Originals and retellings remain readable, selectable and independently reachable with or without images. |
| DD02 | Medium / S | `web/src/styles.css`, `web/src/diary/diary.css`: the desktop introduction spread across rows, while shared writing-column rules could constrain Diary. Separate the full-width Diary rule from responsive gutters, tighten the shared header, and stack tablet navigation. | No horizontal overflow; narrow index beside a readable original on desktop; phone gutters and navigation remain usable. |
| DD03 | Medium / S | `web/src/diary/StoryFlow.tsx`: the new journey check reproduced Back to diary focusing Twist this after opening a saved retelling. Carry a whitelisted originating link through the reader and wait for its local-query row before restoring focus and scroll. | Opening either saved style and returning focuses that same link; entry selection and Cancel edit preserve the original. |
| DD04 | Low / S | Aborted-PNG screenshots showed broken-image icons. Thumbnails now use a small book/diary symbol when unavailable; purely decorative art disappears within its reserved space. | Missing art leaves all source text, titles, links and controls usable, with no broken-image symbol or layout shift. |

Retelling rows also filter by the active diary and entry while local queries refresh, and use a stable fantasy-before-comedy order. This is a defensive presentation guard; no observed private-content exposure is claimed.

## 5. Resulting journey

A returning writer opens Diary, selects a dated original and reads it on the right-hand page. Saved retellings appear as illustrated rows directly below the original. Opening one and returning restores the originating link. Twist this stays available beneath saved versions; Write today remains the prominent page-level action.

On a first visit, the empty Diary explains when an entry appears and offers the existing writing route. On smaller screens the date index and original stack, with the index retaining its own scroll area. Editing, cancelling, source selection and generated-story review keep their existing local persistence rules. Saving on Today still ends with Done as the primary action.

## 6. Shared UI rules

- Website frame: maximum 1,200px; compact header; the writing column remains 760px.
- Diary: full available width, a roughly 27% date index, restrained page/gutter shadows and original prose bounded near 65 characters per line. Single-column Diary at 960px and below.
- Navigation: a separate header row at 601–900px; existing labelled bottom destinations on phones.
- Typography: existing regular serif reading/headings and medium system controls, with the small 24/22/20px brand hierarchy retained.
- Retellings: stable fantasy/comedy order, readable titles, fixed-size decorative thumbnails, keyboard focus and at least 44px targets.
- Images: approved bundled assets only; dimensions reserve space; below-fold art loads lazily; failed artwork uses a quiet fallback. No external fonts, runtime image generation or new dependencies.

## 7. Verification and handover

Final candidate SHA-256: `9e59f4fa8690874b556faff029b4e22536b133956ad57035ab557743a0d82a40`.

| Check | Observed result |
|---|---|
| JUnit / MockMvc | 239 pass, no failures or skips |
| Frontend | Type check, 355 Vitest tests in 40 files and production build pass |
| Combined application | Packaged Spring JAR builds; served HTML matches the pinned artifact |
| Browser regression | [89 pass, zero failures/flakes/skips](Desktop-diary/browser-tests.json), including the reproduced saved-retelling focus failure, original selection, image failure and Cancel edit |
| Visual review | [34 final captures](Desktop-diary/index.html) at 320/390/430/768/1024/1280/1440/1920px, reduced motion and native 200% zoom; five baseline screenshots retained under `before/` |
| Runtime boundaries | [13 packaged cases](Desktop-diary/packaged-verification.json) and [6 fictional admission cases](Desktop-diary/admission-verification.json) pass; no paid clients or retained ledger provisioning |
| Preview isolation | [Five other-host fictional session cookies preserved](Desktop-diary/preview-host-proof.json), separate host-only preview cookie; owner cookies not inspected or changed |
| Other-thread preservation | [Targeted-copy guard](Desktop-diary/isolation-verification.json), unchanged shared build, approved art, previous previews, frozen artifacts and all 19 retained private/ledger guards |

Commands ran from `/private/tmp/days-retold-desktop-01a2b834/source`:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18537 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18537 node tools/capture-desktop-diary.mjs
node tools/check-desktop-diary-host.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18538 --report docs/progress/Desktop-diary/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18539 --report docs/progress/Desktop-diary/admission-verification.json
```

Actual commands used `env -i`, task-specific HOME/Gradle/npm caches and the existing read-only Chromium cache. The first offline install lacked a cached package; the task's cache was seeded from the preceding isolated build, without changing dependencies or contacting a registry. [Build evidence](Desktop-diary/build-verification.json) records the installed versions. Browser captures use Chromium 161.0.8219.4 with Playwright 1.66.1. Full-page captures scroll through lazy artwork before returning to the top; native zoom captures show the real viewport and keyboard focus.

Verification identified and corrected the saved-retelling return-focus failure, a desktop width-rule conflict, responsive gutter specificity and missing-art icons. No test expectations were removed. The new browser journey uses the existing real local save/review paths with fictional entries and two fixed mock story responses. The missing-PNG state is explicitly simulated. All capture profiles are disposable. Physical devices, screen-reader output, live speech/language quality and deployment remain unverified; the deferred language quality stops are unchanged.

Preview: [Days Retold Diary](http://diary-desktop-01a2b834.localhost:18537/diary), served in mock mode from `runtime/desktop-diary-preview/twisted-diary-ui.jar`. Only this task's preview process was restarted during verification. Other threads' processes and tabs were not operated. All retained reservations remain retained. Zero paid requests and zero Sarvam credits. No publishing, push, deployment or messages to others.
