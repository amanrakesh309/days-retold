# P7 · Local Hindi review and correction

The owner requested a source-paired review and wording corrections with **zero further Sarvam credits**. The complete saved English scene and complete saved provider Hindi were read in the owner's existing Chrome workspace. The corrected Hindi was saved through the application's local editor, reopened after a full reload, and checked in full against the English again. The reader is left showing the corrected Hindi. No personal prose, entry identifier, account information, recording or screenshot is included in this report.

The review corrected grammatical agreement, literal stirring and housing phrases, a meaning-changing rendering of a facial expression, an omitted quiet/stern speech description, and the closing sentence's phrasing. Names, order of events and third-person perspective were retained. The passage's unannounced arrival remains explicit. This passage does not supply the fresh bilingual negation/transcription evidence required by T04/T05. This is a local editorial correction; the provider output itself remains available for comparison and is not claimed to have improved on another request.

## Browser-owned correction

The reader now offers **Edit saved translation** for an existing personal translation, including when live services are restricted. It shows source and translation preview, saves through the Dexie repository, labels the result **Edited locally**, and retains the first provider text and provenance across successive edits. There is no processing API call. Original entries, source scenes, titles and chapter memory are unchanged. No chapter was accepted during the owner review.

The editor freezes the original/draft/translation revisions when opened. A conflicting change rejects the save and leaves the local draft on screen. Cancellation does not write. Successful edits invalidate translated-language audio; matching source-language audio remains. Late translated-audio writes fail the revision guard. Optional fields on the existing take require no IndexedDB schema/index change. The public sample is independent and has no correction button.

## Fresh verification

The rebuilt JAR is **36,286,451 bytes**, SHA-256 **`287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc`**. A fresh temporary source build produced the identical artifact. Java **21.0.13.0.3**, Gradle **9.8.2**, Spring Boot **4.2.1**, Node **26.12.1**, npm **11.20.0**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2**, Playwright **1.66.1**, Chromium **161.0.8219.4**.

| Check | Observed result |
| --- | --- |
| Combined `check bootJar --rerun-tasks` | 156 JUnit, 273 Vitest in 35 files, TypeScript, production frontend and combined JAR passed |
| Local correction regressions | Provider text retained across edits; source preserved; translated audio invalidated; stale, cancelled and removed-workspace writes rejected; restricted UI performs zero processing POSTs; cancel/focus/error recovery passed |
| Full isolated browser suite | 62 passed in 13.2 seconds against the packaged mock app; processing responses are fictional/intercepted |
| New layouts | 320, 390 and 1440 CSS px; source/preview, textarea, save/cancel, provider reference and reload passed; no horizontal overflow, unexpected POST/external request or page error |
| Packaged baseline/admission | [13 baseline](local-edit-runtime.json) and [6 admission](local-edit-admission.json) cases passed, zero paid provider requests |
| Clean source | [Passed with matching hash](local-edit-clean-source.json); no prior outputs or installed modules, dependency caches reused |
| Owner Chrome | Complete source-paired review, one local save, reload, Hindi reopening and retained provider reference observed; no personal screenshot taken |
| Spending | Sequence 10, four operations, 8.51894 integration credits retained, beta/demo zero, not stopped; unchanged before/after local review |

Six [fictional screenshots](local-edit-screenshots/) were captured. The 390px review and 1440px retained-reference layouts were visually inspected, followed by the 320px layout. Capture scroll was returned to the top to avoid a full-page screenshot artifact involving the off-screen fixed skip link. The affected three browser cases were rerun and passed. The first browser launch used the wrong installation directory and failed before any UI test; correcting `PLAYWRIGHT_BROWSERS_PATH` to the existing `web/.browsers` resolved it. No browser install or dependency update was needed.

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew check bootJar --rerun-tasks --console=plain
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P7/local-edit-runtime.json
python3 tools/verify-p7-admission.py --java "$JAVA_HOME/bin/java" --report docs/progress/P7/local-edit-admission.json
# Against a separate keyless mock JAR on 127.0.0.1:18092:
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" npm --prefix web run test:e2e
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME" --report docs/progress/P7/local-edit-clean-source.json
```

The owner-facing server was restored on the same loopback origin as a **keyless restricted sarvam reader**, with no live session and no allowed paid operations. All used scope markers, closed grants, earlier uncertain reservations and ledger history are preserved. No key was read, provider called, reservation added, refund applied or balance checked for this review. Earlier standalone budget-review CLI and launcher checks remain historical; their code did not change in this frontend/storage correction.

## Remaining P7 work, in execution order

1. **Speech capture and fidelity (T04/T05):** a fresh short approved Hinglish clip, actual Saaras v4 transcription, manual correction of names/numbers/negation, save and revisit. Physical recording and live speech remain untested. This needs a new bounded integration scope.
2. **Styles and book continuity (T07/T30):** live comedy plus the clean fictional Blue Door sequence, accepted chapters, rejected-detail exclusion and correction/rollback. Local chapter actions cost no credits; fresh model calls need their own reviewed limits. Existing offline coverage is not live evidence.
3. **Narration/replay (T08/B06):** confirm Bulbul v4 Pro access, billing/contract and verified voices. Then run the plan's A/B/C comparison under its separate 20-credit evaluation allowance before the broader live sequence; reuse that evidence, complete matching narration/cache/replay and confirm no repeat request. Pro remains disabled and no alternative model is selected automatically.
4. **Hosted execution (T21/T29):** authorised HTTPS hosting with persistent spending metadata, then a clean phone and desktop journey with the Mac off. Local loopback and emulated widths do not establish this. Deployment and subsequent live calls need explicit authorisation.
5. **Freeze:** reconcile precise provider usage and earlier uncertain-call billing while retaining holds until reviewed; finish affected acceptance/privacy/isolation checks, identify the final working candidate, then commit/push only when authorised. P8 demonstration packaging follows the freeze.

P7 remains **local, uncommitted, unpushed and incomplete**. The saved text flow and offline flow are working; fresh end-to-end live speech-to-story-to-translation-to-audio and hosted/device verification remain outstanding. No further paid work is authorised by any used scope.
