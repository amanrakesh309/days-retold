# Which actions use credits

**Latest retained total: 9.69484 integration credits / ten operations / sequence 22 / healthy NONE.** The single named-detail Blue Door retry added **0.16386**; the prior **9.53098** remains intact. It returned/saved one proposed fact but was left unaccepted for place-grounding review. Scope closed, no further paid work approved; a keyless 8088 reader reopens the saved result with zero additional operations. [Latest usage evidence](blue-door-contract-retry-live-result.md). Earlier checkpoints below are historical.

This guide separates published price formulas, the application's conservative reservations, and observed provider billing. The owner confirmed standard public pricing, INR 1 per credit and no special minimums. The application's current reservation rates are twice the reviewed public ex-GST rates. A reservation is retained capacity in our own ledger; it is not a Sarvam charge or a provider-balance measurement. GST is not established by that multiplier. Private usage reviews found the successful story's token counts and rounded spend, one successful 698-character Hindi translation reported at INR 1.40 rounded, and one Saaras v4 transcription reported at 0.5 minutes / INR 0.25 rounded. Exact debit precision and earlier failed-call billing remain unverified.

## Actions and reuse

| Action | New provider request? | Budget consequence |
| --- | --- | --- |
| Write, save or edit an original; choose a world; browse the diary | No | Zero provider credits. |
| Create fantasy or comedy, or regenerate a preview | Yes, once per explicit action | Full prompt input plus billed output/reasoning tokens. Rejecting the preview does not undo the request. |
| Read a saved story again or reload it | No | Zero new provider credits. This was observed for the first live preview. |
| Translate a saved scene into the alternate language for the first time | Yes | Count the complete selected scene. It does not need the full diary, title or world setting. |
| Switch between a saved English scene and its matching saved Hindi translation | No | Observed with the live Hindi result after reload and a keyless restricted-server restart. The ledger stayed at four operations; no new reservation was made. |
| Regenerate the English scene and translate the replacement | Two new actions | The new story costs tokens; its new translation costs characters. The old translation cannot be attached to changed prose. |
| Record locally, stop or cancel before Transcribe | No | Zero provider credits. |
| Explicitly transcribe a recording | Yes | Validated audio duration, conservatively rounded upward to whole seconds. A new explicit retry is another potential charge. |
| Accept a chapter, review memory or apply a local correction | No | Zero provider credits. A later regeneration is a separate paid action. |
| Listen to an approved local sample or replay exact cached audio | No | Zero new provider credits. |
| Request fresh narration | Disabled for this live setup | Pro access/rate/voices are unconfirmed. No automatic public-voice fallback. |

Local corrections and regeneration invalidate derived content only under the existing revision rules. Do not translate speculative versions repeatedly: review the English scene first, then translate the version you intend to keep. A failed or uncertain provider request retains the reservation and pauses further spending; restarting is not a refund. No automatic retry is enabled.

## Current numeric limits

