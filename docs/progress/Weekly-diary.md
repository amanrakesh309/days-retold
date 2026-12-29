# Weekly Diary navigation and notebook rings

29 December 2026 · Days Retold · authorised local UI changes

The writing notebook no longer shows Entry 1/Entry 2 shortcuts. Its existing Previous/Next page controls remain the sole entry switcher inside the spread, preserving the guarded draft/page flow. The binding now shows each raised front arc rather than a complete oval; the full-height spine and text clearance remain.

Diary’s static index heading is replaced by a Monday–Sunday strip, a week range and Previous/Next week controls. Days with committed originals have a mark and an accessible saved count. Selecting a day lists all originals for that date, with actual saved times and an excerpt. A compact counter and Previous/Next entry controls move within that date in the same order as the list; they do not create drafts or cross into another day. The primary chapter CTA and its info button remain at the bottom right.

The selected day is recorded in the local route alongside the existing entry/workspace scope. Reload and browser history retain the selection; direct links align the week to the actual stored original. Empty dates stay empty, and draft-only dates do not show a saved original. Deleting the last entry on a date leaves that date empty instead of jumping elsewhere. Entry selection focuses the saved heading; week/day controls retain their own keyboard focus. Story-return focus and scroll, edit/delete confirmations, originals, retellings, accepted chapters and workspace boundaries are preserved.

Local-noon date arithmetic handles Monday-first weeks, year boundaries and leap day. There is no new persistence schema, server diary API, dependency, provider request or paid operation. The UI brief records this authorised presentation change.

## Verification

- Offline TypeScript, 411 frontend tests in 55 suites, production Vite and combined `check bootJar` passed. All 247 JUnit tests in 40 suites and the provider-stub check passed.
- Added local tests verify same-day filtering/paging without changing stored material, staged-edit cancellation, empty/draft-only dates, week/reload behaviour, direct old-entry links, invalid/missing IDs, and deletion preserving other days and the separate sample. Calendar cases cover Monday-first weeks, leap day, year changes and distinct local dates around clock-change weeks.
- The full Chromium suite passed 138/139 scenarios. One older confirmation test still expected entries from every date in the index; it now selects the sample’s 25 December before opening that entry. All three affected confirmation cases then passed. All 139 unique scenarios have passing latest results, not a single green full-suite run. There were no skips or retries within the test runs.
- New browser checks cover same-day entries, endpoint controls, direct links, reload/history, empty dates, year-boundary weeks, exact original preservation, Hindi/200% CSS zoom, 44px controls, absence of notebook shortcuts and no horizontal page overflow. They permit only same-origin GET/HEAD requests. Week strips scroll horizontally at very narrow widths to preserve day-button tap targets.
- Twelve fictional screenshots show Diary at 320, 390, 430, 768, 1024, 1440 and 1920 CSS pixels, notebook front arcs at 320, 390, 768 and 1440, and Hindi at 200% CSS zoom. Desktop, phone and ring screenshots were visually inspected.
- Thirteen packaged health/capabilities, deep-link, API/error, profile and startup checks passed. Six admission checks passed, including offline zero-provider requests and missing/unapproved live configuration failing closed. Zero credits were spent.

[Verification and versions](Weekly-diary/verification.json), [browser results](Weekly-diary/browser-summary.json), [packaged checks](Weekly-diary/packaged.json), [admission checks](Weekly-diary/admission.json), [fictional screenshot gallery](Weekly-diary/gallery.md).

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test --reporter=json
node node_modules/playwright/cli.js test settings-confirm-polish.spec.ts --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19648 --report /private/tmp/days-retold-week-diary-01a2b834/packaged-first.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19649 --report /private/tmp/days-retold-week-diary-01a2b834/admission-first.json
```

Builds ran in `/private/tmp/days-retold-week-diary-01a2b834/source`, with separate HOME, Gradle home and offline npm cache, cleared process environments and the existing cached Chromium. The initial automatic native-browser permission review timed out before launch; its permitted retry succeeded. This did not reject or invalidate an application check. No real key was read. The mock browser server used 19647. Immutable final JAR SHA-256: `9ad6f9679926b4b57878541554e13eedb8e9f11664a0ca30f1c55fae1f9fd44b`.

## Isolation and limits

The baseline guards 6,644 public files, 67 retained private files and the shared packaged JAR. Only reviewed UI/date helpers, affected tests and the report/evidence are transferred after comparing destination hashes. All reservations and the separate live process on 18657 remain retained. Only this thread’s verified mock preview on 19367 is refreshed. Existing browser tabs and their data are left alone; refresh the current app tab to see the new UI. [Transfer metadata](Weekly-diary/transfer.json), [preview metadata](Weekly-diary/preview.json).

Responsive, touch and text-zoom evidence uses Chromium emulation; physical devices, Safari and a complete screen-reader audition were not observed. Live transcription, translation and Flash audio were not retested. The existing Vite bundle-size advisory remains unchanged. No publishing or deployment occurred. Ready for local UI review.

Final guards passed: all 6,635 unrelated public files, all 67 retained private files, every reservation and the shared packaged JAR match their starting hashes. Transferred code/tests match the isolated checkout. The updated mock preview on 19367 is healthy; existing browser tabs and local diary data were not read, reloaded or changed.
