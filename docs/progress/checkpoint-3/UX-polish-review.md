# Days Retold · Checkpoint 3 usability and polish review

## 1. Honest verdict

The diary-to-retelling journey is usable by this first-time tester without coaching, according to the owner's confirmation. Its next step and state are harder to understand than necessary. The strongest finding is competing hierarchy: an oversized editor, repeated prose and similarly presented actions make it difficult to distinguish writing, a saved original and story review. The transcript/story demo boundary also failed the tester's expectations even though the mock labels were visible.

This review uses the supplied silent **135.802-second, 1184 × 878** recording, the owner's separate feedback, source traces and the isolated mock runtime preflight. It is not a new independent walkthrough or a live provider diagnosis. The pinned tested artifact is `57a725acb2e9831d7cf1a4144bc533bd5220c1aee697ca6bc7d7f0fecd091994`, served on loopback 8093. HEAD is `4dad1664995f`; substantial unrelated P7 source work is already dirty. That work and the 8087 runtime are outside this review. The recording begins with a populated Diary, not a pristine first-use welcome. No numerical UX score, measured improvement or population-wide conclusion is asserted.

The writer's job is to keep a memory, optionally retell a reviewed part, and recover the original. First value is a saved original and understandable retelling choice. Book continuity is a further explicit fantasy-only action. Usability changes must preserve browser-owned data, exact originals, reviewed sharing, explicit saves, paid-operation controls and approved chapter memory.

## 2. What already works

- The tester finds recording, transcription insertion, save and retelling review, and reaches a comedy preview. Preserve this sequence and explicit consent rather than merging save with generation.
- An original and its retellings are separate. Editable sharing text does not rewrite the original.
- Main navigation is stable: Today, Diary and My Book. Preserve these existing routes and saved links.
- Date, readable prose, warm paper and the distinct reader are appropriate to the product. The issue is density and hierarchy, not a need to replace the visual identity.
- Exact outgoing fields are inside a collapsed disclosure around 01:40–01:52; the tester opens it by 02:00, exposing the JSON. Improve its placement and plain-language summary; do not misreport it as always-open JSON.

## 3. Feature and navigation map

| Current screen or feature | Primary verdict | Proposed home/change | Reason and trade-off |
| --- | --- | --- | --- |
| Welcome / setup | KEEP | Existing start and sample routes; no onboarding redesign claimed | Not shown in the recording; no finding of failure |
| Today editor, Record and Save | MERGE | One compact composer with an attached recording panel and a single action row | Reduces stacked chrome while retaining explicit record/transcribe/insert/save steps |
| Saved entry on Today | KEEP | Explicit read-only original card, saved status and primary Twist this | Retains context and differentiates the state from editing |
| Diary list and original | KEEP | Existing dated list and entry identity | Visible at 00:00; existing selection links should survive |
| Clear my diary | RELOCATE | Diary options/settings menu, with existing confirmation | Global destructive action should not compete in every task footer |
| World setting on Today | RELOCATE | Collapsed Story settings after the entry/date, plus review at generation | Gives writing priority without changing outgoing world control |
| Story style and language | MERGE | One compact row of labelled selects; same two styles and two languages | Follows tester's dropdown preference; retains visible selected values and keyboard operation |
| Editable excerpt | KEEP | “Words to retell” with concise edit guidance and expandable height | Clarifies that the copied text is editable without silently rewriting it |
| Optional name correction and required named detail | RELOCATE | Contextual Advanced story options disclosure | Retains important continuity controls while reducing first-use decisions |
| Sharing disclosure and exact payload | MERGE | One plain-language sharing summary near Create story, with labelled details | Preserves informed sharing; an unlabelled eye icon alone would conceal too much |
| Reader and Add to my book | KEEP | Fantasy primary action directly after prose, ahead of optional utility panels | Book action remains fantasy-only; comedy must not gain chapter acceptance |
| Unavailable narration | MERGE | Compact Audio unavailable row; explanation on expansion | Removes a large dead section while keeping honest availability |
| Translation and source comparison | KEEP | Secondary reader utilities with concise sharing disclosure | Translation remains a separate explicit operation |
| Memory review / Confirm chapter | KEEP | Explicit review reached from Add to my book | Do not bypass reviewed facts or automatic chapter acceptance |
| Operator and paid controls | KEEP | Existing separate operator route, outside writer navigation | Unreviewed by this recording; no access-control changes proposed |

