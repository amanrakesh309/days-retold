# Playback boundary

`recording/` owns microphone permission, supported recording formats, local PCM16 WAV preparation, explicit transcription consent and reviewed insertion into a draft. Recording is bounded to 120 seconds and transcription is split into parts of at most 30 seconds. Sending is manual by default; an explicitly enabled preference can transcribe newly started recordings on Stop. Turning on that preference never sends an existing clip. Raw clips and buffers are transient; this area never writes audio to IndexedDB.

`reading/` owns explicit translation, narrator and delivery choices, ordered part preparation, cancellation, pause/resume/replay and media URL cleanup. It uses the pure narration planner and the repository’s revision-checked cache. Reading, mounting components and selecting a narrator never generate audio automatically.

The fictional sample bundles approved matching macOS system-speech recordings for Samantha, Daniel and Lekha. These are recorded local speech, not Sarvam or Bulbul evidence. Missing matching clips remain unavailable.

Bulbul v4 Flash adapters and catalogue/voice checks are implemented behind explicit live grants and operator access; live account voice access and audible quality remain unverified. Pro stays disabled. Isolated tests use loopback stubs and labelled silent decoder fixtures, which do not establish speech quality. Passage/language/model/voice/version cache matching prevents unrelated playback, and voice selection never starts generation.
