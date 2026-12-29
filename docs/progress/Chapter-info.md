# Chapter information button

29 December 2026 · Days Retold · local UI polish

Diary’s chapter explanation now lives behind a small circled info button beside its primary chapter CTA. The paragraph is hidden until requested. Hover or keyboard focus opens the rounded help panel; tapping/clicking pins it, another tap closes it, and Escape or an outside tap dismisses it. The button has a localised accessible name, expanded state, description association and a 44px target. Tab continues to the chapter CTA. Opening help issues no request and does not grow the saved-entry page.

The help retains the existing wording and changes appropriately for a preview, an outdated preview or an accepted chapter. Switching the entry/action state clears the previous help. Loading and failure messages remain visible. The primary action stays at the bottom right and retains its existing explicit review/acceptance routes. No original, draft, retelling, chapter, preference or reservation is changed by reading help.

Implementation uses a scoped `ChapterInfo` component and portal, the existing Diary CSS, one Hindi accessible label and the existing chapter guidance. The UI document now records the info interaction. Shared action-hint behaviour and provider/storage code are unchanged.

## Verification

- Offline combined `check bootJar`, TypeScript, all 405 frontend tests in 54 suites, production Vite build, 247 JUnit tests in 40 suites and the provider-stub check passed.
- The full Chromium run passed 134/135 scenarios. The new layout check compared viewport Y before/after Playwright automatically scrolled to hover the button; it now compares the action’s position within the article. All five affected Diary cases then passed. All 135 unique scenarios have passing latest results, not a single green full-suite run.
- Browser checks cover hidden-by-default help, exact normalised copy, hover persistence over the panel, keyboard focus/Escape/Tab, emulated touch toggling and outside dismissal, unchanged article height/action position, popup viewport bounds, Hindi and 200% CSS zoom. The new tests allow only same-origin GET/HEAD requests and preserve the exact fictional original.
- Thirteen packaged health/capabilities, deep-link, safe API/error and profile/startup cases passed. Six admission checks passed. Zero paid traffic and zero credits were used.
- Eleven fictional captures cover closed Diary layouts at 320, 390, 430, 768, 1440 and 1920 CSS pixels, open help at 320, 390, 768 and 1440, and Hindi at 200% CSS zoom. Long button labels can wrap on narrow screens rather than truncate.

[Verification and versions](Chapter-info/verification.json), [browser results](Chapter-info/browser-summary.json), [packaged checks](Chapter-info/packaged.json), [admission checks](Chapter-info/admission.json), [screenshots](Chapter-info/gallery.md).

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
node web/node_modules/typescript/bin/tsc --noEmit --project web
cd web
node node_modules/playwright/cli.js test --reporter=json
node node_modules/playwright/cli.js test diary-actions.spec.ts --reporter=json
cd ..
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19638 --report /private/tmp/days-retold-chapter-info-01a2b834/packaged.json
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19639 --report /private/tmp/days-retold-chapter-info-01a2b834/admission.json
```

Builds and tests ran in `/private/tmp/days-retold-chapter-info-01a2b834/source`, with separate HOME, Gradle home and offline npm cache, cleared process environments and mock browser service on 19637. No real key was read. Immutable JAR SHA-256: `02e09f1a700fa79489e1356fae7cc222c2b87f5046f3c8a6a6cbfb99e5caf9dc`.

## Isolation and limits

The baseline guards 6,623 public files, 67 retained private files and the shared packaged JAR. Only reviewed UI/tests/docs are transferred after checking destination hashes. The separate live server on 18657 and all existing reservations remain preserved. Only this thread’s mock preview on 19367 is refreshed after verifying its previous process and immutable JAR. Existing browser tabs and their local data are left alone; refresh the current Diary tab to load the new UI. [Transfer metadata](Chapter-info/transfer.json), [preview metadata](Chapter-info/preview.json).

Responsive and touch evidence uses Chromium emulation. Physical phones, Safari, a complete screen-reader audition and live provider/audio quality were not observed. The existing Vite bundle-size advisory remains. No publishing or deployment occurred. Ready for local UI review.

Final guards passed: all 6,618 unrelated public files, all 67 retained private files and the shared packaged JAR match the starting hashes. Transferred source and tests match the isolated checkout. The refreshed mock preview is healthy on 19367; the separate live process is preserved. No current browser tab or local diary was read, reloaded or changed.
