# Days Retold · beta feedback, source links and continuing-book checks

Owner-authorised follow-up, 30 December 2026. Verified locally on 31 December IST (30 December UTC). No publishing, deployment, messages or paid processing took place.

## What changed

- **Share feedback · Beta** is directly in the desktop sidebar below the five destinations. Tablet and phone navigation give it a full-width second row. The existing public feedback page, email draft, copy fallback and other links remain available. English and Hindi labels are included.
- Every accepted fantasy reader now offers **View original diary entry** immediately after the scene. It uses the source entry ID and current workspace, including the public sample, aligns Diary to the correct date and focuses the saved-entry heading. The original remains outside the chapter view. Book contents, previous/next chapters and existing return links remain available.
- `approvedFantasyContext` extracts the initial review fields from the latest accepted memory. This is the same existing behaviour, moved into one tested domain function. The writer can still omit or edit outgoing context. There is no automatic batch generation, memory expansion or server diary storage.
- Added a labelled ten-entry fictional arc, five/ten-entry repository checks, a 100-chapter request-growth check, real-browser coverage and a loopback-only local-model evaluation worksheet.

The implementation changes `Navigation`, `Icon`, `FantasyReader`, their styles, Hindi messages, and `StoryFlow`'s initial context construction. Tests and fictional fixtures accompany those changes. The four source documents record the follow-up. Pre-existing README/deployment work was left intact.

## What each generation receives

Only the current reviewed excerpt and a bounded, visible packet of approved fantasy continuity leave the browser. Saving ten diary entries does not automatically send or transform all ten; the writer creates and accepts chapters explicitly, in acceptance order.

| Field | Current maximum | Source |
| --- | --- | --- |
| Reviewed excerpt | 2,000 Unicode code points | This entry's editable story copy |
| World setting | 500 | Saved setting, editable for the request |
| Alias | 80 | Approved book identity, optionally omitted |
| Recurring details | Three, each name 80 / fact 160 | Latest accepted snapshot, selected by the writer |
| Recap | 240 | Last accepted chapter's reviewed recap |
| Unfinished thread | 160, optional | Last accepted reviewed thread |
| Name correction / required detail | Optional names up to 80 each | Explicit request choices |

The ordinary continuity text is bounded at 1,700 code points, plus optional named requests. This is **not a token count**; JSON keys, enums, escaping, shared instructions and the response schema also contribute to the actual model request. Existing server spending checks continue to bound the complete live request. No reservation or spending rule changed.

Originals, older chapter prose, rejected takes, local IDs and audio directions are not attached as history. Comedy receives no fantasy context. Omitting a remembered name clears recap/thread by default and still blocks a matching withheld name in another outgoing field. Acceptance advances memory locally; generating a preview does not. At three facts the writer must replace a fact or skip a new one.

**Document conflict resolved:** the original architecture table still specified an unlimited local original and a 240-character world. The already-authorised [28 December limit update](Entry-limits.md) established 2,000 for new/changed originals and excerpts and 500 for the world. The table now reflects that prior update; this follow-up does not change input limits or clip legacy writing. Other historical sections retain their dated scope.

## Evidence and verification

[Versions, totals and artifact](Beta-continuity/verification.json) · [packaged runtime](Beta-continuity/packaged-runtime.json) · [ten-entry browser measurements](Beta-continuity/ten-day-flow.json) · [growth check](Beta-continuity/context-growth.json) · [local-model gate](Beta-continuity/local-model-evaluation.json).

