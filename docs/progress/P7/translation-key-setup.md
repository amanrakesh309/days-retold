# Historical setup for the single Hindi translation

**This scope has been used and is closed.** One attempt returned HTTP 503, retaining 2.792 integration credits and pausing the existing ledger with `UNCERTAIN_DEBIT`. Do not rerun these launch instructions, remove used-attempt markers or reset the ledger. The app is now available as a restricted local reader without a key. See the [result](translation-live-result.json), [usage review](provider-usage-review.json) and [usage guide](usage-and-budget.md). The setup below records the earlier authorised procedure; it does not authorise another attempt.

The earlier authorisation was one Hindi translation of the saved English scene, at most **3 additional integration credits**. The session allowed only translation and preserved the existing 0.14294-credit reservation and one recorded story operation on the same budget. The 698-unit source forecast INR 1.396 before GST and a 2.792-credit conservative application reservation. Exact provider debit remains unobserved.

The previous story-only server has been stopped after its grant closed. In your own Terminal:

```sh
cd '/Users/amuyo/Documents/ChatGPT/Twisted Diary'
python3 tools/run-one-translation.py
```

Enter the Sarvam key at the hidden prompt. It is passed only to the child server environment, never printed or saved. The existing private operator hash is reused; keep using your previous temporary operator password. When **Server ready** appears, leave Terminal open and sign in again at `http://127.0.0.1:8087/operator` in **Google Chrome**, then return to Codex. No diary content is sent by startup or sign-in.

The agent will open the same saved preview and use **Read in Hindi** once. Only its saved scene and language pair are submitted. The launcher closes this grant when the operation count advances beyond the preserved baseline of one. It creates a separate used-attempt marker; the completed story marker stays intact. The server also atomically limits new reservations to the additional three-credit ceiling. No story, transcription or narration is enabled.

After a successful response, verify the Hindi text is paired with this exact English scene, switching back preserves the source, and reopening the saved translation causes no new operation. No chapter is accepted automatically. An uncertain response, timeout or debit requires review, not another paid attempt.

To check metadata without any key or live process, with the prior server stopped:

```sh
python3 tools/run-one-translation.py --check
python3 tools/run-one-translation.test.py
```

For reusable formulas and zero-credit actions, see [usage and budget](usage-and-budget.md).
