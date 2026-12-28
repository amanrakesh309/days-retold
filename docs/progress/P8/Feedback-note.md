# P8 feedback note — draft, not sent

Product: Days Retold. Scope: fictional inputs, local demonstration packaging and previously recorded live observations. No request IDs, credentials, private diary text or raw provider responses are included.

## Observed request-format and Hindi-title issue

- Model: `sarvam-105b`, chat completions V2, maximum 768 billed output tokens, temperature 0.2, low reasoning, strict JSON schema.
- Fictional input: `मैंने प्रस्ताव नहीं भेजा।`, fantasy, `hi-IN`, world-only context `A city of lanterns at dusk, with doors that open onto unexpected streets.` No alias, facts, recap or unfinished thread was shared.
- Earlier candidate with complex title patterns returned upstream HTTP 400 / INVALID_REQUEST. The exact rejected field was not retained.
- Candidate `1390aaba1abe59e666a698058f5797c010c5058130d227db36077bf9dc0221a7` removed those patterns only from Sarvam's wire schema, retained structural bounds and added native Hindi descriptions. Its request reached parsed-story validation; HTTP 400 did not recur.
- Actual result: `STORY_LANGUAGE_MISMATCH`; which of scene title/book title failed is unknown. The previous preview and original were preserved. No model repair or automatic retry followed.
- Expected: native Hindi scene and proposed book titles, except exact reviewed proper names. User deferred further fixes. UI-to-result and provider-only latency were **not timed for this run**.

Reproduction for the final pass: use a new approved fictional scope, review the exact fields above, submit once and inspect only safe category/field diagnostics. Retain every hold and stop on a failed required check. Do not reproduce with a personal diary or print the discarded response. A useful API improvement would be a documented structured-output subset and a bounded field/category for schema rejection, without echoing user content.

## Saved local A/B/C comparison

Exact clean passage: **The Blue Door... it knocked back.** Language: `en-IN`; provider: `fixture`; actual renderer/model: `macos-system-speech`; WAV, rules version 1. These are approved existing recordings, not new synthesis.

| Arm | Voice ID | Delivery / final script | Recorded duration |
| --- | --- | --- | --- |
| A | `local-samantha-en` | Plain: `The Blue Door... it knocked back.` | 1.869660 s |
| B | `local-samantha-en` | Directed: `<whisper>The Blue Door... it knocked back.` | 2.051973 s |
| C | `local-daniel-en` | Directed: same script as B | 2.286213 s |

A/B keeps voice and words fixed; B/C keeps direction and words fixed. Local direction slows and softens the selected sentence. Actual clip hashes and approval are preserved in the bundle comparison manifest. Measured file duration/peak is engineering evidence; this phase makes no new subjective listening judgement. Provider cold latency, Pro speaker pronunciation, warnings, access and debit are **not applicable/unverified** for these local clips. Rehearsal evidence records browser loading/playback observations separately.

## Actual UI rehearsal comparison

The silent UI video uses the full saved first sample chapter: **The Architect chose the Blue Door at dusk. A paper boat waited beside the step.** This is a different, longer passage from the three short comparison WAV files above. All three UI arms keep that full passage fixed; the same local Samantha/Samantha/Daniel plain/directed/directed settings apply. Browser media time advanced and each whole passage reached Replay. This establishes matching saved playback, not independently heard quality.

In the verified take, time from Listen/Replay click until observed media progress was **232 ms (A), 369 ms (B), 337 ms (C)**. These include local UI/loading/observation time, not provider cold latency. No provider was contacted. The WebM contains no audio stream; the short local A/B/C WAV files are provided separately for owner listening. Mock comedy is a fixed independent example and does not establish that a live model faithfully retold the typed memory.

## Remaining feedback gaps

Controlled live transcription name/negation accuracy, fresh title/scene translation with exact Blue Door, current live comedy fidelity, real Pro A/B/C, physical devices and hosted/Mac-off behavior remain unfinished. Historical successes must retain their original artifact/mode scope. Do not send this note or claim beta-track eligibility without owner review and the missing evidence.
