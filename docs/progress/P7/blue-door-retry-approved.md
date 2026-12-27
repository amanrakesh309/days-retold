# Blue Door · single English retry approved

**Latest outcome: this scope is now used and closed.** The single retry returned/saved but again lacked a recurring Blue Door fact. No chapter was accepted. New reservation **0.15418**, cumulative **9.53098**, nine operations / sequence 20. No further retry is approved. See the [live result](blue-door-retry-live-result.md); the launch instructions below are historical and cannot reopen the allowance.

**Approved and prepared; owner key entry/start pending.** This scope permits one English fantasy regeneration of the existing first fictional Blue Door entry, capped at **0.2 additional integration credit**, retaining all **9.37680 credits**. It does not reopen the earlier four-step scope or authorise another paid retry.

The new unused scope pins **sequence 18 / eight operations / 9.37680 / healthy NONE**. Its outer absolute ceiling is **9.57680**. The actual one-operation STORY grant is tighter: **0.15418**, cumulative **9.53098**, matching the updated serializer's input bound **5,789** and **768 billed output tokens including reasoning**. A successful request would advance to **nine operations / sequence 20**. Existing confirmed public-rate/no-minimum terms are retained.

The tested candidate remains SHA-256 **`9a657e3bc341c9c9839be517a93545b529922890a601b4360ad10cdbd8e8bf64`**, at `runtime/p7-blue-door-fix/candidate.jar`. The ordinary reader JAR and the closed original Blue Door scope remain unchanged. The new private directory `runtime/p7-blue-door-retry` has only approved setup and unchanged operator configuration. No key, grant, start marker, stage directory, child process or private JAR snapshot has been created there.

## Owner command

Run in your local Terminal:

```sh
cd "/Users/amuyo/Documents/ChatGPT/Twisted Diary"
python3 tools/run-blue-door-retry.py
```

Enter the Sarvam API key at **`Sarvam API key (hidden):`**, then press Enter. Nothing displays while typing. It is held only in launcher/child memory, never placed in arguments or saved. Keep the terminal open and return once **Stage 1/1 ready** appears. Operator sign-in is at **http://127.0.0.1:8088/operator**; the agent may use the existing test credential as authorised by the owner. No plaintext credential was written into configuration, code or reports.

The same 8088 browser workspace should still contain the original fictional entry, chosen world and previous unaccepted preview, with zero chapters. Do not reset it. Review the exact original, fixed world, fantasy and English again. Send no old scene, name hint, facts, recap or thread. The launcher sends no story request automatically. The owner 8087 workspace remains separate.

After one valid result, verify an exact named Blue Door place and grounded fact in `proposal.detail`. If absent, incorrect or contaminated by the structure example, stop without another generation. If valid, explicitly confirm once locally, reload and verify one chapter and its approved fact, with the original unchanged. Finish these free checks while the child still runs, then record the reviewed result in a second terminal:

```sh
python3 tools/run-blue-door-retry.py --review-stage 1 --decision pass
```

Use `--decision stop` for a failed quality review. Independent stop is `python3 tools/run-blue-door-retry.py --stop`. A used or failed start cannot be resumed for a second allowance. No stage 2 exists. Both pass and stop close the scope after review; the key is cleared and the child stops.

## Verification and limits

**91 Python tests passed:** 78 previous regressions and 13 retry cases. The new cases prove one child/grant, exact baseline and bound, no stage-two command, no restart after success/failure/interruption, unchanged holds, orphan-stage refusal, artifact/manifest/engine tamper refusal and execution of verified engine bytes even if its source path changes afterward. The common engine derives stage counts from its fixed scope configuration while retaining the original four-stage defaults.

Pure Java packaged-parser checks passed for both the original four fictional grants and **one fictional retry grant against the actual candidate**. The retry's metadata loads with the expected cumulative credit and operation ceilings, then becomes inactive after revocation. No Spring, ledger or provider client is used by this probe:

```sh
python3 tools/verify-blue-door-contract.py --retry --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java
```

Real `--check-plan`, `--check` and `--status` passed. The ledger check opens/closes existing H2 metadata, with the anchor bytes and all reserved amounts unchanged. Status is `not_started`, `preparedBaselineMatches: true`, `liveApproved: true`. No API key was read and no server/provider request was made. Python **3.15.2** and Java **21.0.13.0.3** were used; `git diff --check` passed. [Preflight evidence](blue-door-retry-approved-preflight.json) records results and source pins.

No application code or candidate artifact changed during this launcher preparation, so the earlier [157 JUnit / 275 Vitest / 64-browser offline verification](blue-door-offline-fix.md) remains matching candidate evidence. Actual retry model quality and billing remain unobserved. The STORY grant restricts service, operation count and cost; exact content/style/language still require browser review. Live continuity, other services, Pro and full P7 completion remain pending. No commit, push, deployment or publication was performed.
