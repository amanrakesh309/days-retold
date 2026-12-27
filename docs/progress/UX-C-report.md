# Days Retold · Reader polish

This report records its verification/preparation snapshot. Later operational observations are in [the live-test notes](UX-C/live-testing.md); neither document grants permission to spend. [Combined source verification](commit-p7-ux.md) identifies the commit checkpoint.

27 December 2026. Reader UI complete; controlled paid testing authorised and prepared, awaiting owner-terminal key entry and login. This report supplements the historical P7 reports and does not mark P7 complete.

The fantasy preview now puts **Add to my book** immediately after the story, before source, audio and translation. It fills the text column and retains the existing memory review, explicit confirmation, draft/stale guards and local acceptance transaction. An accepted preview shows its chapter link in the same position. Comedy and accepted book chapters do not offer a second acceptance action.

Story provenance is a short, keyboard-operable disclosure: Demo, Sample, Local or Sarvam according to stored metadata. The full fixture independence, model and browser-storage explanation remains available inside it. Locally edited translations keep a visible edited label. Missing audio is one quiet **Audio unavailable** disclosure, with its matching-recording explanation inside; the dead Listen button is removed. Available playback keeps narrator/delivery/player controls, with secondary recording and cache metadata under **Playback details**. No matching, provider, generation, storage, translation or playback rules changed.

## Isolation

Implementation and builds used `/private/tmp/days-retold-reader-01a2b834/source`, copied from the existing working tree. The five updated existing files matched their starting SHA-256 values immediately before transfer. The other **326 of 331 baseline source files** remained unchanged at that point. New CSS, browser checks, capture tooling and live-session tooling use new paths. No existing server, dependency, global stylesheet, persistence, private candidate, old scope or other-thread document was replaced. Existing apps on **8087 and 8093** were observed unchanged; the new mock preview runs separately on **18147**. No commit, push or deployment ran.

See [source transfer evidence](UX-C/source-isolation.json).

## Verification

All checks used sanitized environments without real provider keys. The final packaged artifact is SHA-256 `e8e37232dba2d44e51cb6e76af965e740dd0ed35df0dd047cba73ad4223fafef`.

| Check | Observed result |
| --- | --- |
| `./gradlew --offline --no-daemon check bootJar :server:livePreflight --console=plain` | Passed: **178 JUnit**, **297 Vitest**, TypeScript checks, provider-stub checks, production frontend and combined JAR |
| `playwright test --workers=1 --reporter=list,json` against packaged mock on 18147 | **82 passed**, no failures, skips or flaky results |
| `python3 tools/verify-packaged.py --java …/bin/java --port 18148 --report …/packaged-verification.json` | **13 profile/startup scenarios passed**: health/capabilities, shell/deep links, unknown APIs, CSRF, conflicting/unknown profiles, missing live configuration and keyless/dummy-key paid admission |
| `node tools/capture-reader-polish.mjs` | **43 fictional screenshots** at 320, 390, 430, 768 and 1440 CSS pixels and native 200% browser zoom; zero horizontal overflow, external requests or page errors |
| `python3 tools/run-reader-polish-live.test.py` | **10 passed**: stale baseline, used scope, changed artifact, scope expansion, occupied port, non-interactive key entry, grant expiry/cap and retained reservations |
| `python3 tools/run-reader-polish-live.py --check` | Passed against the intact existing ledger: retained **9.69484 credits / 10 operations / sequence 22**, unchanged anchor; no key, grant, server or provider request |

Commands ran in the isolated workspace; the live launcher tests and keyless preflight also passed after guarded transfer to the shared workspace. The final browser suite verifies CTA order, focus return, one chapter after acceptance, saved-preview navigation, comedy exclusion, and keyboard disclosure expansion without additional POSTs. An initial browser assertion used an exact text selector that included the decorative arrow; the corrected selector passed. Capture timing was corrected to wait for setup and loaded memory fields before screenshots.

Versions observed: macOS 27.2.1 arm64; OpenJDK 21.0.13.0.3; Gradle 9.8.2; Spring Boot 4.2.1; Node 26.12.1; npm 11.20.0; React 19.3.1; TypeScript 7.1.2; Vite 8.4.6; Vitest 5.1.2; Dexie 4.4.7; Playwright 1.66.1; Chromium 161.0.8219.4. Dependencies were not upgraded.

## Browser evidence and limits

Inspected actual captures include [390 px preview](UX-C/screenshots/390-fantasy-preview.png), [320 px preview](UX-C/screenshots/320-fantasy-preview.png), [768 px preview](UX-C/screenshots/768-fantasy-preview.png), [desktop preview](UX-C/screenshots/1440-fantasy-preview.png), [expanded details](UX-C/screenshots/430-details-expanded.png), [comedy](UX-C/screenshots/430-comedy.png), [Hindi](UX-C/screenshots/390-hindi.png), [sample playback controls](UX-C/screenshots/1440-sample-playback.png), [200% action](UX-C/screenshots/zoom-200-primary-action.png), [320 px confirmation controls](UX-C/screenshots/320-memory-review-actions.png) and [200% confirmation controls](UX-C/screenshots/zoom-200-memory-review-actions.png). Long prose/name stress uses explicitly simulated fictional DOM text and is labelled in the [capture manifest](UX-C/browser-capture.json). Native zoom was observed changing 1280 CSS pixels / DPR 1 to 640 / DPR 2. Dialogs scroll normally; Cancel and Confirm remain reachable.

These are desktop Chromium observations at emulated sizes, not physical phones or a screen-reader audition. No new audible playback, physical microphone, live model quality, hosting or Mac-off verification is claimed. UI captures used 12 mock fixture story requests and zero paid requests. The mock transcript remains a labelled fixed example; the previous repeated example diagnosis is unchanged.

## Authorised live follow-through

The owner explicitly authorised using credits in this request. A fresh session is prepared on **18157**, capped at **10 additional integration credits and seven operations**: five stories, one short transcription and one translation; no narration or automatic retry. Offline forecast at twice the public ex-GST rates is **8.7764 credits** under the previously confirmed account conversion. Earlier reservations and used grants remain preserved; beta and demonstration allocations remain untouched. See [the concrete run and private entry instructions](UX-C/live-testing.md) and [fictional inputs](UX-C/live-test-inputs.json).

At report time no new key was read, no live grant was issued and no paid request ran. The missing access is owner-terminal key entry and operator login, followed by a fresh owner-recorded fictional clip for the physical microphone check. Pro access, pricing and voices remain unverified, so narration remains disabled. Reader polish is ready; P7 live quality and freeze remain pending observed results.