Published PAYG prices are [INR 10/25 per million story input/output tokens, INR 2 per 1,000 text-translation characters, and INR 0.49 per transcription minute billed by second](https://docs.sarvam.ai/api/getting-started/pricing), excluding GST. Cached-token discounts are not assumed by our conservative story reservation. Reasoning counts toward billed output. Story pricing is introductory through the end of 2026; recheck rates before future planning.

| Use case | Public-rate calculation excluding GST | Application reservation at current rates | Observation |
| --- | --- | --- | --- |
| First live English story | **473 input + 235 output tokens**, cached input 0; calculated **INR 0.010605** | **0.14294 credits** retained | Provider log: HTTP 200, 980 ms total. Dashboard displays **INR 0.01** rounded. Saved story survives reload. |
| Single live English dry comedy | **200 input + 132 output tokens**, cached input 0; calculated **INR 0.0053** | **0.11364 credits** retained | Provider log: HTTP 200, 943 ms total. Token Factory shows aggregate INR 0.02 rounded for both story calls, not isolated comedy debit. Saved comedy survives reload/keyless restart; original and earlier fantasy/Hindi reopen. |
| Single Blue Door named-detail retry | **656 input + 107 output tokens**, cached input 0; calculated **INR 0.009235** ex-GST | **0.16386 credits** retained; cumulative **9.69484** | Provider log: HTTP 200, 656 ms total. One proposed fact survives reload/keyless restart; no chapter accepted. Aggregate **INR 0.04 across six story rows** is not the isolated debit. Scope closed. [Evidence](blue-door-contract-retry-live-result.md). |
| Requested Hindi translation, **698 units** | **INR 1.396** forecast | **2.792 credits** retained | One attempt under the approved **3-credit** cap returned app HTTP 503. No Hindi saved. Provider charge unverified; spending paused. |
| Approved single Hindi retry, **698-unit scene** | **INR 1.396** forecast | **2.792 more credits** retained | Provider HTTP 403 / `INVALID_API_KEY`; no Hindi saved, no additional retry. New cap 3 credits respected; charge unverified. |
| Separately approved fresh-key Hindi retry, **698 units** | **INR 1.396** forecast; provider displays **INR 1.40 rounded** | **2.792 more credits** retained | Succeeded, saved, survives reload, reopens with paid services disabled. Provider usage confirms Mayura v1 formal and 698 characters. |
| Translation up to **250 units** | Up to INR 0.50 | Up to **1 credit** | Planning bound, not a new test. |
| Translation up to **750 units** | Up to INR 1.50 | Up to **3 credits** | Unit 751 exceeds this conservative cap. |
| One live transcription, **30 billed seconds** | INR 0.245 calculated; provider displays **INR 0.25 rounded** | **0.49 credits** retained | Succeeded under the **0.5 additional-credit** cap; provider usage shows **Saaras v4 / Real-time / 0.5 minutes**. Owner-approved product-name correction saved locally and survives reload, with zero additional requests. Full spoken-content fidelity remains unverified. |

The app conservatively uses UTF-16 units for translation. Spaces and punctuation count; visible glyphs, words and source bytes are different measures. For the measured English scene, code points and UTF-16 units both equal 698. The first translation grant started from the preserved 0.14294-credit story baseline and allowed at most 3 additional credits. After that first failure, the cumulative reservation was **2.93494 credits** across two operations. The next approved retry increased it to **5.72694** across three operations. The separately approved fresh-key retry succeeded, bringing retained holds to **8.51894 credits** across four operations. The single transcription then succeeded, adding **0.49** and bringing holds to **9.00894** across five operations. The separately approved English comedy added **0.11364**, bringing current holds to **9.12258 credits across six operations**, anchor sequence fourteen. No amount was refunded or reset. All grants are closed; the restored reader has no key or enabled paid operations. The ledger itself is not stopped after the completed operation. Old uncertain operations and all their amounts remain retained.

[Provider usage review](provider-usage-review.json) distinguishes two Sarvam views: Token Factory Usage/Logs show the story, while API Usage showed no usage for November 27–December 26 at inspection. An empty view does not prove a failed translation was free. The story's INR 0.010605 is arithmetic at the published rate; only the rounded INR 0.01 display was observed. Exact account debit, tax and final billing are not established. The 529 ms translation duration is browser-to-app resource timing, not isolated provider latency. No exact upstream failure status was retained by the version used for that attempt.

The current Mayura request limit is 1,000 characters, and the app's story scene limit is 800 code points. Those validation ceilings are not spending approvals. The actual cap check is performed before dispatch using the exact input. [Mayura API contract](https://docs.sarvam.ai/api-reference/text/translate-text).

## Check a proposed action offline

These commands accept counts only. They never read source text, a key, the environment, a ledger or the network, and never authorise spending:

```sh
python3 tools/estimate-usage.py translation --characters 698 --cap 3
python3 tools/estimate-usage.py transcription --seconds 30 --cap 1
python3 tools/estimate-usage.py story --input-token-bound 5227 --output-token-bound 768 --cap 1
```

For stories, use a bound for the entire serialized prompt including instructions, schema, world/memory and model overhead. The app uses serialized UTF-8 bytes plus overhead as a conservative token bound; a diary's character count alone is insufficient. The last command reproduces the first story's reservation arithmetic, not its actual provider token usage.

## Keep future use bounded

1. Review the exact input and estimate its service-specific units before enabling a request.
2. Choose the smallest needed service allowlist and a reviewed session cap. Preserve the existing ledger identity, reservations and independent anchor.
3. Reserve atomically before sending. A duplicate action ID does not send twice. Keep timeout/uncertain debits for review.
4. Reuse saved exact results rather than regenerating or retranslating to demonstrate the same content.
5. Compare the individual provider usage amount with the reservation after a live check. Keep balances, credentials, request IDs and diary text private. The reviewed translation response schema does not itself expose a billed-amount field; the current adapter also does not retain actual story token usage.

The planned application allowances remain 30 integration, 20 beta evaluation and 40 demonstration credits. Each test still needs its approved scope; unused capacity is not blanket permission. The ledger limits this app. [Sarvam's organisation balance is shared across keys/workspaces and has no per-key/workspace cap](https://docs.sarvam.ai/api/platform/faq), so other applications can spend outside this ledger. Hosted volume/rollback protection and exact account debit checks remain separate verification work.

## Approved retry — scope used and closed

The owner approved the [retry plan](translation-retry-plan.md): one new Hindi-only attempt capped at 3 additional integration credits, plus continuation of the reviewed pause while retaining all 2.93494 credits. The review was applied and one request ran after operator sign-in. The provider rejected the key with HTTP 403 / `INVALID_API_KEY`; no Hindi was saved. The grant is closed, its used-attempt marker is retained and spending is paused again. No refund, reset or further retry is included.

After that rejected-credential retry, the cumulative retained total was **5.72694**, across three operations. Its hold stayed below the approved additional 3-credit cap and the absolute 5.93494-credit ceiling. [That usage review](retry-provider-usage-review.json) showed no reported translation entry at the time; it remains historical evidence, not a claim that failed calls are always free.

## Successful fresh-key translation — saved reuse costs no new request

The owner separately approved a fresh-key retry with **3 additional integration credits**, retaining the prior **5.72694**. Exactly one translation succeeded. The new application hold was **2.792**, and the current total is **8.51894**. [Provider usage](fresh-key-usage-review.json) reports **698 characters / Mayura v1 formal / INR 1.40 rounded**. The displayed figure agrees with the INR 1.396 public-rate calculation at two-decimal precision; it does not establish invoice precision or tax treatment.

Switching back to English, reloading, reopening Hindi and reopening it again after a keyless server restart left the ledger at **four operations and 8.51894 credits**. Saved exact translations can therefore be reused without a new request. The Hindi remains paired with the same scene; its source title and original remain unchanged. Full translation fidelity still needs a dedicated review; some visible wording is awkward. The one-operation grant is closed, the live server was stopped and no more paid work is authorised by this scope.
