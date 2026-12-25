# P6 experience review

## 1. Verdict and coverage

The P5 text-to-book flow already worked. The public sample was a single read-only scene with no usable narration. P6 now gives a signed-out visitor a coherent two-chapter fictional book, both originals, comedy, paired Hindi, exact local speech and a route back to the selected source. Browser inspection used only isolated fictional copies of the packaged application. No user research, physical microphone, actual phone or Sarvam-quality claim is made.

## 2. Preserved behavior

Keep the quiet paper diary, reviewed excerpts, local originals, approved-only book memory and explicit correction consent. Keep sample/personal and provider-profile IDs separate, keep speech optional and avoid autoplay. The existing original SVG remains bundled with a readable fallback.

## 3. Navigation and feature map

| Surface | Verdict | P6 behavior |
| --- | --- | --- |
| Today | KEEP | Save privately; transcript consent/fixtures and last accepted chapter remain intact. |
| Diary | KEEP | Open original first; prepared sample retellings now open the selected source's saved style. |
| Fantasy reader | KEEP | Shared illustrated reader for previews, accepted chapters and sample. |
| Comedy reader | KEEP | Voluntary standalone sample passage, separate from accepted history. |
| My Book | KEEP | Accepted order, prior/next chapters and visible memory. |
| Sample | KEEP | Two prepared chapters; local audio and translations, no processing POSTs. |
| Narrator sheet | KEEP | Language-scoped approved choices, focus trap/return and no synthesis on selection. |
| Correction/reset dialogs | KEEP | Exact impact and Cancel; selected workspace rotation only. |
| Operator access | KEEP | Separate route; paid work remains disabled. |

## 4. Findings and fixes

- **P6-01 · High · sample entry/reader:** one scene could not demonstrate continuity or playback. Seed two immutable chapters and their memory/translation snapshots transactionally; use exact approved audio. Observed: all supported combinations played, with unchanged chapter count and zero provider operations.
- **P6-02 · Medium · Diary:** the prepared-scene link always opened the latest sample scene. Carry the selected entry ID into `/sample`; return focus and the stored diary position. Observed at all four required widths.
- **P6-03 · Medium · correction:** async impact loading temporarily disabled Delete and lost the automatic return-focus target. Pass its explicit ref to the dialog. Four viewport regressions first failed, then passed.
- **P6-04 · Medium · audio retry:** local sample failure inherited paid-credit copy. Explain that retry opens the missing local file. Real part-one retention and explicit part-two retry passed.
- **P6-05 · Low · reader:** missing illustration had no intentional fallback. Preserve the dark header and normal HTML content when the image fails. Captured with an aborted bundled-image request.

## 5. Core journeys

First visit: Try a sample → saved chapter two → previous chapter or original → Hindi/comedy → select narrator and delivery → Listen → pause/replay → return to the same source. Personal first use still offers a custom/default world before local writing. Returning writers resume their original workspace. Sample changes remain until explicit Reset; an older sample is never silently overwritten.

## 6. Shared rules and limits

Use the existing typography, paper/ink palette, 44-pixel controls, labelled choices and readable Devanagari line height. Retain normal document scrolling and readable text during preparation/failure. Native Chromium page zoom was selected at 200% in a disposable profile; control bounds were verified in the effective 640×450 CSS-pixel viewport. Required 320/390/430/1440 widths and reduced motion were exercised. This is a scoped review, not a screen-reader or accessibility-conformance audit.

## 7. Execution and remaining work

P5 was verified and published first. P6 added fixture transactions, approved local speech, navigation/focus fixes, then full regression and evidence capture. Existing sample copies require Reset to opt into the new seed. The later live path, Pro auditions/B06, physical devices, HTTPS host and deployment remain P7–P9 work. Arbitrary local stories without matching recordings remain readable with narration unavailable.
