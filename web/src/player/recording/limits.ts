export const RECORDING_SECONDS = 120;
/** Sarvam's synchronous endpoint and the existing application API accept 30s per request. */
export const TRANSCRIPTION_PART_SECONDS = 30;
export const PCM_SAMPLE_RATE = 16000;
export const WAV_HEADER_BYTES = 44;
export const RECORDING_SAMPLES = RECORDING_SECONDS * PCM_SAMPLE_RATE;
export const RECORDING_MAX_BYTES = WAV_HEADER_BYTES + RECORDING_SAMPLES * 2;
export const TRANSCRIPTION_PART_SAMPLES = TRANSCRIPTION_PART_SECONDS * PCM_SAMPLE_RATE;
