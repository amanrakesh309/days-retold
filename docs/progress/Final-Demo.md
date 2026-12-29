# Days Retold · two-minute demonstration

Prepared locally on **29 December 2026** at the owner's request. This replaces the earlier 90-second silent rehearsal as the current review candidate. It has English system narration, burned-in captions and an SRT sidecar. No public video URL or submission acknowledgement is claimed.

**Narration update:** the owner subsequently requested a more human-like delivery. A [conversational AI narration version](Final-Demo-Narration.md) is now available with resynced captions. The system-voice version documented below is preserved for comparison.

**Publication update:** the final conversational-narration version is now [public on GitHub](https://github.com/amanrakesh309/days-retold/releases/tag/demo-2026-12-29). The [publication record](Final-Demo-Publication.md) covers signed-out access and exact asset checks; the observations below describe the earlier local rendering phase.

## Deliverables

All generated media remains under the ignored `runtime/final-demo/` directory:

- `Days-Retold-Final-Demo.mp4` — **2:00**, **1920 × 1080**, **30 fps**, H.264/AAC, **4,482,883 bytes / 4.28 MiB**.
- `Days-Retold-Final-Demo.srt` — 20 caption cues; captions are also burned into the MP4.
- `Days-Retold-Final-Demo-transcript.txt` — the English narration script.
- `Days-Retold-Final-Demo-poster.jpg` — local title-frame preview.

Video SHA-256: `7f0626409a3c05f38c26950483adba66fdcec870e3f259572042ad987942951e`.

## Recorded journey

| Time | Demonstration |
| --- | --- |
| 0:00–0:09 | Product, purpose and “Your days, another way.” |
| 0:09–0:24 | Real username/password sign-in with a fictional account; registration and Google options visible |
| 0:24–0:32 | Choose the fictional lantern-city world |
| 0:32–0:44 | Type the approved fictional memory about three ideas and the Blue Door |
| 0:44–0:52 | Save the original locally |
| 0:52–1:08 | Review the excerpt, fantasy style, English and selected Blue Door place detail |
| 1:08–1:24 | Replay the saved Sarvam 105B scene; briefly show its earlier saved source label |
| 1:24–1:36 | Review book title, alias, recurring detail and recap |
| 1:36–1:44 | Confirm exactly one chapter |
| 1:44–1:50 | Show the one-chapter book after reload |
| 1:50–1:57 | Return to Diary and show the exact unchanged original |
| 1:57–2:00 | Closing identity and tagline |

The edit uses **33 actual browser UI frames plus one saved-source reference**, arranged on a fixed two-minute timeline. It is an edited walkthrough, not continuous real-time footage. No fabricated product screens were used. The changing browser pane was normalized in the edit; a temporary fixed viewport was used for the remaining capture and reset afterward.

## Sarvam provenance and privacy

The 362-character English scene, **The Lanterns' Choice**, was read from the earlier fictional test chapter at `localhost:18157`. Its expanded source showed **Generated with Sarvam. Saved in this browser.** Existing [live results](UX-C-live-results.md) identify that test's configured `sarvam-105b` path. The scene shown in the new workspace matches the saved text exactly.

The video explicitly labels this **Saved Sarvam 105B result · offline replay**, and the narration states that no new paid request runs. A private loopback recording proxy delivered the saved text through the existing mock fixture contract; its response metadata remains `fixture` / `fixture-v1`. No live mode, operator privilege or new provider response was simulated. The response was assembled from the visible saved scene and approved book title/alias/detail/recap; it is not a raw provider-response export. The optional unfinished thread was omitted.

Authentication used the real running account backend. A separate cookie name and browser origin kept the fictional recording session/workspace separate from the owner's existing sign-in and writing. No owner diary, Google profile, actual password, secret, token or billing information appears in the footage. Google sign-in itself was verified [earlier](Google-Sign-In.md); this video demonstrates native login rather than recording the owner's Google identity.

The walkthrough voiceover is **macOS Samantha system speech**, not Sarvam narration. There is **no music**. Included product artwork is not presented as newly generated diary artwork. No microphone or app-audio quality claim is made. The temporary read-only source-reader proxy was stopped after capture; existing app servers, ledgers and reservations were preserved.

## Verification and limits

The running app's JAR matched the verified writer-login build: **45,100,698 bytes**, SHA-256 `692ab2f33fc417ec7130be124de74e0478639cab7078457797a9e0a8005831aa`, corresponding to source commit `2f6f6bd545c1e3da870c68b12cbd16c4ddb5da52`. No application source, dependency, provider, role or spending control changed for the video. Earlier 268 JUnit, 426 frontend and 150 browser results remain recorded in the Google verification report; they were not rerun for this media-only task.

Observed checks: native login succeeded; the replay text matched; exactly one chapter was confirmed and survived reload; the **59-character original** matched exactly after acceptance and reload. Recording counters show **one local replay, zero paid provider requests and zero new Sarvam credits**. The video fully decoded to **3,600 frames** without errors. All 12 speech segments fit their scenes, all 20 captions remain within 120 seconds, and 15 distributed final frames were visually reviewed. Audio is stereo AAC at 48 kHz; decoded mean/peak levels were −20.1/−4.5 dBFS.

The session cannot perceive audio input, so pronunciation and audible delivery still need the owner's listening review. Technical decoding, duration and levels do not substitute for that review. Initial sandbox-generated empty speech headers were excluded; successful local speech files were rendered with access to the installed voice. Only successful awaited UI captures were used in the edit.

Rendering used FFmpeg 6.0 from the local `ffmpeg-static` 5.3.0 tool package, installed under ignored runtime tooling, and the installed macOS speech engine. The private scripts are `demo-proxy.py`, `prepare-narration.py` and `render-demo.py` in `runtime/final-demo/`:

```sh
python3 runtime/final-demo/prepare-narration.py
python3 runtime/final-demo/render-demo.py --prepare-only
python3 runtime/final-demo/render-demo.py
```

[Sanitized verification](Final-Demo/verification.json) records artifact, capture and media checks. The MP4, captions, credentials and temporary tooling are ignored by Git and add no size to the packaged app or public source. Review the complete video with sound before publishing; an accessible public video link and final submission remain separate next steps.
