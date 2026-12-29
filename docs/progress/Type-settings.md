# Days Retold · Typography and Settings

Owner-authorised UI follow-up, 28 December 2026. Paid Hindi and title/scene testing remains paused.

## 1. Honest verdict

The preceding overhaul applied weight 600 widely to Georgia headings, labels, summaries and controls. Georgia's regular/bold face selection made many unrelated elements look equally heavy. This was a typography hierarchy problem. The fix uses regular serif headings and prose, a consistent medium system face for primary controls/labels, and bold for branding and intentional semantic emphasis. Synthetic font styling is disabled. No font downloads or dependency upgrades were added.

A real Settings page now collects existing diary information, processing access and local data controls. It is available through a labelled 44-pixel header control, including before diary setup and within the sample. The main navigation retains Today, Diary and My Book.

Evidence is source inspection plus a packaged mock build, automated checks, fictional-data browser captures at five widths and native 200% zoom. This is not physical-device, screen-reader, live-language or audible-quality verification.

## 2. What already works

The approved illustration/palette, saved-original versus retelling distinction, prominent Twist this and Add to my book, explicit sharing review, memory acceptance and matching-audio rules are retained. Originals, drafts, takes, chapters and audio still belong to the browser. Domain/storage code, contracts, paid adapters and spending rules were not changed.

## 3. Feature and navigation map

| Area | Decision | Result |
|---|---|---|
| Headings and reading | RESTYLE | Regular serif; hierarchy comes from size, spacing and colour |
| Form labels and primary buttons | RESTYLE | Consistent system face and deliberate medium weight |
| Disclosure summaries, dates and chapter contents | RESTYLE | Removed incidental semibold styling |
| Today / Diary / My Book | KEEP | Three destinations in the existing order |
| Settings | ADD UTILITY ROUTE | `/settings`; sample scope uses `?workspace=sample` |
| World | SHOW EXISTING VALUE | Current diary's world and its existing setup/review entry points; no new global preference store |
| Processing | CONSOLIDATE ACCESS | Actual capability/access state, with a link to the existing operator page; no content submission on mount or login navigation |
| Local data | MOVE CANONICAL HOME | Personal Clear and sample Reset are now in Settings, retaining confirmation, ID rotation and workspace isolation |
| Sample banner / privacy footer | SIMPLIFY | Contextual Settings links replace reset/clear controls in task screens |
| Operator return link | FIX CONTEXT | Returning to writing preserves the active sample or personal scope |

Story style/language stay attached to the reviewed request, and narrator selection stays with its reader. No nonfunctional preference controls, key-entry form, new authentication scheme, ledger controls or automatic processing was added.

## 4. Findings and changes

| ID | Finding | Change |
|---|---|---|
| TS01 | Georgia 600 spread emphasis across nearly every UI role. | Central text/control/brand weight tokens; regular serif titles/prose and consistent control typography across diary, book, reader, recording, translation and operator layouts. |
| TS02 | Reset and clear controls had no clear shared home. | Settings consolidates them with workspace labels and accurate local/provider deletion disclosures. Existing Dexie reset logic is reused. |
| TS03 | A new client route needs packaged deep-link support. | Added only `/settings` to the explicit MVC shell whitelist. Extended shell-route checks; unknown API/UI/auth errors still use safe JSON. |
| TS04 | An access-page return could leave the sample scope. | Reproduced the full navigation failure, then made Return to writing use the workspace path helper. The browser check now follows the full journey. |

No changes to the approved design originals, historical reports, retained live scopes, prior preview artifact or shared build are part of this change. During verification the other thread updated the saved-entry reference and UI document to make Done primary. That conflicts with this conversation’s earlier explicit instruction to make Twist this primary. This follow-up leaves the existing CTA hierarchy intact and does not overwrite the other thread’s updated documents, images or gallery. Resolving that separate CTA decision is deferred to its task.

## 5. Resulting journey

A writer can open Settings from any screen, review the current world and actual processing availability, manage operator access, or explicitly clear only the active diary. A sample visitor sees sample-labelled controls and can reset that copy without affecting the personal diary. Clear/reset remains behind a confirmation with keyboard focus and Escape support. Opening Settings preserves a saved draft and makes no processing POST.

