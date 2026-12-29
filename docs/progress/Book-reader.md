# Days Retold · My Book and story reader polish

Owner-authorised follow-up, 28 December 2026. Scope: My Book, fantasy previews, accepted chapters and the paper comedy reader, using the selected desktop/mobile references in `docs/design`.

## 1. Honest verdict

The baseline My Book repeated a latest-chapter disclosure before its chapter list, and accepted chapters used the same tall, centred opening as previews. The chapter reader also lacked a bottom route back to contents and an inspectable historical memory snapshot. These were presentation and navigation gaps against references 13 and 14, not failures of acceptance or persistence.

The update keeps the illustrated cover and ruled contents, makes the list easier to scan, distinguishes accepted chapters from previews, and gives narration/translation a consistent compact treatment. [Eleven baseline captures](Book-reader/before/manifest.json) record the actual preceding mock build. References 08/09/10/13/14 guide the visual treatment; they do not establish live service or device behavior.

## 2. What already works

Originals, accepted chapters, optional comedy, review before acceptance, translated titles and matching-audio checks remain. Fantasy previews retain Add to my book immediately after the prose. Audio unavailable stays a quiet disclosure; an unavailable clip never receives substitute speech. The same small brand, regular serif reading text, medium system controls and existing settings/navigation remain.

No provider adapter, API payload, storage transaction, ledger authority, generation instruction or source illustration was changed. The prior 500-character world, 2,000-character entry/excerpt and two-minute recording limits remain in place. Deferred live Hindi/title/scene issues remain deferred.

## 3. Feature and navigation map

| Surface or feature | Verdict | Result |
|---|---|---|
| My Book contents | KEEP | Illustrated identity, numbered accepted chapters, actual acceptance dates, brief excerpts and a centred Open Diary action |
| Latest-chapter disclosure | RELOCATE | Today remains its existing canonical home; My Book shows the latest chapter directly in the contents and cover recap |
| Empty book | KEEP | Approved closed-book artwork, a clear explanation and existing Diary/sample entry points |
| Fantasy preview | KEEP | Twilight artwork, centred opening and prominent explicit acceptance action |
| Accepted chapter | KEEP | Shorter banner, book identity and chapter badge, left-aligned title, selected chapter's approved memory and bottom navigation |
| Saved memory | KEEP | Shared read-only disclosure, using latest memory on contents and historical memory in the selected chapter |
| Comedy | KEEP | Paper reader and small ornament; no book-acceptance action |
| Narration / translation | KEEP | Existing controls and safeguards in a compact responsive layout; no processing on selection or mount |

## 4. Findings and corrections

| ID | Severity / effort | Evidence and correction | Acceptance |
|---|---|---|---|
| BR01 | Medium / S | `Book.tsx`, `book-page.css`: duplicate latest-chapter area, weak contents scanning and left-positioned primary action in the baseline. Keep one overview recap, show clearly labelled Added dates from `acceptedAt`, and centre the Diary action. | Chapter ordering follows acceptance number; dates do not pretend to be original-entry dates; original/reviewed source words stay private. |
| BR02 | Medium / S | `FantasyReader.tsx`, `reader-layout.css`: chapter and preview openings were visually interchangeable. Use a shorter chapter banner, book identity, chapter badge and left-aligned reading title; retain the illustrated preview treatment. | Accepted and unaccepted states remain explicit at desktop/phone widths, with readable English and Hindi text. |
| BR03 | Medium / S | `Book.tsx`: only the top reader link returned to My Book. Add Back to contents beside previous/next navigation and restore the originating chapter row and scroll position. | Both return routes focus the correct contents link, including after navigating to another chapter. |
| BR04 | Medium / S | `BookMemory.tsx`: reference 14's memory disclosure was absent from the accepted reader. Reuse the stored selected chapter snapshot, rather than latest history. | Chapter 1 displays its own recap/thread; Chapter 2 displays its own. No memory edit or acceptance occurs while browsing. |
| BR05 | Low / S | Small-screen baseline audio controls occupied separate rows with excess space. Group the narrator and Listen, keep delivery options labelled, and preserve visible status/error/credit information. Add stable illustration fallbacks. | Controls remain usable at 320px and zoom; missing art leaves navigation and prose intact. |

The dates are formatted from real acceptance timestamps, with invalid legacy dates omitted safely. Stored prose and titles are not shortened; only contents excerpts use their existing visual line clamp.

## 5. Resulting journey

A reader opens My Book, chooses an accepted chapter, reads or opens its saved translation, and can inspect what the book remembered at that point. Previous/next chapter navigation preserves book scope. Back to contents and the top return link restore the appropriate chapter row. Browsing the prepared sample makes no provider request.

