# Days Retold — calendar and diary workspace

## 1. Verdict

Implemented the authorised landing, calendar home, illustrated writing spread, dated browsing and local file archive. English and Hindi now change the app interface independently of story, transcription, translation and Listen language choices. The current vintage family remains Instrument Serif, DM Sans, warm paper, olive actions and the approved monochrome ink drawings.

This is a local product-polish pass, not a new paid-processing phase. The latest reference explicitly brings a diary spread back to the writing screen; it supersedes the earlier restriction that binding appear only in saved My Book stories. Other product pages remain unbound. Anonymous local writing is still permitted by the plan. The existing operator sign-in is reused; this pass does not invent a personal account, cloud sync, email address or sign-up service.

## 2. Preserve

- Original words, staged drafts, accepted chapter history, translations and matching audio remain browser-owned. UI translations never receive those fields.
- Done stays primary after saving. New entry and Twist this stay secondary. Accepting a fantasy chapter still requires a separate memory confirmation.
- The limits remain 2,000 characters for diary entries and reviewed excerpts, 500 for the world, and two minutes for recordings.
- The service-specific Sarvam language lists, deliberate Flash configuration, request guards, no-fallback rules and all spending reservations remain intact.
- The three approved ink assets and licensed self-hosted open-source fonts are reused. No Polaroid treatment, private-content image generation or external font request was added.

## 3. Product map

| Location | Job and main action | Scope |
| --- | --- | --- |
| `/` | Public introduction; Start my diary | Door illustration, empty calendar preview, How it works, sample and sign-in links |
| `/home` | Resume the local diary; Open today’s diary | Real saved dates, recent originals and actual entry/story/book counts |
| `/today` | Write, record, review and explicitly save | Date rail; left date/ink page; right prompt/editor/record/save page |
| `/files` | Find existing work | Entry/story/book tabs; local text search, source dates, story style, saved languages and sorting |
| `/diary` | Read/edit/delete originals and choose retellings | Existing source and correction safeguards retained |
| `/book` | Browse the accepted book and flip saved chapters | Existing illustrated book and chapter memory retained |
| `/settings` | World, recording defaults, book art, local data and guide | Optional world can now be edited with revision checks |
| `/operator` | Explicit processing access | Existing operator principal; credentials stay out of the profile menu |

Desktop uses a left product navigation. Phones use five compact destinations at the bottom. Language is at the top; account/access and Settings are at the far right. The account name comes only from an authenticated capabilities response. The mocked signed-in browser check and JUnit session test verify that contract; no real account session was inspected.

There is one continuing accepted book per workspace. Books is therefore zero or one, not an invented multi-book library. Tags were not added because they are not stored. Story dates use their source entry’s date; book dates use its latest accepted chapter. Saved-language filtering includes an actually saved translation.

## 4. Ranked issues resolved

| Priority | Location and evidence | Result |
| --- | --- | --- |
| High | Public start previously led through world setup | Main landing entrypoint opens writing directly; the default world remains editable in Settings. Legacy direct setup stays available. |
| High | Dated writing and archive were missing | Saved calendar dates and the date rail reopen the exact committed original; multiple entries on one date have explicit sibling links. |
| High | Same-day draft link found during reload check | A new draft can no longer become the target of the saved-date link. Saved dates point only to committed entries. |
| Medium | Separate feature language lists could be confused with the interface | Header EN/HI changes UI labels and dates, not original/story/title text or service selections; preference is local to the current workspace. |
| Medium | Header had no real user information | Account popover uses the authenticated operator name, or Local diary when unsigned. Sign-in refresh is reused without a duplicate request. |
| Medium | Five-link tablet navigation overflowed at 200% CSS zoom | Grid navigation wraps labels without horizontal overflow. Account summary exposes a keyboard-operable button role. |
| Medium | Settings emitted duplicate child-key warnings | World and recording/art preference panels have separate stable keys and preserve their workspace reset behaviour. |

## 5. Journey evidence

