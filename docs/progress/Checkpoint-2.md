# Days Retold · Checkpoint 2: It's Alive!

**26 December 2026 IST · Submitted; signed-out playback verified.** The [official checkpoint](https://tally.so/r/q5Pq27) acknowledged **“Form submitted”** and **“Thanks for completing this form!”**, observed by **2026-12-26T22:54:36+05:30**, before its stated **23:59 IST** deadline. Open Initiative and Sarvam 105B were submitted with the [public 15-second recording](https://github.com/user-attachments/assets/66da8fd2-c538-472b-b657-b9c3be53dedc). The [approved video comment](https://github.com/amanrakesh309/days-retold/commit/4dad1664995f88de87719c284ce0e9b6a5d852a4#commitcomment-217317141) is on the existing P6 commit. No issue or new commit was created. Organiser review and bonus points remain unconfirmed.

## Track and evidence decision

Checkpoint 1 used **Beta Testers**, as planned. The new form says Beta Testers should write **“Sarvam's latest TTS model.”** Current P7 evidence still says Pro access/pricing are unconfirmed and narration is disabled. Selecting that model without disclosing its pending status would misrepresent the implementation.

The owner selected **Open Initiative** for this checkpoint and explicitly approved one fictional Sarvam 105B English comedy generation, capped at **1 additional integration credit**, with no retries, followed by recording upload and checkpoint submission. Open Initiative was submitted in the form. This does not change the project's planned primary track or claim TTS verification.

Earlier live story, translation and transcription checks are recorded in the [P7 report](P7-report.md). Their private source material and output were not used for the public demo. No recording was found at the initial project inventory, so a separate fictional tea entry was used for the newly approved call and recording. No fixture was substituted for its result.

## Form answers

Use the registered full name and registration email in the official form; contact information is deliberately omitted here.

**Project name**

> Days Retold

**What problem are you solving, and for whom?**

> Everyday memories are easy to lose, and a blank journal can be hard to return to.
> Days Retold is for people who want a new way to revisit those moments in English or Hindi while keeping their original words and control of their story.

**What are you building to solve it?**

> A diary that turns a writer-reviewed excerpt into a continuing fantasy or optional dry comedy.
> Originals and saved retellings stay in the browser; the writer chooses what to send and what to keep.

**Which Sarvam product or model are you using?**

> Sarvam 105B (sarvam-105b)

**What does it do in your project?**

> It creates a retelling from the excerpt the writer chooses to send, keeping the original separate.
> A live English comedy was verified with a fictional tea entry. This 15-second recording shows that genuine saved Sarvam 105B result reopening after reload; narration remains disabled.

**How have you connected it?**

> React sends the reviewed excerpt, style and language to our Spring Boot /api/v1/stories endpoint.
> An authorised, budget-limited server adapter calls Sarvam's /v2/chat/completions with sarvam-105b; the API key stays on the server.
> The returned title and scene appear as a preview, which the writer can explicitly save in browser storage.

The route and model are confirmed in [the frontend client](../../web/src/api/stories.ts), [the controller](../../server/src/main/java/com/twisteddiary/api/StoryController.java) and [the provider adapter](../../server/src/main/java/com/twisteddiary/providers/sarvam/SarvamRehearsal.java). Existing successful live checks establish that this path has worked; they are not a new call or video.

**Recording link**

Submitted URL: [15-second fictional saved-live-result recording](https://github.com/user-attachments/assets/66da8fd2-c538-472b-b657-b9c3be53dedc). Local reviewed asset: [Days-Retold-Checkpoint-2.mp4](checkpoint-2/Days-Retold-Checkpoint-2.mp4). The permanent GitHub URL was used, rather than its temporary signed media redirect.

## GitHub hosting outcome

After the earlier automatic-approval rejection, the owner explicitly authorised uploading this clip to **GitHub's public attachment storage** and submitting its URL to Tally, with **no issue or commit**. The original pending file selection was resumed and the upload succeeded. The authenticated Markdown preview played the expected fictional clip, with **0:15** duration; a screenshot at 0:09 showed the saved-result label and actual Sarvam-labelled prose.

The first upload returned [attachment b3aa3349](https://github.com/user-attachments/assets/b3aa3349-5a75-4363-82f2-7bf020070c65). A separate Zen private window, visibly signed out, returned **GitHub 404**. The same signed-out check was repeated after the authenticated video had finished loading and playing; it still returned 404.

Two additional authorised attachment contexts were checked without saving any public message or repository content:

- A public README editor draft returned [attachment a78509f3](https://github.com/user-attachments/assets/a78509f3-df2a-4011-9543-14c448d1493a). Its anonymous check returned 404. The editor's Cancel changes action and discard confirmation were completed; no Commit changes action was taken.
- A comment draft on the existing public [P6 commit 4dad166](https://github.com/amanrakesh309/days-retold/commit/4dad1664995f88de87719c284ce0e9b6a5d852a4) returned [attachment 66da8fd2](https://github.com/user-attachments/assets/66da8fd2-c538-472b-b657-b9c3be53dedc). Its initial anonymous check returned 404 while the draft was unsent. The page showed zero commit comments at that preparation step. The later authorised publication and successful anonymous check are recorded below.

[GitHub's official attachment documentation](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files) says public-repository uploads can be accessed without authentication, and [its anonymized-URL documentation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls) separates uploaded attachments from the messages that link to them. The initial 404s were recorded as observed, rather than treating documentation as proof of this upload's availability.

The owner then explicitly authorised publishing the video comment on the existing P6 commit, verifying signed-out playback and submitting Checkpoint 2, while forbidding a new issue or commit. The owner also noted concurrent work in another thread. Before publication, the local HEAD was checked as `4dad1664995f88de87719c284ce0e9b6a5d852a4`, the existing uncommitted work was observed, the clip's hash was checked, and the actual composer still matched the [approved comment copy](checkpoint-2/Public-comment-draft.txt). The browser showed Commit 4dad166 and zero comments. No Git write, code change, runtime operation or paid request was needed for this continuation.

Comment was pressed once. GitHub changed the count from zero to one and rendered the expected text and attachment. Its timestamp link supplied the [published permalink](https://github.com/amanrakesh309/days-retold/commit/4dad1664995f88de87719c284ce0e9b6a5d852a4#commitcomment-217317141), comment ID **217317141**. No issue, new commit, release or push was created.

A new Zen private-browsing window opened the permanent attachment URL without signing in. It resolved to the media player and played the expected fictional original/result recording. The saved-result caption and model attribution were visually inspected at **0:09 / 0:15**, followed by the ended state **0:15 / 0:15**. This is observed signed-out playback after publication; no general diagnosis of the earlier 404 behaviour is claimed. Temporary signed media URLs are deliberately omitted from these logs.

## Tally submission receipt

The existing prepared [Checkpoint 2 form](https://tally.so/r/q5Pq27) was reopened. All written answers, Open Initiative, Sarvam 105B, full name and the matching registered email were checked against the intended values. The recording field was filled with the verified permanent attachment URL above. The form contained no additional sharing consent, contract or checkpoint payment step.

Submit was pressed once. The following rendered page and accessibility tree showed **“Form submitted”** and **“Thanks for completing this form!”**. This acknowledgement was observed by **2026-12-26T22:54:36+05:30**. That bound is not an exact server timestamp. No receipt ID, editable-response link, organiser approval or points award was supplied. No duplicate submission was made.

## Public recording and observed live check

The owner entered the key privately and signed in. The first sign-in was in regular Chrome; the agent opened a separate Incognito window and the owner signed in there before any diary was opened. The new workspace began at first-use setup. The fictional tea original was saved, English / Dry comedy were selected, and the expanded outgoing fields were inspected: exactly excerpt, style and language, without fantasy context.

Exactly one Create story action produced a real Sarvam-labelled result, saved automatically beside the original. Reload retained it, and returning to the original showed its exact 100-code-point text unchanged. The visible generated prose has awkward wording and literal performance words; it is shown unchanged and is not presented as polished prose or accurate factual narration. No narration or translation call occurred.

The app retained **0.1147 additional integration credit**, for **9.23728 across seven operations, sequence 16**. These are conservative application reservations, not a measured provider debit. The grant closed on that first reservation. The paid server was stopped and a new keyless restricted reader started on loopback 8087. Capabilities returned restricted mode with no allowed operations; the ledger bytes were unchanged by this restart. A later browser check could not find the Chrome window (`cgWindowNotFound`), so post-restart browser replay was not observed. The earlier reload and original checks passed before that restart. See [live metadata](P7/checkpoint-2-live-result.json).

The first display-area recording captured foreground chat instead of the intended Chrome view. It was rejected privately and never uploaded. The second recording used window-only capture. The final clip is a continuous 15-second segment showing the fictional original, opening its genuine saved result, and a reload. It is labelled **“Fictional demo · saved live Sarvam 105B result.”** It does not contain the fresh provider-generation transition and does not imply another request occurred during recording.

Final media: **15.000 seconds**, **1200 × 796**, **zero audio tracks**, **957,717 bytes**, SHA-256 `96e730b5181b4f6578f75e722d1b4d62658827bb4493eb98dd4fbc5726bccc84`. Browser chrome and shadow were cropped; a saved-result caption was added. Source seconds 5–20 remain continuous; no UI, prose or generation transition was fabricated. Sampled frames at 0, 3, 6, 9, 12 and 14.5 seconds were inspected during preparation. The final crop and label were visually checked, including original and result states. [Media metadata](checkpoint-2/recording-verification.json), [packaging script](checkpoint-2/package-recording.swift), [review script](checkpoint-2/review-recording.swift).

The owner explicitly approved the native `screencapture` command after the recording toolbar was unavailable through computer use. macOS display/media services required sandbox escalation; those requests were approved. Initial restricted-sandbox decoding failed, then succeeded with media-service access. A cropped recording with the wrong vertical offset was corrected and rechecked before the public asset was prepared.

The following was the approved preparation plan; the final saved-result recording above is the observed outcome.

Use a separate clean demo workspace with a clearly labelled fictional entry. Do not open the owner's saved personal diary or show accounts, keys, operator credentials, private usage screens or unrelated tabs.

Proposed entry:

> Fictional demo: I made tea, forgot it on the desk, and found it cold after finishing one small task.

Use **Dry comedy**, **English**, no fantasy context. The recording must show the real application operation and its actual Sarvam-labelled response, not a substituted fixture. Inspect the output for unintended personal information or an inaccurate claim before publishing it.

| Approximate time | Action |
| --- | --- |
| 0–4 s | Show Days Retold, the fictional excerpt, English and Dry comedy, and the reviewed destination. |
| 4–10 s | Press Create story once and show the actual waiting-to-result transition. |
| 10–15 s | Show the returned preview and visible Sarvam/model attribution. |

Provider latency is variable. Capture a continuous longer source if needed, then make a 15-second clip with any omitted wait clearly disclosed; do not fabricate an instant result. No music, narration or private microphone recording is needed. Verify duration, legibility and the final hosted playback before submitting the form.

## Approved additional paid scope — used and closed

- Exactly **one** Sarvam 105B English dry-comedy preview for the fictional tea entry above.
- At most **1 additional integration credit**, enforced before dispatch; no automatic retry or second generation.
- Preserved the existing **9.12258** retained integration credits and all used-scope markers. The approved absolute ceiling was **10.12258**; the observed retained total is **9.23728**. These holds are not measured provider debit.
- No transcription, translation, narration, Pro access, new model, budget reset or unrelated paid operation. The four-call Blue Door proposal remains separate and unapproved by this checkpoint instruction.
- Recheck the current ledger and artifact before preparing any grant. The existing owner reader was last reported stopped during separate Blue Door preparation; do not displace another running task or reopen an old used launcher.
- The owner entered the key privately. The agent did not inspect or persist it. A separate checkpoint session identifier was used; its grant is now closed and its attempted marker is retained.
- Close the grant after the one attempt and return to restricted/keyless operation. Failure means stop and report; it does not authorise a retry.

[AGENTS.md](../../AGENTS.md) states: **“No publishing, pushing, public deployment, submission, messaging others or paid traffic without explicit authorisation.”** Prior P7 scopes are used and closed. The owner supplied the separate bounded approval above after reviewing this demo proposal; no further paid permission is required within that scope.

## Historical owner-terminal launch — do not rerun

The [checkpoint launcher](../../tools/run-checkpoint-2-story.py) pinned the existing verified JAR and preserved the sequence-14 / six-operation baseline. It permitted one story operation, capped additional reservations at one credit, and rejects used markers or an occupied port. It reused the existing private operator password hash. The scope is now used; this command cannot authorise or perform another attempt.

```sh
cd "/Users/amuyo/Documents/ChatGPT/Twisted Diary"
python3 tools/run-checkpoint-2-story.py
```

Run this directly in the owner's interactive terminal. Enter the API key only at **Sarvam API key (hidden):**; never paste it into chat or a shell command. Leave the terminal open when it reports **Server ready**. Open a clean **Chrome Incognito** window and sign in at `http://127.0.0.1:8087/operator` as **operator** with the existing temporary operator password. Stop there: do not press Create story before recording is ready. No diary content is sent by starting the server or signing in.

The clean incognito workspace keeps personal entries out of the demo without deleting or resetting them. The approved fictional entry and result can be saved temporarily in that clean workspace for recording; closing it later will discard its browser storage.

Observed offline preparation:

- Ten [launcher tests](../../tools/run-checkpoint-2-story.test.py) pass using fictional keys and mocked process calls. They cover cap/scope mutations, ledger changes, used markers, private files, artifact changes, occupied ports, hidden-key handling, recheck and first-reservation closure.
- `python3 tools/run-checkpoint-2-story.py --check` passes against the existing ledger and pinned artifact, without a key prompt, active grant, server or provider request.
- Exact pinned-JAR prompt calculation for the 100-code-point fictional entry gives a **3,815 input-token bound**, plus the **768 billed output-token cap**. Conservative application reservation is **0.1147 credit**, within the approved one-credit maximum; measured provider debit remains unknown. Public story rates were rechecked against [Sarvam pricing](https://docs.sarvam.ai/api/getting-started/pricing).
- Private setup/operator files are ignored by Git and have owner-only permissions. Earlier setup files, hashes, ledger holds and used markers remain preserved.

## Completion state

- Official form and announcement inspected; deadline and required video URL observed.
- Written answers, Open Initiative, Sarvam 105B and the verified public recording URL were submitted once; Tally acknowledged completion before the stated deadline.
- The single approved provider request succeeded; its grant is used and closed, and the restricted keyless reader is restored.
- The reviewed 15-second recording exists locally and was uploaded with explicit GitHub-hosting approval. Authenticated playback passed. Initial anonymous draft checks returned 404; after the separately authorised existing-commit comment was published, a fresh private window played the recording to 0:15 / 0:15.
- The earlier automatic-approval rejection was resolved by destination-specific permission before upload, and the additional public comment was separately authorised before publication. No approval remains pending for this completed checkpoint task.
- No new X post, issue, application-code change, private diary capture, new commit, push or deployment occurred. Existing concurrent work and runtime settings were left untouched during this final publication/submission continuation.
- Submission acknowledgement is confirmed; organiser review and checkpoint bonus points remain unconfirmed.
- No application code or packaged artifact changed. Application suites/builds were not rerun; the ten launcher tests, offline prompt calculation, existing-ledger preflight and documentation checks cover this preparation.