The Settings page also remains useful when capability loading fails: local data controls and safe explanatory copy stay available without implying a signed-in session. Failure of local storage disables clearing rather than inventing a saved diary.

## 6. Shared UI rules

- Text: weight 400 in the existing local serif stack; headings use size and spacing for hierarchy.
- Primary controls/labels: weight 500 in the system sans stack, avoiding unsupported intermediate serif weights.
- Brand: explicit weight 700. Meaningful inline emphasis retains semantic markup.
- No synthetic font styling, external fonts, new colours or illustration changes.
- Settings trigger: labelled link, visible active state, 44 × 44 target; the three main destinations remain distinct.
- Processing state is derived from capabilities, with no API keys, balances or private provider identifiers exposed.
- Destructive actions are secondary outlined controls in Settings and use the existing explicit confirmation flow.

## 7. Verification and handover

Candidate SHA-256: `68fe8b0dc21099788caa2f5a60a8cb15e4be5b0a103ee238c79d91a58038e947`.

| Check | Result |
|---|---|
| JUnit / MockMvc | 238 pass, including explicit shell routes and unchanged JSON error/profile/provider boundaries |
| TypeScript / Vitest | Type check and 344 tests in 37 files pass; three Settings tests cover read-only capability loading, sample reset/cancel isolation and unavailable service details |
| Production + combined build | `./gradlew --offline --no-daemon check bootJar --console=plain` passes |
| Browser regressions | 86 pass, zero skipped/flaky/unexpected; final complete run recorded in [verification metadata](Type-settings/verification.json); includes Settings deep-link, draft preservation, access return, old clear/reset and cross-tab cases |
| Responsive review | 61 fictional-data captures at 320, 390, 430, 768 and 1440 px; no horizontal overflow in recorded states; [gallery](Type-settings/index.html) / [manifest](Type-settings/browser-capture.json) |
| Native zoom | Real Chromium 200% setting; Settings, data controls, confirmation and keyboard radio focus verified |
| Packaged profile/startup | [13 scenarios](Type-settings/packaged-verification.json), zero paid-provider requests. The older helper covers six original UI routes; the new Settings route is verified by MockMvc and a real packaged browser GET. |
| Live admission | [6 fictional cases](Type-settings/admission-verification.json), fail closed; no retained live ledger provisioned or modified |
| Isolation | [Per-file guard](Type-settings/isolation-verification.json); previous preview, shared build, frozen artifacts and all reservations preserved |

Commands used from the isolated copy `/private/tmp/days-retold-type-settings-01a2b834/source`:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
java -jar server/build/libs/twisted-diary.jar --server.address=127.0.0.1 --server.port=18517 --spring.profiles.active=mock
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18517 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18517 node tools/capture-type-settings.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18518 --report docs/progress/Type-settings/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18519 --report docs/progress/Type-settings/admission-verification.json
```

The actual runs used `env -i`, task-specific HOME/Gradle/npm configuration and the existing read-only Playwright browser cache. Installed versions remain Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8 and Playwright 1.66.1. Existing test assertions were retained and navigated through Settings where their controls moved. An unsupported test-query option was fixed during type checking. The access return issue was reproduced by a failing full-journey check before its path-helper correction.

A simulated capabilities 503 is explicitly labelled in the capture manifest. Story/translation requests in captures use fixed mock fixtures, not paid services; sample browsing uses local prepared content. Physical microphones, devices, screen-reader output, audible quality, live Hindi accuracy, translation quality and deployment remain untested in this follow-up. No claim about those deferred language issues is changed.

Preview: <http://type-settings-01a2b834.localhost:18517/settings>. It uses a new dedicated hostname and pinned mock JAR; the earlier preview and the other thread's server stay running. This separates browser storage and session cookies as well as processes. The main shared build and previous pinned artifacts are not replaced.

Zero Sarvam credits and zero paid requests. Every retained reservation and quality-stop marker stays retained. No publishing, push, deployment, submission or messages to others.
