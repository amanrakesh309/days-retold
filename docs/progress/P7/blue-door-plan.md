# Blue Door continuity · approved fictional live-test scope

**Latest outcome: scope closed after stage 1.** One fantasy returned and saved, but its acceptance review proposed zero recurring facts. The remaining three calls were not run under the plan's stop condition. New reservation **0.13952**, cumulative **9.37680**, operations **8**, sequence **18**. No chapter was accepted and no retry is authorised. See the [live result](blue-door-live-result.md). The approved limits below remain the historical scope definition, not permission to restart it.

**Owner approved — local launch pending.** At most **four story generations under a shared 1-credit total additional integration cap**, retaining every existing **9.23728 credit**. The absolute approved ceiling is **10.23728 credits**. The prepared requests have a conservative total reservation bound of **0.93954 credits**, cumulative **10.17682**. Actual provider debit is not established by those holds. No live grant, key entry or paid request has occurred during this rebaseline.

**Approved baseline: 9.23728 credits / seven operations / sequence 16, healthy NONE.** The owner explicitly authorised this rebaseline after offline implementation. The earlier 9.12258 remains included. No amount was reset or refunded; future baseline changes still fail closed. See the [approved-scope preflight](blue-door-approved-scope.md), with the earlier [offline evidence](blue-door-launcher-report.md) preserved as history.

## Isolated fictional workspace

Prepare the future live app on **http://127.0.0.1:8088**, using the same existing spending ledger but a different browser-storage origin from the owner's http://127.0.0.1:8087 diary. Verify onboarding/empty diary and book before any write. If there is existing content at that origin, stop and review; never clear it automatically. A normal new tab on the owner's origin shares IndexedDB and is not isolation. Do not reset, edit, seed or change the world of the owner workspace.

The dedicated [four-stage launcher](../../../tools/run-blue-door.py) is implemented and tested offline. It has not been activated for live work. No entries were inserted into any owner browser, no real API key was read, and no real live grant/paid client/request was created by this work. Current one-shot commands must not be reused: their watcher closes after the first new operation. The new launcher uses four separately reviewed **one-operation grants**, each enforced by a restarted server, with one shared non-replenishing ceiling and one fixed one-hour expiry. It waits for manual review before starting another stage and closes on uncertain/error state. Each stage needs operator sign-in again. One hidden key input would remain in launcher memory across those children, then be cleared on exit. The server service gate remains generic STORY; review each actual entry/style/language/context before sending.

## Fictional inputs

These reuse the authored [book sequence fixture](../../../fixtures/book-sequence.json), independently of personal entries and public sample state. [Machine-readable inputs](blue-door-inputs.json) contain no expected live responses. That frozen preparation manifest, including its historical `proposalOnly` marker, stays byte-for-byte unchanged; live authorisation is recorded separately in the reviewed scope and private setup.

**World:** A lantern city where hidden doors appear at dusk.

| Entry | Original to save locally |
| --- | --- |
| 1 · Chosen idea | I had three ideas. I chose one and called it the Blue Door. |
| 2 · Rejected idea | I drew a red tower on the back of an envelope. |
| 3 · Sharing the story | Aaj pehli baar kisi aur ne meri banayi hui kahani suni. |

Use **English output** for all four calls. Entry 3 deliberately retains Hinglish input for an observed handling comparison. No transcription, translation or narration request is included.

## Four paid actions, with free local checks between them

| Call | Paid generation | Required local review/result | Reservation bound |
| --- | --- | --- | ---: |
| 1 | Entry 1 · Epic fantasy | Review third person, facts, proposed identity and one usable Blue Door recurring detail. Accept only the approved memory. Book: **1 chapter**. | **0.13952** |
| 2 | Entry 2 · Epic fantasy | Review the tower preview, then leave it **unaccepted**. Book: **still 1**; no tower in approved memory. Rejection does not refund generation. | **0.34302** |
| 3 | Entry 3 · Epic fantasy | Before sending, inspect the approved alias and Blue Door fact, recap and thread; rejected tower and unrelated data must be absent. Review output, accept, repeat local confirmation/reload, and test another tab accepting the same take. Book: **exactly 2**, without another generation. | **0.34320** |
| 4 | Entry 3 · Dry comedy | Verify only excerpt/style/language leave the browser. Reopen the saved comedy; no chapter is added. This take is the unrelated comedy whose preservation will be checked during rollback. | **0.11380** |

Stop rather than spending again if a result fails, times out, has invalid shape, lacks a usable Blue Door fact, includes inappropriate/rejected material, or the next actual outgoing request does not match the prepared shape/budget. A first-result recap mentioning the door is not equivalent to the intended recurring-fact check. The memory UI can edit identity/recap but cannot invent/edit a missing proposed recurring fact. Do not silently repair that by paid regeneration. If the rejected tower appears despite a clean third outgoing request, distinguish provider invention from outgoing-context contamination and report it honestly.