- Public landing → Start my diary → type fictional Blue Door entry → Save entry. The original is kept exactly; no processing request occurs.
- Home → saved date → selected original; two entries on the same date can be opened separately and retain identity after reload.
- All files → story type/style/saved-Hindi filters → fictional saved story → browser Back restores private search and filters. Search words are in browser history state, never the URL or a server request. Books opens the actual accepted book.
- Header → Hindi → saved original remains English and preserves Blue Door exactly. Hindi labels persist after reload; calendar month/day labels use Hindi locale. Switching back to English restores the UI without a translation request.
- Existing story review, book memory, translation, local playback, reset/delete confirmation and mocked long-recording checks remain in the full browser regression suite. These are fixture/simulated checks, not new paid service observations.

## 6. Shared design rules

Keep the existing restrained type scale and regular weights. Warm paper replaces plain white; monochrome artwork supports the page’s purpose. The writing spread and accepted My Book stories have binding; calendars, files, settings, reviews and the public landing do not. Forms have compact labels; extra service/model explanations stay in the existing guide and necessary sharing reviews.

The writing spread becomes a stacked date/ink header and editor on narrow phones. The date rail scrolls horizontally there and vertically on desktop. Primary actions and header controls retain 44px targets; the compact seven-column phone calendar uses 38–40px secondary date targets. Empty/loading/error states do not create fake entries, chapters or success messages. Image failure leaves navigation and writing usable.

## 7. Execution and verification

Implementation and all builds ran in `/private/tmp/days-retold-workspace-01a2b834/source`, with separate node modules, npm/Gradle caches, mock processes and fresh fictional browser contexts. No shared build, live launcher, existing browser tab or other-thread process was used for these checks. Transfer is guarded by hashes and limited to the task’s changed source, tests and this report.

Commands (run from the isolated checkout with a clean environment, offline dependency cache and no real API key):

```text
./gradlew --offline --no-daemon check bootJar --console=plain
node node_modules/playwright/cli.js test --reporter=json
python3 tools/verify-packaged.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19568 --report <task-report>
python3 tools/verify-p7-admission.py --java /opt/homebrew/opt/openjdk@21/bin/java --port 19569 --report <task-report>
```

Exact final counts, JAR identity and isolation results are in [verification.json](Calendar-Workspace/verification.json). The [transfer record](Calendar-Workspace/transfer.json) confirms 6,304 unrelated public files, all 67 private guards and the shared JAR were preserved. The [preview record](Calendar-Workspace/preview.json) records the new in-app tab and the unchanged live server. The [fictional screenshot gallery](Calendar-Workspace/gallery.md) contains desktop/mobile landing, writing, calendar, archive and Hindi UI evidence. The browser suite also checks 320, 390, 430, 768, 1024, 1440 and 1920px layouts, landscape, artwork failure, reduced motion, confirmation focus and 200% CSS zoom. These are desktop Chromium viewport/zoom observations, not physical device or native accessibility certification.

Versions used: Java 21.0.13.0.3, Spring Boot 4.2.1, Gradle 9.8.2, Node 26.12.1, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, Dexie 4.4.7, React Router 7.18.8, Playwright 1.66.1 / Chromium 161.0.8219.4. Dependency versions were not changed.

Observed locally: build/type checks, JUnit, Vitest, fixture browser journeys, packaged health/capabilities/deep links, unknown API safe JSON, profile conflict rejection and missing live configuration. Simulated: denied storage, late/reset writes, signed-in identity, service responses and recording/audio flows. Not tested here: physical microphone/device behaviour, a real new Sarvam transcript/story/translation/Flash request, production hosting, personal account sync or a human Hindi language review. Unmapped server diagnostics and technical provider names retain their original wording.

No new Sarvam credits were used. Every prior reservation and private grant/journal guard remains retained. No publishing, push, deployment or external message occurred. This leaves the requested UI ready for user testing; paid testing continues only through the existing authorised live setup and its retained cap.
