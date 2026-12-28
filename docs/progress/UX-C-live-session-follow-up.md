# Days Retold · Expired grant and live-test continuation

28 December 2026 local time. This records the observed session and preparation; no paid test result is claimed.

The retained Codex tab at `http://localhost:18157/today` showed **Record disabled** and “Real transcription is unavailable in this session.” It contained the typed fictional Hinglish sentence, with Draft saved, and no recording-ready state, Transcribe button or transcript. A same-origin operator tab confirmed **Signed in as the operator**. At 19:05:13 UTC, inspection found that the one-hour grant had expired at **19:01:44 UTC**, and the launcher had correctly moved it to `closed-session.json`. Authentication and paid-processing availability are separate. The expired grant explains the processing block in this observed state; microphone capture and live recognition have not yet been tested. Typed text was not treated as captured speech.

The ledger remained healthy at **sequence 22 / 9.69484 integration credits / 10 operations**, with zero new operations from this reader session. Beta and demonstration reservations remained zero. No provider POST or automatic retry ran.

## Continuation within the existing approval

The owner's instruction to continue the tests authorises the remaining previously approved allowance. A new launcher and private UUID continue that **entirely unused** scope. The expired scope stays closed, its used marker stays in place, and its grant, candidate and operator file remain preserved. The original server was stopped through its own `--stop` marker; no other process was killed or restarted.

The continuation retains the same absolute limits: **19.69484 integration credits including all earlier holds, and 17 total operations**. This is the earlier baseline plus the same **10-credit / seven-operation** test allowance, not replenishment. Any movement from the exact unused baseline prevents this continuation from starting. An active or altered parent grant, changed operator hash, broader cap, changed source engine/helper, changed artifact, occupied port or used child scope also fails closed.

The private copy reuses the existing temporary operator password hash without displaying it. The real API key was not read or saved by the agent; the owner re-entered it at the hidden Terminal prompt. The new server reported `LIVE_SESSION_READY`, with expiry **20:12:48 UTC**. The process restart invalidated the previous browser login. The single retained Codex tab is **tab 5**, at `http://localhost:18157/operator`, waiting for the existing temporary operator password. Localhost browser storage preserved the fictional world and typed draft; no original was overwritten or deleted.

The command below has already been started successfully by the owner. Do not launch a second instance:

```zsh
cd '/Users/amuyo/Documents/ChatGPT/Twisted Diary'
python3 tools/run-reader-polish-continuation.py
```

After private sign-in, return to writing and capture the approved fictional sentence. The five-story, one-transcription, one-translation scope and no-retry rule remain unchanged; narration remains excluded. Provider actions still need explicit reviewed clicks.

## Verification and isolation

`python3 tools/run-reader-polish-live.test.py` passed **14 tests**. `python3 tools/run-reader-polish-continuation.test.py` passed **9 tests**, including unchanged parent/anchor bytes, fresh UUID, equal absolute ceilings, active parent, prior consumption, changed parent/operator, expanded scope and used child. `python3 tools/run-reader-polish-continuation.py --check` passed with the actual retained ledger before the owner started the new app; no key, grant, client or request was created by that check.

Implementation used `/private/tmp/days-retold-live-continuation-01a2b834/source`. Existing engine/helper/plan hashes matched before transfer. The sole existing implementation edit makes the reader launcher's startup instruction browser-neutral. The continuation and its tests are new files. The other **292 existing implementation files** in the verification manifest were unchanged. No frontend, API contract, server, persistence, dependency, previous unrelated launcher or candidate JAR changed. Apps on **8087 and 8093** remained healthy. The candidate remains SHA-256 `e8e37232dba2d44e51cb6e76af965e740dd0ed35df0dd047cba73ad4223fafef`, with its earlier Java/frontend/browser verification as the reference. A concurrent documentation change was detected, so the existing live-testing document was left unchanged; this new report records the continuation separately.

The earlier zero-key Codex fixture check observed protected-cookie login on localhost, persistence after reload and reuse from another tab. Those observations do not establish a general sign-in failure at other addresses. No cookie security setting changed.

See [metadata-only continuation evidence](UX-C/live-continuation-evidence.json). Live quality, physical microphone capture, transcription accuracy, provider debit and P7 freeze remain pending observations. Distinguishing expired processing access from microphone failure remains a UI follow-up.