| Check | Observed result |
| --- | --- |
| Combined offline build | `check bootJar` passed, including TypeScript, all **446 frontend tests in 60 files**, production Vite build and **276 JUnit tests**, zero failures/errors/skips. Existing Vite large-chunk advisory remains. |
| Focused rerun | **37 passed** across memory growth, Book, StoryFlow and reviewed-request tests. After adding optional measurement output, all three long-book checks and type checking passed again. |
| Packaged application | **13 startup/profile cases passed**: health/capabilities, 13 known UI deep links, six safe JSON error routes, mode conflicts/unknown profiles, unavailable local service, missing live config and flags/dummy-key admission. Foundation tests assert no paid HTTP client or spending-ledger construction in mock. |
| Actual Chromium | **4/4 passed**, no skips/flakiness: ten-entry review/generate-fixture/explicit-accept/reload/source-and-back journey; beta/sample responsive links; historical chapter memory and contents focus return; missing-artwork reader. The browser flow uses real IndexedDB and authenticated fictional writers for personal writing. Signed-out sample navigation uses a separate browser context. |
| Five/ten-entry fixtures | Fake IndexedDB checks preserve originals and source IDs, reject hidden original markers from requests, leave an unaccepted red tower outside memory, retain historical snapshots, replace a fourth fact deliberately, and make acceptance idempotent. The tenth thread resolves to null. No missing-date chapter is created. |
| Request growth | Synthetic packets after **5 / 10 / 100 accepted chapters: 381 / 382 / 383 bytes**. The two-byte difference is the growing page number in the recap. This proves bounded request construction, not latency or literary quality. |
| Ten-entry UI requests | **224–709 bytes** for the authored arc; the last request is **698 bytes**. All ten source entries and accepted chapters survive reload. These are concrete fixture measurements, not a universal maximum. |
| Evaluation harness | Four Python guard/worksheet tests passed. Non-loopback origins, missing exact model, non-local capabilities and failures stop safely; no automatic retries. |
| Real model | **Blocked before generation:** the observed Ollama inventory has no exact `qwen3:8b`. The evaluation made **zero story requests** and did not substitute a different installed model. The generated-prose quality verdict remains untested. |

Toolchain observed: Java **21.0.13.0.3**, Spring Boot **4.2.1**, Gradle **9.8.2**, Node **26.12.1**, npm **11.20.0**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Vitest **5.1.2**, Dexie **4.4.7**, Playwright **1.66.1**. No dependency changed. JAR SHA-256: `4b174ba3d111d0f17fd33a16ca30461addfbbc107b43bddc23a018a75a75f0e3`, **46,521,194 bytes**.

Actual viewport checks cover **320, 390, 430, 768, 1000 and 1440 CSS pixels**, with the existing missing-artwork check additionally reaching 1024 and 1920. Source and feedback targets have at least 44px height. The browser confirmed the sample's **A Knock in Reply → Dec 26 original**, a return to that saved scene, Hindi interface labels and no document overflow at normal sizes. Inspected fictional screenshots at 390 and 1440 and Hindi at 200% **body CSS zoom on a 768px viewport**. Captures remain local/ignored under `docs/progress/Beta-continuity/` (`chapter-source-*.png`, `beta-feedback-*.png`, `chapter-source-hindi-css-zoom.png`). Raw browser JSON is local/ignored as well.

Initial browser launch hit a sandbox `SIGABRT`/`EPERM`; the authorised launch outside the sandbox succeeded. Test corrections then fixed a fixture model header that the existing client correctly rejected and an ambiguous empty-date locator. A 390px **root CSS zoom** trial overflowed the existing app; the final zoom check uses the established 768px/body-zoom technique. Native browser/text zoom at 200%, a 390px root-zoom layout, physical phones, Safari, screen-reader output and audible narration are not verified by these results. The agent-browser CLI was unavailable; the repository's Chromium/Playwright harness supplied the browser observations.

## Longer-book proposal and quality gate

The current design protects request size but has limited recall: the recap describes the latest scene, and a detail replaced in the active three does not automatically return. The system cannot claim to remember an entire novel. The 100-chapter check also does not prove very-large-library rendering speed: My Book still loads its accepted chapters locally.