## 4. Issues ranked by user impact

| ID / severity / effort | Evidence and task consequence | Proposed fix | Observable acceptance check |
| --- | --- | --- | --- |
| UX-01 · High · M | At about 01:10–01:15, New entry is the filled primary button while Twist this is a quiet link. The tester reports too many equivalent-looking CTAs and difficulty identifying the next step. | Make Twist this the primary action after save; New entry secondary and Done tertiary. Move global clear into a labelled diary-options menu with confirmation. | A repeat tester can identify the next retelling action without help; no destructive action sits beside the primary task; original/new-entry routes still work. |
| UX-02 · High · M | Editor at 00:12 and saved view at 01:10 reuse the same question/title. The tester says the saved screen appears writable but is not. | Give the saved view a compact date + “Saved entry” heading, read-only prose treatment and visible Edit action. Keep unsaved draft, saved original and active edit states distinct. | User can tell whether typing is possible before trying it; Edit is discoverable and cancellation preserves the exact saved original. |
| UX-03 · High · S–M | Recording runs at 00:25–00:45; at 01:00 a labelled fixed transcript appears. The tester calls transcription broken. This is mock evidence, not an observed live service failure. | Show a compact “Demo: fixed transcript” state before Record/Transcribe in mock mode; make real speech transcription's availability clear. Review an actual live failure separately only with a bounded authorised session. | A tester can predict whether their speech will be transcribed before recording. No paid call is made by opening or switching modes, and mock text is never labelled live. |
| UX-04 · Medium · M | The editor occupies much of 00:12 and 00:45; status, recording and save appear in separate vertical bands. Source styles set a 310px minimum, and 300px on small screens. | Start with a smaller auto-growing composer, retain manual expansion, and place Record + status + Save in one responsive attached row. Expand the recording/transcript panel only during that task. | A short entry and Save fit together on representative desktop/mobile viewports; a long entry remains comfortable; no clipping at 320px or 200% zoom. |
| UX-05 · Medium · S | At 01:27–01:52, style and language each occupy a row, followed by a large excerpt. The tester prefers a dropdown and does not understand why the excerpt repeats the entry. | Use compact labelled native selects for the existing styles/languages. Rename excerpt “Words to retell” and add “Edit or shorten this copy. Your saved entry will not change.” Provide a small auto-growing field and optional expand. | Selection is keyboard accessible and persists through review. Editing only this copy leaves original bytes intact; comedy still excludes all fantasy context. No automatic paraphrase or new service call is introduced. |
| UX-06 · High · M | Separate tester feedback: world-sharing, Optional name correction and Keep a named detail are confusing; outgoing-code details feel unnecessary. The clip shows the sharing summary at 01:40–01:52 with exact fields collapsed. | Keep a short destination/fields/cost summary beside Create story. Put technical payload under “Sharing details” and advanced continuity under a labelled disclosure with plain examples. Show selected advanced requirements in the summary. | User can tell destination and shared scope without reading JSON, expand exact fields by keyboard, omit memory and see the resulting request. Required-name validation and prior-preview preservation still pass. |
| UX-07 · High · M | Separate feedback: Add to my book was hard to find among reader tools. This clip ends on comedy, where no book action is expected; it does not directly demonstrate this fantasy finding. Source places acceptance after reader utilities. | In fantasy preview, put Add to my book directly after prose; move translation, playback and correction to secondary utilities. Saved chapters show their saved state instead of a second acceptance. | In a new fantasy preview the action is visible before optional tools; memory review still precedes confirmation; duplicate confirm remains idempotent. No Add to my book action appears for comedy. |
| UX-08 · Medium · S | At 02:05–02:15 a large narration-unavailable block separates prose and lower tools. The tester reports excessive unavailable/fixture/storage wording. | Keep one concise source badge, e.g. “Demo · fixed example”, with an accessible explanation; compact the unavailable audio row. Consolidate repeated storage prose but retain its material warnings. | A user can distinguish demo from live and know when audio is unavailable without a large blank panel. Exact matching playback rules and personal/sample isolation remain unchanged. |

These are proposals, not implemented fixes. Severity and effort are review estimates. The only tester count is one; no frequency or conversion-loss estimate is available.

