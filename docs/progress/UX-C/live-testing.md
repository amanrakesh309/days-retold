# Reader polish · Fresh controlled integration run

Operational notes are snapshots. Check the actual private scope, expiry, budget and browser session locally before acting; publishing these notes does not start, renew or authorise a session.

The owner's 27 December 2026 request explicitly authorises paid testing. This is a new scope; historical used grants stay closed. The prepared session permits **at most 10 additional integration credits / seven operations**, within the existing integration allowance. It retains every earlier hold. No account balance or identifier is recorded in public evidence.

**Recorded live-run snapshot: server running; paid tests waiting for an accessible signed-in session.** The owner started the launcher and reported signing in. The private grant is active on port 18157 and the server reports `LIVE_SESSION_READY`. The Chrome tab available to this task still shows the sign-in form, so no provider action has been attempted. The retained ledger remains sequence 22, 9.69484 integration credits and 10 operations. The browser/session location was requested; no key or password was requested in chat. This is an access step, not another spending approval.

```zsh
cd '/Users/amuyo/Documents/ChatGPT/Twisted Diary'
python3 tools/run-reader-polish-live.py
```

Enter the working Sarvam key at the hidden prompt, then choose a separate temporary operator password at the next hidden prompt. The launcher hashes the password locally. It never saves or prints the key and does not accept keys through pipes or arguments. Do not paste either value into chat. In **Google Chrome**, open `http://127.0.0.1:18157/operator`, sign in as `operator`, and return to Codex after login. Keep the Terminal open. Login, capabilities and local writing submit no content.

The temporary password needs 12–64 English letters, numbers, punctuation or spaces, and must differ from the API key. Spaces are supported. If the input does not meet these rules, the launcher explains them and asks for another password without restarting or asking for the key again. Nothing appears while either hidden prompt is being typed. Ctrl+C cancels without creating a grant or using the prepared scope.

The launcher uses a pinned, privately copied JAR on **loopback port 18157** and a new UUID. It refuses an occupied port, used scope, changed artifact or changed ledger baseline before key entry. It never kills the apps on 8087/8093 or reuses old scope files. Once the seventh reservation, expiry or stopped ledger is observed, it closes its grant while allowing in-flight work to finish and local reading to continue. Ctrl+C stops only its own child; a separate Terminal can request the same with `python3 tools/run-reader-polish-live.py --stop`. Restarting cannot replenish the grant.

The [fictional run](live-test-inputs.json) contains five reviewed stories, one explicitly recorded transcription up to 30 seconds and one translation of at most 800 characters. Perform each once. Check the physical Blue Door before accepting chapter one, exclude the rejected tower from continuity, inspect the continuation and comedy, preserve Hindi negation, then check transcription and translation. Any provider failure, uncertain debit, invalid result or failed semantic review stops the run; no automatic retry or repair. Local acceptance/reload/correction checks use no extra call. The transcription check needs the owner to record the supplied fictional Hinglish line; it is pending until observed with actual audio. No real diary is needed.

Official [Sarvam pricing](https://docs.sarvam.ai/api/getting-started/pricing), checked for this run: 105B input/output INR 10/25 per million tokens, transcription INR 0.49/minute, translation INR 2/1,000 characters, excluding GST. With the previously confirmed credit conversion and twice-public-rate reservations, the offline maximum forecast is **8.7764 credits**. The independent session limit is **10 credits**; the retained ledger and operation ceiling remain authoritative. This is a conservative application reservation, not an observed provider debit. Pro pricing/access/voices are unverified; narration is excluded.

Private setup lives in ignored `runtime/p7-reader-polish-live/`, mode 0700 with owner-only files. The retained starting anchor is sequence 22, 9.69484 integration credits and 10 operations, healthy with reason NONE; beta/demo are zero. `--check` validates this exact baseline and changes no grant or reservation. Raw provider responses, diary text, recordings, keys and passwords must stay out of logs and public reports. Record only observed result status, latency, model and reservation deltas after the actual run.