For a later authorised extension, keep accepted chapters and immutable source links as the local archive. Add writer-reviewed summaries of completed arcs, a small set of pinned identity/world facts, and a locally selected set of older approved facts relevant to the current excerpt. Keep recent chapter summaries under a fixed budget too. Show the complete selected packet in review, prefer pinned facts and the current thread, and offer selection when it exceeds the budget. Never silently truncate prose, restore withheld facts through a summary, or promote a rejected preview. Any summary operation must be explicit; no extra model call on save. Rollbacks must invalidate summaries/selections dependent on removed chapters. Pagination/virtualisation for a large local book is a separate UI concern.

This proposal is **not implemented**, changes the present memory contract and needs its own design/acceptance tests. A vector database or server-side diary archive is unnecessary for the beta check.

Before calling the stories good, run the exact local model for five and then ten entries and read the full sequence. The worksheet retains fictional requests, actual responses, latency, digest and blank **faithfulness, continuity, progression and prose** scores. Check the same alias, callbacks to selected details, no invented missing-day activity, the unsent-letter negation on entry eight, progression rather than repeated recap, and a coherent resolution. A returned schema or a passing fixture is insufficient. Human quality scores remain blank in this report.

## Reproduction

From the repository root:

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
SARVAM_API_KEY=fictional-beta-test-not-a-real-key SPRING_PROFILES_ACTIVE=mock \
./gradlew --offline --no-daemon check bootJar --console=plain

python3 tools/evaluate-long-book.test.py
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java \
  --port 18843 --report docs/progress/Beta-continuity/packaged-runtime.json

mkdir -p runtime/beta-continuity/accounts
cp server/build/libs/twisted-diary.jar runtime/beta-continuity/preview.jar
/usr/bin/env -i PATH=/usr/bin:/bin:/opt/homebrew/bin \
  /opt/homebrew/opt/openjdk@21/bin/java -jar runtime/beta-continuity/preview.jar \
  --spring.profiles.active=mock --server.address=127.0.0.1 --server.port=18841 \
  --twisted-diary.accounts.database-base="$PWD/runtime/beta-continuity/accounts/accounts"
```

In another terminal, from `web/`:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18841 \
PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers" \
BETA_CONTINUITY_EVIDENCE_DIR="$PWD/../docs/progress/Beta-continuity" \
node node_modules/playwright/cli.js test beta-continuity.spec.ts book-reader-polish.spec.ts --workers=1
```

Once the required local model has been installed separately, start a distinct local-profile application and run the quality worksheet (these model generations were **not** run here):

```sh
mkdir -p runtime/beta-continuity/local-accounts
/usr/bin/env -i PATH=/usr/bin:/bin:/opt/homebrew/bin \
  /opt/homebrew/opt/openjdk@21/bin/java -jar server/build/libs/twisted-diary.jar \
  --spring.profiles.active=local --server.address=127.0.0.1 --server.port=18842 \
  --twisted-diary.ollama.base-url=http://127.0.0.1:11434 --twisted-diary.ollama.model=qwen3:8b \
  --twisted-diary.accounts.database-base="$PWD/runtime/beta-continuity/local-accounts/accounts"
# In another terminal:
python3 tools/evaluate-long-book.py --entries 5 --report docs/progress/Beta-continuity/local-five.json
python3 tools/evaluate-long-book.py --entries 10 --report docs/progress/Beta-continuity/local-ten.json
```

The harness uses only the bundled fictional arc and simulates explicit memory decisions; it never modifies a writer's diary. It rejects redirects and non-loopback origins, requires local capabilities plus the exact installed model, and stops on a failed response. Successful completion still reports `awaiting-human-quality-review`.

Ready for local beta navigation review. Real five/ten-entry model quality and any longer-memory implementation remain pending. Suggested commit: `feat: surface beta feedback and link chapters to their original entries`.

**Subsequent owner-authorised check · 31 December IST.** The owner requested installation of `qwen3:8b` and a real ten-entry quality review. [That evaluation is now complete](Qwen-ten-day.md), with ten actual chapters, two rejected attempts, no application/prompt change and zero paid traffic. The editorial verdict identifies event drift and weak plot development; it is not a literary-quality pass. The pending status above describes this earlier fixture-only phase.
