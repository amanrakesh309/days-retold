# Blue Door live test · stopped after the first result

**Follow-up:** the [named-detail instruction change is now verified offline](blue-door-offline-fix.md), with a separately tested candidate and one-call retry proposal. The live observations below remain unchanged; no further Sarvam request has run.

**One approved English fantasy call succeeded and saved locally; the four-step test stopped at its stage-one quality gate.** The acceptance review displayed **“Recurring details · 0 of 3” / “No recurring details.”** The door appeared in the recap, but there was no usable recurring Blue Door fact to carry into the later continuity test. The reviewed plan explicitly requires stopping here. No chapter was accepted, no paid retry was attempted and stages 2–4 were not started.

## Observed browser journey

Native Chrome was used on the dedicated **http://127.0.0.1:8088** origin. Operator sign-in was visibly confirmed. Before any fictional write, Diary and My Book were empty and Today showed first-run world selection. The exact fixed fictional world and first entry from the [approved plan](blue-door-plan.md) were saved locally. The original owner origin at 8087 was not edited or reset.

Before dispatch, the UI's exact outgoing fields contained only the reviewed first excerpt, fantasy style, English language and fixed setting. There was no name hint, alias, previous chapter, sample memory or unrelated writing. The real stage-one grant matched the approved **9.23728 / seven operations / sequence 16** baseline, **0.13952-credit** stage bound and **one-operation STORY** limit. Its expiry matched the launcher's unchanged overall expiry, and its verified child owned port 8088.

Exactly one **Create story** click produced a saved third-person Sarvam 105B fantasy. The acceptance dialog was opened for inspection, then **Cancel** was chosen because its recurring-detail count was zero. No identity/recap edit or invented recurring fact was used to bypass that result. Reload reopened the saved preview. Diary still showed the original unchanged, and My Book still showed the empty-book state. One fictional original and its unaccepted preview remain browser-owned.

## Credit reservation and provider usage

| Application budget metadata | Observed |
| --- | ---: |
| Previous integration reservation retained | **9.23728 credits** |
| New stage-one reservation | **0.13952 credits** |
| Cumulative integration reservation | **9.37680 credits** |
| Approved additional cap for the sequence | **1 credit total** |
| Absolute approved ceiling | **10.23728 credits** |
| Unused capacity in the closed scope | **0.86048 credits** |
| Operations / sequence | **8 / 18** |
| Beta / demonstration reservation | **0 / 0** |

The new hold exactly matches the prepared first-request bound. All previous amounts remain reserved. No refund, reset, reconciliation or ledger continuation occurred. The ledger itself is healthy, not stopped, reason `NONE`; the **launcher** is stopped because its operator review failed. Unused scope capacity is not a new retry authorisation.

The authenticated provider **Token Factory Logs** page was inspected read-only and refreshed once. Its latest row shows **200 Success**, **Sarvam 105B**, **439 input → 190 output tokens**, **7% cached**, and **797 ms total**, at displayed time **26 Dec, 23:35:25**. That duration is the provider's log total, not measured browser-to-app latency.

The separate Usage view for **Nov 27–Dec 26** displays **1.3K input tokens, 639 output tokens, 32 cached input tokens and ₹0.03 spend**. This is the rounded aggregate for the four story rows in that period, including earlier calls. **It does not establish this one call's exact debit**, and neither it nor the application reservation should be reported as that debit. No payload/raw response was opened, no CSV was exported and no credential value or account balance was recorded. [Sanitised result metadata](blue-door-live-result.json) records the observations.

## Closure and limits

After completion, `--review-stage 1 --decision stop` was recorded. The parent wrote its closed marker and shut down its child. The first grant is archived, its attempt marker is preserved, and **port 8088 is no longer listening**. No stage-two/three/four directory exists. No second operation, fifth call, automatic restart or paid retry is authorised. The already-used setup is preserved rather than cleared or rebased again.

Read-only inspection of the actual pinned JAR confirmed that it already includes the named recurring-person/place/object instruction and the general `detail:null` allowance. A null detail is legitimate for some stories; structural validity alone therefore does not establish success for this particular continuity test. This result is a **live quality failure against the Blue Door gate**, not evidence that storage lost an approved fact or that an older prompt build ran. No raw response was read to diagnose it.

The accessibility excerpt ended at 500 characters, but that alone does not prove stored-story truncation. No truncation claim is made. The renderer uses the stored scene directly; provider-reported non-`stop` completion is rejected before parsing. A useful offline follow-up would check long-scene preservation and the named-entry/null-detail path before considering any prompt or policy change. Any changed prompt needs fresh request bounds and build verification before a separately approved live attempt.

Rejected-tower exclusion, continuation acceptance, duplicate acceptance, comedy preservation and source-correction rollback remain **untested live** because the prerequisite failed. No real date-gap, local-model comparison, narration, Pro, hosted/device or P7-completion claim is made. The application and packaged JAR were unchanged, so no new build or application suite was run for this live observation. The JAR remains SHA-256 `287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc`. No commit, push, deployment or publication was performed.
