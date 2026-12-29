# Days Retold · conversational narration revision

On 29 December 2026, the owner asked for a more human-like voice in the two-minute demo. A new version uses conversational AI narration from **Sound**, replacing the initial macOS system voice throughout. The script and original two-minute scene sequence are preserved. No application code or Sarvam integration changed.

**Subsequent publication:** the owner authorised upload, README changes and a main-branch push. The final version is [public on GitHub](https://github.com/amanrakesh309/days-retold/releases/tag/demo-2026-12-29). See the [publication record](Final-Demo-Publication.md); the rendering observations below remain historical.

The local files are:

- `runtime/final-demo/Days-Retold-Final-Demo-Natural-Voice.mp4`
- `runtime/final-demo/Days-Retold-Final-Demo-Natural-Voice.srt`

The new MP4 is **2:00 / 1920 × 1080 / 30 fps**, H.264 with stereo 48 kHz AAC, **5,235,221 bytes / 4.99 MiB**. Its SHA-256 is `b961025cc7c7f6d776878b2b6a0738ec90c7f43a83c870a0217ffc2ca3300247`. The first MP4 remains unchanged for comparison.

An existing English catalogue voice was selected; no new private voice was created or cloned. The performance direction requests connected conversational phrasing, gentle emphasis, natural breaths and thought pauses. Six independent sections use that same voice. Each original WAV and matching continuation file is saved privately under ignored runtime storage. The narration is synthetic, separate from the app's Sarvam narration feature, and adds no music.

The initial Node download process could not resolve the asset host. The permitted command runner resolved it; a private nonterminal FIFO then passed the original resource links to the skill's unchanged save helper. HTTPS validation remained enabled. One interrupted service call was recovered from its existing saved job, without submitting that section again. Task references, signed links and continuation files are absent from this public report.

Observed verification: all six sections total 120 seconds; all matching continuation files are present; input speech contains no near-clipped samples. The new movie fully decoded to **3,600 frames**. Twenty resynced caption cues remain within the movie and preserve the complete narration text. Alignment uses the requested script windows and measured speech-energy bounds; it is not word-level forced alignment. Final mean/peak audio levels are **−19.7 / −1.1 dBFS**. Nine distributed output frames were visually reviewed.

This assistant session cannot perceive audio, so the voice was selected from catalogue descriptions and delivery instructions rather than an audible audition. Decoding and level checks do not establish pronunciation or naturalness. The owner should listen to the complete version before public upload.

The [original demo report](Final-Demo.md) records login, the fictional original, saved Sarvam provenance, acceptance and original preservation. Those visual and product observations remain unchanged. The Sarvam result is still explicitly labelled as a saved offline replay; **zero new Sarvam requests** were made. No public upload or submission was performed. Generated media and private audio references remain ignored by Git.

The private reproduction command is:

```sh
python3 runtime/final-demo/natural-voice/render-natural.py
```

[Sanitized verification](Final-Demo/natural-voice-verification.json) records the finished artifact and technical review limits.