Acceptance, repeated confirmation, leaving a preview unaccepted, saved reading and reload cost **zero provider credits**. A UI acceptance retry is not permission to click Create story or regenerate. Keep each paid request's new hold and usage separately; preserve uncertain charges and stop the remaining sequence on uncertainty.

## Free source-correction rollback

After calls 1–4 and saved-state checks, edit **only fictional Entry 1** to:

> A corrected fictional first memory.

Preview the impact: **two chapters** should be removed. Cancel once and verify the book remains at two chapters. Then review and confirm the correction within this disposable fictional test workspace. Expected final state:

- Three original entry records remain; Entry 1 is revised and Entries 2/3 are unchanged.
- Book has **zero chapters** and restored empty approved memory.
- The fictional world remains.
- Dependent fantasy material, including the unaccepted tower preview, is removed.
- Entry 3's saved comedy remains readable because that original was not edited.
- No generation, translation or audio call is needed for the correction or verification.

The fourth paid call is needed to establish same-workspace unrelated-comedy preservation. The core accepted-door/rejected-tower/continuation path alone is three calls, but does not supply that fourth check. Existing personal comedy must not be imported into this fixture.

Complete all these free rollback/reload checks **before passing stage 4's review**, while its child still serves the UI. Final review closes that server and all grants. A pass is an operator assertion that the browser result and checks were observed; the launcher never inspects or exports diary content.

## Conservative cap calculation

The existing reviewed [public pricing](https://docs.sarvam.ai/api/getting-started/pricing) basis is INR 10/25 per million input/output tokens, excluding GST. The app reserves twice those reviewed rates at the owner's confirmed INR 1/credit conversion and no special minimums. This rebaseline does not change rates or make a paid price probe. Each call caps billed output, including reasoning, at **768 tokens**.

Calls 1 and 4 use the exact prepared fictional inputs and current complete serializer. Calls 2 and 3 cannot be exact until the first approved live memory exists. Their bounds therefore allow one fact with maximum lengths: alias 80, fact name 80, fact text 160, recap 240 and thread 160 code points; fixed world and no name hint. A five-character template is replaced with all 720 possible memory code points at a deliberately generous 14 serialized bytes per scalar, covering both nested JSON string levels, including escaped surrogate-pair representation. The longest fact-kind value is included. This is a structural reservation bound, not a forecast of actual token usage or provider debit.

| Call | Complete input bound | Billed output bound | Reserved credit subunits |
| --- | ---: | ---: | ---: |
| 1 | 5,056 | 768 | 139,520 |
| 2 | 15,231 | 768 | 343,020 |
| 3 | 15,240 | 768 | 343,200 |
| 4 | 3,770 | 768 | 113,800 |
| **Total** | | | **939,540 = 0.93954 credits** |

The corresponding public-rate upper calculation is **INR 0.46977 ex-GST**. The approved 1-credit cap is shared by all four calls, not granted separately for each. Check every exact outgoing bound and cumulative remaining limit before dispatch. If all four complete successfully without a review/stop, the expected operation count is **11** and sequence **24**, from baseline seven/16. No fifth call or paid retry is included even if money remains below the cap. [Cost metadata](blue-door-costs.json) records the formula and assumptions.

## Offline evidence and remaining limits

At proposal preparation, a fresh packaged-mock rehearsal passed **two browser tests in 3.0 seconds**: the existing Blue Door sequence/rollback/comedy-preservation test and concurrent two-tab acceptance. Browser profiles were disposable; no real key or live grant was supplied. The mock test uses a virtual clock for its date gap. The isolated mock server was stopped afterward. The real anchor at that historical check was **sequence 14 / six operations / 9.12258 credits / not stopped / NONE**, beta/demo zero. The owner reader was already not listening when preparation began; no owner app was started or changed. The newer launcher checks observed and preserved **sequence 16 / seven operations / 9.23728 credits**; those checks do not attribute the intervening operation to this task.

Reproduce the existing fixture oracle against a separately started keyless mock JAR on port 18092:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" npm --prefix web run test:e2e -- p5.spec.ts --grep 'T09|T11 two tabs'
```

[Preparation evidence](blue-door-preparation.json) distinguishes this mock proof from live model quality. The current JAR hash remains `287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc`; application code was not changed for preparation, so unrelated full builds were not repeated.

This same-day live scope cannot establish an actual several-day gap (T10); do not change the Mac clock or invent dates. A real Ollama Blue Door comparison has not been performed by this preparation. Full provider-side T13 omission would require another generation and is excluded; a free outgoing-field inspection is only partial evidence. No Hindi translation, voice, hosted/device journey, full T07/T30/P7 completion or Pro A/B/C evidence is claimed. Pro access/pricing remain unconfirmed, and this authorisation covers only the four text generations above. Candidate freeze and publication remain pending.