A writer still opens an unaccepted fantasy preview through the reviewed story flow. Add to my book remains explicit and opens the existing memory review; Cancel preserves the preview and book. Comedy remains a standalone retelling. The translation editor and narrator sheet retain their existing cancellation, focus and data guards.

## 6. Shared UI rules

- My Book uses its existing readable contents width, a portrait illustration, regular 34–44px title, restrained metadata and ruled chapter rows. Phone layouts stack the cover and acceptance dates.
- Fantasy previews keep a larger illustrated opening; accepted chapters use a 200–260px desktop banner and 180px phone banner. The fallback reserves the same space.
- Reading uses the existing serif stack, 20–21px prose and extra Hindi line height. Main control text stays at least 16px, with existing 44px minimum targets.
- Narration uses a quiet bordered tray. On small screens, narrator and playback share a row; delivery and live status remain labelled and readable. Unavailable narration keeps its compact disclosure treatment.
- Translation and memory are secondary to reading and acceptance. The translation editor suppresses unrelated chapter-memory content while editing.
- Artwork is bundled and reused. Failed cover/empty-book images use a book symbol; the reader retains a dark backing with functional return controls. No external fonts, image generation or dependencies were added.

## 7. Verification and handover

Final candidate SHA-256: `3219be23ec50cb3704035112738ea7dbba43359485ea90d0e1634af8f7ff5fc2`.

| Check | Observed result |
|---|---|
| JUnit / MockMvc | 239 pass, no failures/skips |
| Frontend / build | Type check, 355 Vitest tests in 40 files, production frontend and combined Spring JAR pass |
| Browser regression | [91 pass, zero failures/flakes/skips](Book-reader/browser-tests.json). New cases cover historical chapter memory, both contents return paths, saved Hindi title/scene, missing artwork and sample/personal isolation. |
| Layout and keyboard | [49 final captures](Book-reader/index.html) at 320/390/430/768/1024/1280/1440/1920px, reduced motion and native 200% zoom. Eleven baseline screenshots retained under `before/`. |
| Packaged boundaries | [13 runtime cases](Book-reader/packaged-verification.json) and [6 fictional admission cases](Book-reader/admission-verification.json) pass, including deep links, unknown APIs, profile conflicts and missing live configuration. No paid clients or retained ledger provisioning. |
| Preview isolation | [Six other-host fictional session cookies preserved](Book-reader/preview-host-proof.json), separate host-only preview cookie; owner cookies neither inspected nor changed. |
| Workspace isolation | [Targeted-copy receipt](Book-reader/isolation-verification.json), unchanged shared build, approved art, previous previews, frozen artifacts and all 21 retained private/ledger guards. |

Commands ran from `/private/tmp/days-retold-book-reader-01a2b834/source`:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18547 node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18547 node tools/capture-book-reader.mjs
node tools/check-book-reader-host.mjs
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18548 --report docs/progress/Book-reader/packaged-verification.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 18549 --report docs/progress/Book-reader/admission-verification.json
```

Actual runs used an empty environment, task-specific HOME/Gradle/npm caches and the existing read-only Chromium cache. [Build evidence](Book-reader/build-verification.json) records exact versions; Chromium is 161.0.8219.4. Dependencies were not changed. The existing Book unit check now verifies the latest chapter excerpt in its contents row and the approved-memory disclosure after removing the duplicate latest-chapter panel; its acceptance-order and original/excerpt privacy assertions remain. The new Node-run browser test uses an explicit JSON import attribute. Captures and tests use approved fictional sample material and one fixed mock preview, never personal diaries.

The selected Hindi reference shows an English title over translated prose; this implementation retains the owner's previously authorised translated titles. Book identity and historical approved memory remain stored book metadata. No translation request or quality rule changed. Saved Hindi rendering is observed; fresh live Hindi/translation quality is not verified.

Missing PNGs are explicitly simulated. Native 200% zoom and keyboard return focus are observed in Chromium; physical phones, screen-reader output, live microphones, audible quality, paid providers and deployment remain unverified in this follow-up. No claim about deferred language quality stops is changed.

Preview: [Days Retold My Book](http://book-reader-01a2b834.localhost:18547/book?workspace=sample), served in mock mode from `runtime/book-reader-preview/twisted-diary-ui.jar`. Only this task's earlier isolated mock process was stopped for rebuilding. Other threads' processes and tabs were not operated. All reservations remain retained. Zero paid requests and zero Sarvam credits. No publishing, push, deployment or messages to others.
