# Blue Door launcher · offline implementation

**Historical offline checkpoint.** The owner subsequently approved the four-step scope with the preserved 9.23728 baseline. See the [approved-scope preflight](blue-door-approved-scope.md) for current authorisation and launch instructions. The observations and source hashes below remain evidence of the earlier unapproved implementation.

Implemented on 26 December 2026 under the owner's instruction to build and test offline. **Live spending is still unapproved. No Sarvam credits were used by this work.** The real launcher has not read a key, created a grant, opened the spending database or started a server/provider client.

The original **9.12258 credits remain reserved**. Read-only checks now observe **9.23728 credits, seven operations, sequence 16**, healthy `NONE`, with beta/demo at zero. The anchor was byte-for-byte unchanged across those checks. The intervening operation was already present when inspected; this report does not attribute it to the launcher. No reservation was reset, released or resumed.

## Implemented behaviour

[run-blue-door.py](../../../tools/run-blue-door.py) provides the four fictional actions in the [plan](blue-door-plan.md): accepted first fantasy, unaccepted tower fantasy, accepted continuation, then unrelated comedy and free correction rollback. The application and input manifest were not changed.

- Each stage gets a **one-operation STORY grant**, enforced by the application's existing ledger admission. The old child stops only after completion and explicit local review. A new child and operator sign-in are required for the next stage; polling alone never enables another paid call.
- All stages share the original proposed **1-credit additional ceiling**, fixed overall one-hour expiry and original operation baseline. Each grant is limited to the smaller of its prepared reservation bound and remaining overall capacity. Neither restart nor a cheap earlier result replenishes the allowance. No fifth operation or automatic retry exists.
- The future key prompt is hidden and occurs once. The key is held in launcher memory until exit and passed only in each child's environment; it is absent from arguments, logs and metadata. No real key was requested during verification.
- The fixed origin is `http://127.0.0.1:8088`, separate from the owner's 8087 diary. The launcher sends no generation request and does not open, seed or reset browser storage. An operator must first verify that 8088 is empty and review each exact fictional request, style, language, approved context and outgoing bound.
- A durable exclusive start marker prevents reuse even after a failed startup with no spend. Atomic progress/review files contain metadata only. Unexpected stage directories, stop files, prior snapshots, changed setup, counter jumps, uncertain debit, expiry and cap violations stop the scope. Reservations remain intact.
- Before each grant and child start, it rechecks the frozen fictional inputs, public JAR hash and operator-file privacy. The child runs a private read-only snapshot of the verified JAR. A concurrent replacement of the public build stops the next stage. Health readiness also requires this child's PID to own port 8088.
- A reservation closes that stage's grant while allowing its in-flight response to finish. Manual `pass` requires a saved result and the plan's free local checks; `stop` ends the sequence. **Stage 4's correction preview, cancel, confirm and reload checks must finish before its final pass**, while the UI still runs. Reviews assert operator observation; Python does not verify prose or Dexie content.
- `--stop` first writes a durable stop request, then attempts every stage revocation, preserving/reporting unsafe metadata. It still attempts revocation if the stop file cannot be written. A running parent closes its own child; the command deliberately does not signal an unverified orphan PID. A used scope cannot be relaunched.

## Observed offline verification

**78 targeted Python tests passed**: 32 new launcher tests plus 46 existing cost/one-shot/retry/transcription/comedy tests. The new tests use temporary fictional ledgers, fake child processes and mocked HTTP. Their four-stage success path reaches four reviewed operations under the original shared ceiling. Failure checks include unapproved launch, changed baseline/configuration/artifact, permissions, orphan material, foreign listener, delayed fourth response/review, skipped polling state, unexpected counters, uncertain holds, operator rejection, interruption, startup failure, stop cleanup errors, durable-progress tampering and forbidden restart/fifth stage. Fake credentials never enter the fixture files.

Reproduce the new launcher suite:

```sh
python3 tools/run-blue-door.test.py
```

The 46 regression tests are `estimate-usage`, `run-one-story`, `run-one-translation`, `run-translation-retry`, `run-hindi-key-retry`, `run-one-transcription` and `run-one-comedy`, each invoked as `python3 tools/<name>.test.py`. Unrelated checkpoint scripts were not run or modified.

[verify-blue-door-contract.py](../../../tools/verify-blue-door-contract.py) also passed against the **actual unchanged packaged JAR**. It creates four fictional stage files in a temporary directory and invokes only `LiveSession.load`, STORY admission metadata checks and revocation checks. All four parse with the expected absolute credit/operation ceilings and become inactive when renamed. It starts no Spring context, opens no ledger and constructs no provider client. Temporary material is removed afterward.

```sh
python3 tools/verify-blue-door-contract.py --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java
```

Six real CLI branches were checked, with the real anchor unchanged and the private scope still containing only unapproved setup and operator configuration:

| Command arguments | Observed result |
| --- | --- |
| `--check-plan` | `BLUE_DOOR_PLAN_VALID_OFFLINE_ONLY` |
| No arguments | Refused: `BLUE_DOOR_LIVE_APPROVAL_REQUIRED`, before any key or process |
| `--check` | Refused: `BLUE_DOOR_BASELINE_CHANGED`, before opening H2 |
| `--status` | Not started; live approved false; current 9.23728; prepared baseline mismatch |
| `--review-stage 1 --decision pass` | Refused: `BLUE_DOOR_NOT_STARTED` |
| `--stop` | Refused: `BLUE_DOOR_NOT_STARTED`; no marker created |

Safe read-only commands:

```sh
python3 tools/run-blue-door.py --check-plan
python3 tools/run-blue-door.py --status
```

`git diff --check` passed. Python **3.15.2** and Java **21.0.13.0.3** were used. The JAR remains SHA-256 `287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc`. [Machine-readable evidence](blue-door-launcher-offline.json) records the results and source hashes. The real private scope is ignored by Git; both approval and price-confirmation flags remain false. No real stage files, start marker or JAR snapshot exist there.

## Limits and readiness

The proposal remains pinned to **9.12258 / six operations / sequence 14** and a historical absolute ceiling of **10.12258**. The newer **9.23728 / seven / 16** state intentionally blocks launch. A future live authorisation must review that newer ledger, reconfirm the proposed additional cap and update the reviewed pins together; this work makes no automatic change or approval. The prepared four-call reservation bound remains **0.93954 credits**, not an observed provider debit.

No new Spring/React code or packaged asset changed, so the full application build and prior JUnit/Vitest/browser suites were not repeated for this Python-only change. Earlier proposal evidence includes two packaged-mock browser tests; it is historical evidence, not a new live test. Actual four-restart browser login, model quality, provider billing and 8088 live storage continuity remain untested. No owner browser or existing service was changed. No screenshot was taken because this work creates no UI and no browser journey was performed.

This completes the **offline launcher implementation**, not P7 or its live Blue Door evidence. Real date-gap/local-model comparisons, broader live services, verified narration/Pro access and candidate freeze remain separate work. No commit, push, deployment or publication was performed.
