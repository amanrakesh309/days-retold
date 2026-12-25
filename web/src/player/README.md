# Playback boundary

`recording/` owns microphone permission, supported recording formats, local PCM16 WAV preparation, explicit transcription consent and reviewed insertion into a draft. Raw clips and buffers are transient; this area never writes audio to IndexedDB.

`reading/` owns explicit translation, narrator and delivery choices, ordered part preparation, cancellation, pause/resume/replay and media URL cleanup. It uses the pure narration planner and the repository’s revision-checked cache. Reading, mounting components and selecting a narrator never generate audio automatically.

No approved speech recordings or voices are bundled. Production narration remains unavailable. Isolated test adapters exercise queue failures and replay without presenting unrelated or silent bytes as a spoken story. P4 owns paid provider adapters and narration dispatch.
