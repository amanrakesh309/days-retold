# Blue Door · approved scope and local launch

**Historical launch instructions — this scope is now used and closed.** The first result lacked a recurring Blue Door fact, so the plan stopped after one call. New reservation **0.13952**, cumulative **9.37680**, no chapter accepted and no retry approved. See the [live result](blue-door-live-result.md). Do not rerun the launch command to obtain another allowance.

The owner approved **one four-step fictional Blue Door test**, capped at **1 additional integration credit**, retaining all **9.23728 existing credits**. The launcher and unused private setup now pin **sequence 16 / seven operations / 9.23728 / healthy NONE**. Beta and demonstration remain zero. No reservation was reset, released or resumed.

The shared absolute ceiling is **10.23728 credits**. Prepared per-stage bounds remain **0.13952, 0.34302, 0.34320 and 0.11380**, total **0.93954**, with maximum prepared cumulative reservation **10.17682**. Four successful stages would end at **11 operations / sequence 24**. Prices, rate bounds, input-manifest hash and packaged JAR pin are unchanged from the reviewed offline plan. No additional retry, service or narration/Pro request is authorised.

Fresh verification passed **32 launcher tests**, the existing **46 Python regression tests**, and **four fictional stage parse/revocation checks against the packaged JAR**. The real `--check` passed with approval true and the matching baseline. This check opens the existing H2 ledger for metadata validation, closes it and never reads a key, creates a grant, starts Spring or constructs a provider client. Real anchor bytes and reservation/counter metadata remained unchanged. `--status` reports `not_started`, `preparedBaselineMatches: true` and `liveApproved: true`.

The private directory still contains only owner-private setup and operator configuration; no started/progress/closed marker, stage directory, key or JAR snapshot was created. Its approval and price-confirmation flags are now true for this exact scope. Prior used/closed scopes were not altered. [Current preflight evidence](blue-door-approved-preflight.json) records command results and source hashes; [earlier offline evidence](blue-door-launcher-offline.json) remains historical.

Run in your local Terminal:

```sh
cd "/Users/amuyo/Documents/ChatGPT/Twisted Diary"
python3 tools/run-blue-door.py
```

Enter the Sarvam key at **`Sarvam API key (hidden):`**. Nothing appears while typing; press Enter. Keep the terminal open. The key is held only in launcher/child memory and is not saved or placed in a shell command. On stage readiness, open **http://127.0.0.1:8088/operator** in Chrome and sign in with the existing operator credentials. Verify this separate origin has an empty diary and book before saving the fictional entries; stop if it contains existing writing. Do not reset the owner's 8087 workspace.

The launcher sends no generation itself. Follow the [four-step plan](blue-door-plan.md), one reviewed generation per stage. Each completed result and its free local checks need a pass before the next one-operation child starts. That restart requires operator sign-in again. All stages keep the same overall one-hour expiry and shared cap.

For an observed, saved and verified stage, use a second terminal from the same repository:

```sh
python3 tools/run-blue-door.py --review-stage 1 --decision pass
```

Use the actual stage number, 1–4. Do not pass in advance. **Complete the final correction preview, cancel, confirm and reload before stage 4 pass**, while its child still serves the UI. A failed result needs `--decision stop`; no paid retry is included. To end the scope independently:

```sh
python3 tools/run-blue-door.py --stop
```

A used or failed scope cannot be restarted to obtain another allowance. No live server or paid request was started during this preparation; actual browser restart continuity, provider quality, latency and debit remain unobserved. P7 is not complete. No new application build was needed for this launcher-baseline change; the packaged artifact remains unchanged. No commit, push or publication was performed.
