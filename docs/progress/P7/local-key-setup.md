# Run the approved one-story check locally

Authorised scope: one explicit English fantasy preview, at most **1 integration credit**, standard public pricing with no special minimums. Other services and automatic retry stay disabled. The prepared session reserves twice the reviewed public ex-GST rates. That is an application reservation bound, not a statement of actual debit.

In your own Mac Terminal:

```sh
cd '/Users/amuyo/Documents/ChatGPT/Twisted Diary'
python3 tools/run-one-story.py
```

Enter the Sarvam API key at the hidden prompt. Then choose a separate temporary **12–64 character operator password without spaces**. Neither entry echoes. Do not paste either value into chat. The key is passed in the launched Java process's environment as `SARVAM_API_KEY`; it is not added to a shell command, history, `.env` or a key file. The operator password is converted to BCrypt through stdin and only its hash is saved privately. No provider request happens during startup or login.

When the terminal says **Server ready**, leave it open. In **Google Chrome**, open `http://127.0.0.1:8087/operator`, sign in as **`operator`** using the temporary password you just chose, and return to Codex. Type or paste the URL into Chrome's address bar; a chat link opens the in-app browser. The actual in-app browser failed the fictional secure-cookie check on both local HTTP hostnames, so refreshing there cannot retain the sign-in session. Chromium passed the earlier operator rehearsal. Cookie security stays enabled. The agent will then run the already approved single reviewed story action. Live mode and different browsers have their own local workspaces: only the selected excerpt/world will be copied there; the previous mode's original is preserved.

If the one-hour session has expired with zero requests, press **Ctrl+C** in the launcher terminal before running the same command again. Re-enter the key privately and choose a new temporary operator password. The unchanged budget is reopened, never reprovisioned. A used-attempt marker or any reserved operation blocks this launcher; restarting does not refund or authorise another request.

The launcher validates the pinned artifact and the intact existing unused budget before prompting for any key. It stops only the exact previously prepared mock process, starts the fixed-host gated sarvam profile on loopback port 8087, and uses a one-hour private session. A different process on the port causes an error rather than being killed. The ledger was provisioned separately once, never by normal application startup or this launcher.

On the first durable reservation, the launcher moves the live-session file away from its admitted path and creates a persistent no-retry marker. The existing in-flight result can finish; further calls are unavailable. The server independently enforces the atomic one-credit ceiling. This watcher supplements the server gate; it is not a new atomic one-operation guarantee for simultaneous malicious requests. Use only the single reviewed action. A failure or uncertain debit needs review rather than another launch.

All runtime metadata is under the ignored owner-only `runtime` directories; none contains diary text. The ledger and anchor use separately preserved sibling directories for this local check. Independently mounted storage, hosted HTTPS and proxy/volume recovery remain deployment checks. Chromium previously accepted the Secure loopback session cookie; cookie protection has not been weakened. No local TLS warning is bypassed.

The free sample remains readable after the live grant closes. **Ctrl+C** in the terminal stops the live server and revokes the session. It does not reset the ledger or delete browser data. Do not remove or restore budget/anchor files to retry. To validate setup without reading a key or starting Spring:

```sh
python3 tools/run-one-story.py --check
python3 tools/run-one-story.test.py
```
