# Days Retold · Live reader and transcription checks

28 December 2026 local time. **Live run held for story-quality fixes.** One owner-initiated transcription and four story operations completed. The paid grant was closed after the comedy quality failure; no repair request, retry, fallback, Hindi generation, translation or narration followed.

## Observed outcomes

| Check | Observation |
| --- | --- |
| Transcription | The owner completed transcription and insertion before agent control resumed. The editor contained the inserted text, and the ledger had exactly one newly completed operation. The entry was saved locally before separate fictional test entries were created. There was no duplicate transcription request. |
| Controlled speech accuracy | **Not verified.** The owner used a different recording from the prepared fictional name/negation script. The assistant did not receive, export or listen to that recording. Inserted text and a completed operation establish the processing path, not word-for-word accuracy. |
| First fantasy | The configured Sarvam 105B path returned a physical Blue Door with a spatial action. The separate proposed fact was grounded in the scene. Only the fictional excerpt, setting and explicit place requirement were in the reviewed outgoing fields. |
| Memory review | Cancel preserved the preview and restored focus to Add to my book. The first fictional chapter was then accepted after inspecting the proposed identity, fact and recap. The book showed one chapter. |
| Unaccepted preview | A fictional tower preview was generated but not accepted. My Book still showed one chapter. The next request contained only the approved alias, Blue Door fact and recap; the rejected tower was absent. |
| Fantasy continuation | The new scene retained the approved identity and physical door, incorporated the new heard-story event and did not introduce the rejected tower. The second fictional chapter was accepted, survived reload, and the saved preview had no repeat Add action. The book showed two chapters. |
| Recap quality | **Issue:** the continuation's proposed recap repeated the previous recap, missing the new listener event. It remained consistent with actions also depicted in the new scene, so it was accepted unchanged for this fictional test. This is a quality limitation, not evidence of complete live continuity readiness. No recap repair call ran. |
| Comedy context | The visible outgoing request contained only excerpt, comedy style and English language. No fantasy world, alias, facts, recap, thread or required detail was included. Comedy had no book action. |
| Comedy quality | **Failure:** the result invented an unprovided multi-week backstory and displayed uppercase sound-cue words in prose. The grant was closed immediately after review, without regeneration. |
| Restricted reading | Reload after closing the grant preserved the saved result. New translation was disabled. Two accepted fictional chapters remain for review; no chapter deletion or rollback was performed. |

The first three story calls were fantasy; the fourth was comedy. Approximate instrumented UI action-to-visible-result times were **1.326 s, 7.145 s, 1.337 s and 1.026 s** respectively. These are local browser observations, including UI work, not provider-only latency or hosted/device benchmarks. Models are the configured `sarvam-105b` and `saaras:v4` paths; no provider dashboard or billing export was inspected.

A screenshot of the fictional live comedy reader was captured and inspected in the browser session. No screenshot, recording, original diary text or raw provider body from the owner's transcription was written to repository evidence. The spoken material was not reused for the story-generation checks.

## Spending and closure

The new reader-test allowance was **10 integration credits / seven operations**. Its expired predecessor used zero operations and remains closed. The retained baseline was 9.69484 credits / 10 operations / anchor sequence 22.

At closure the ledger was healthy, with reason NONE, at **10.697307 retained integration credits / 15 operations / sequence 32**. This run therefore added **1.002467 reserved credits across five operations**, including **0.375667** for the owner's transcription. Beta and demonstration reservations remain zero. These are conservative application holds; exact provider debit is unverified. No hold was refunded, reset or released.

The continuation's `live-session.json` was moved to its closed-grant path through the existing revocation helper. Its used marker is preserved and it cannot restart or replenish itself. The server remains available for saved reading, with processing disabled. The ledger's global stopped flag was not changed. Apps on 8087 and 8093 were observed healthy and were not restarted.

The standalone Hindi negation scene and Hindi translation were deliberately deferred under the reviewed stop-on-quality-failure rule. Controlled speech accuracy, actual duplicate confirmation, confirmed chapter rollback, new narration, physical-device/hosted access and Mac-off verification remain unobserved in this run. Earlier offline duplicate/rollback coverage is not relabelled as live evidence.

## Offline diagnosis without credits

An independent fictional probe used the unchanged packaged JAR, extracted into `/private/tmp/days-retold-live-quality-01a2b834`. It compiled `ProbeStoryBoundary.java` with the packaged classes/dependencies, then ran it without Spring, a provider key, client, ledger or network request:

```text
javac -cp '<work>/classes:<work>/lib/*' -d '<work>/probe-classes' '<work>/ProbeStoryBoundary.java'
java -cp '<work>/probe-classes:<work>/classes:<work>/lib/*' com.twisteddiary.providers.sarvam.ProbeStoryBoundary
```

The probe confirmed that the current response validator rejects bracketed sound markers but accepts bare uppercase sound words. It also accepts an unprovided duration structurally; it is not a semantic checker. The detailed meaning/choice/negation rule is appended to the fantasy prompt but is absent from the comedy prompt. Shared cue guidance lists raw sound names. These findings identify concrete hardening work; they do not prove that a prompt change alone will fix model quality.

The shared backend and prompts were left unchanged while the other thread remains active. Recommended next changes are to share factual/negation constraints across styles, make cue-field separation explicit, add careful coverage for prose cue leakage, and warn when a continuation recap simply repeats the prior one. Returned prose must not be silently rewritten or repaired through a second provider call.

## Verification and preservation

Fresh checks passed **14 original-launcher tests** and **9 continuation tests**. Final health checks passed for the reader app and the two preserved apps. The active grant was absent, its closed copy remained, and the candidate SHA-256 was unchanged: `e8e37232dba2d44e51cb6e76af965e740dd0ed35df0dd047cba73ad4223fafef`.

No implementation file changed during this live execution pass. Relative to the pre-live source manifest, the previously recorded reader-launcher startup-message change is still the sole existing-file edit; the other 292 existing implementation files remain unchanged. Earlier concurrent documentation edits were preserved. The [reader polish report](UX-C-report.md) records the candidate's earlier 178 JUnit, 297 Vitest, 82 mock browser and 13 packaged-scenario verification; those suites were not rerun or represented as live model checks here.

See [live metadata](UX-C/live-results.json), [offline probe findings](UX-C/offline-quality-probe.json) and [session continuation history](UX-C-live-session-follow-up.md). **P7 quality/freeze remains on hold.**
