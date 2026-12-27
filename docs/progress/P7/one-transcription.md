# One approved Hinglish transcription

The owner approved exactly **one** Saaras v4 Hinglish transcription, capped at **0.5 additional integration credit**, retaining all existing **8.51894 credits**. The clip is limited to **30 seconds**. No retry, story, text translation or narration is included.

**Scope used and closed:** the owner submitted the single recording successfully. Provider usage reports **Saaras v4 / 0.5 minutes / INR 0.25 rounded**; the new application hold is **0.49**, cumulative **9.00894 credits**. Do not rerun the command below. It remains here as historical launch instructions and will reject this used scope. See [live result](transcription-live-result.json).

The new [launcher](../../../tools/run-one-transcription.py) is pinned to the verified JAR SHA-256 `287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc` and the healthy ledger at **sequence 10 / four operations / 8.51894 credits / reason NONE**, with beta and demo zero. It performs no budget review, reset, refund or reprovisioning. It rejects changed metadata, amount, count, sequence, stop state, rate, artifact, used/open/closed scope or occupied port before prompting for a key. It checks again after hidden key entry and before creating a grant.

The new private scope permits only `TRANSCRIPTION`, in `INTEGRATION`, with one operation and a 500,000-subunit limit. At the reviewed rate of 980,000 subunits per 60,000 milliseconds, the maximum 30-second clip reserves **490,000 subunits / 0.49 credits**. Expected maximum cumulative reservations are **9.00894 credits**, inside the absolute approval ceiling of **9.01894**. The [public PAYG rate](https://docs.sarvam.ai/api/getting-started/pricing) is INR 0.49/minute, billed per second, so 30 seconds forecasts **INR 0.245 ex-GST**. Reservations are conservative local capacity holds, not measured provider debit. No actual transcription debit has been observed.

## Owner-terminal command

```sh
cd "/Users/amuyo/Documents/ChatGPT/Twisted Diary"
python3 tools/run-one-transcription.py
```

Paste the current active Sarvam subscription-key value only at **Sarvam API key (hidden):**, then press Enter. Nothing appears while entering it. The launcher does not save or print it and supplies it only to its child server environment. Do not put it in this command, an export statement, a file or chat. Existing operator password-hash metadata is reused without displaying it; the operator password is not requested by this launcher.

Keep that terminal open. Once it reports **Server ready**, open [operator sign-in in Chrome](http://127.0.0.1:8087/operator) and sign in as **operator** using the existing temporary operator password. Starting and signing in send no recording. Return to Codex when signed in so the physical recording and single request can be observed together. The grant's one-hour period begins at launch, not at preparation. If the command reports a changed/used scope or any error, preserve its files and report the safe message; do not reuse an older launcher or retry command.

## Recording and review

Use a fresh personal entry in Today and record this fictional line:

> Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.

Choose **Record**, allow Chrome microphone access, speak naturally, then **Stop recording**. Leave **Hindi, English or Hinglish** selected. Recording/stop/discard are local and free. Only **Transcribe** sends the one in-memory clip through the app server to Sarvam. The first reservation closes the grant; the in-flight result may finish, but no second call is enabled. On error or timeout, stop for review instead of clicking Retry.

Check the returned transcript for the name, three tests, two passes and the unfixed third test. Mixed Hindi/Latin script is expected in `codemix` mode. Correct locally, choose **Insert transcript**, then **Save entry** and revisit it. Insert appends to the current draft; it does not itself commit an original. Raw recording remains in memory only and is discarded after transcription or leaving the page. No personal recording or transcript belongs in repository evidence.

## Preparation evidence and limits

**36 Python checks passed**, including nine new fictional scope/key-handling tests. The real `--check` returned `TRANSCRIPTION_READY`, without a key, grant, Spring process, provider client/request or anchor change. The initial metadata preflight rejected inherited extra services from the example template; the session was corrected to transcription-only before key access, and the final check passed. All eight earlier used-attempt/closed-grant files were preserved. New metadata is ignored by Git and uses 0700/0600 directory/file permissions. The old keyless reader was deliberately stopped, leaving port 8087 free for the owner's command.

The application JAR is unchanged, so its previous matching-artifact **156 JUnit / 273 Vitest / 62 browser / 13 packaged / 6 admission / clean-source** results remain historical evidence. No unrelated build was repeated for this launcher-only addition. Fresh physical recording, successful live transcription, transcript accuracy, save/revisit and provider billing are **not yet observed**. [Preflight metadata](transcription-preflight.json) records readiness, not completion. P7 remains local, uncommitted, unpushed and incomplete.