## 5. Redesigned core journey

| Step | Dominant job / primary action | Attached controls and next state |
| --- | --- | --- |
| First use | Start my diary | Existing optional world setup stays skippable; sample remains separate |
| Write | Save entry | Compact auto-growing text, Record and draft status. Save never calls a provider |
| Saved original | Twist this | Read-only original, date and explicit Edit; New entry secondary; diary options away from task controls |
| Retelling review | Create story | Words to retell, compact style/language row, concise sharing summary; optional world/memory controls remain reviewable |
| Fantasy preview | Add to my book | Text first; optional utilities secondary; then explicit memory review and Confirm chapter |
| Comedy preview | Read the retelling | Return to original is clear; no forced primary CTA and no book action |
| Return visit | Resume the selected original or saved retelling | Retain entry identity, style, language, scroll position and local state; generation is always a separate reviewed action |

Proposed wording: “Saved entry”, “Words to retell”, “Story settings”, “Sharing details”, “Advanced story options”. Keep “Twist this” as the existing product action for this scoped pass; do not introduce new styles, automatic rewriting or a new navigation system.

## 6. Shared UI rules

- One visually dominant task action per state. Use existing filled button styling for that action, quiet styling for secondary actions and navigation links for destinations. A read-only reader need not invent an extra CTA.
- Propose a compact action row with gaps drawn from the existing 12px/20px spacing. Wrap into logical groups on small screens; never force all actions into one horizontally overflowing line. Keep interactive targets at least 44 × 44px.
- Keep input borders/focus and saved prose visually distinct. Auto-growing text areas should retain a manual expansion affordance. Any proposed new minimum height must be checked against long text and 200% zoom rather than applied globally.
- An info icon must have an accessible text label, e.g. “Privacy and sharing”. Essential storage, shared-browser exposure, clearing/eviction and actual cloud destination/cost information must remain available at the relevant decision; do not hide all consent behind an eye icon.
- Consolidate explanations, not semantics: keep fixed fixtures labelled as independent of the user's words, exact outgoing fields inspectable, paid actions explicit, and missing audio unavailable. Do not remove these truths to make a demo appear more capable.
- Advanced controls must remain reachable and show a concise selected-state summary. Closing a disclosure must not silently discard an approved memory choice or send hidden unexpected fields.
- Keep the current paper, serif typography and reader contrast. Reduce vertical chrome before shrinking prose or touch targets. This recording is desktop-sized; mobile, assistive technology and 200% checks remain implementation acceptance work.

## 7. Execution order

| Phase | Findings / surfaces | Outcome and checks | Risks / boundary |
| --- | --- | --- | --- |
| A · Saved state and action hierarchy | UX-01, UX-02; EntryEditor, EntryRetellings, Today and shared diary options | Distinct saved state and obvious retelling path. Re-test save/edit/new/done, keyboard focus, exact originals and clear confirmation | No storage-schema or route changes; preserve all existing work and other thread's candidate. This is the single intended fix reported to Checkpoint 3 |
| B · Compact composition and review | UX-04, UX-05, UX-06; styles, RecordingPanel and StoryFlow | Compact responsive layout; editable excerpt meaning and sharing remain clear. Verify outgoing payload, omitted memory, required names, mode changes and stale-source guards | Presentation changes must not weaken paid admission, named-detail contract or reviewed sharing |
| C · Honest demo and reader priorities | UX-03, UX-07, UX-08; recording, reader, chapter actions | Clear mock expectations; fantasy book action precedes optional tools; compact unavailable states. Recheck source identity, acceptance/idempotency, translation and exact audio matching | No live call or provider fallback; no book action in comedy; narration remains disabled without approved matching audio |
| D · Repeat the same test | First-time and returning writer journeys | A new tester attempts save → retell → original. Observe state recognition, primary-action discovery and ability to explain what is shared | Predicted improvements become measured only after this test. No analytics infrastructure is proposed |

Implementation is not part of this evidence extraction. Keep the original recording as before-change evidence. Capture any later fix separately and label it accordingly; do not alter the recorded UI or remove mistakes to imply the first attempt was smoother. Before implementing, reconcile the proposed presentation changes with the plan/UI brief and the active P7 work. No new provider operation, commit, push or deployment is authorised by this report.
