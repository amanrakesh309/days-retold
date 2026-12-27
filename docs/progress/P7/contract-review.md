# P7 official-contract review · 25 December 2026

This is documentation research and offline adapter verification. No provider API request, key validation or account inspection was performed.

| Service | Official contract reviewed | Offline status |
| --- | --- | --- |
| Story | [Chat V2](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2), `POST /v2/chat/completions`, `sarvam-105b`, `api-subscription-key`, structured JSON output; billed output cap includes reasoning. | Existing adapter reused with strict application response validation; fixture/stub only. |
| Transcription | [Speech to text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), multipart `POST /speech-to-text`, `saaras:v4`, explicit mode/language. | Validated PCM WAV, per-second conservative reservation, fixture/stub only. |
| Translation | [Translate](https://docs.sarvam.ai/api-reference/text/translate-text), `POST /translate`, `mayura:v1`, explicit source/target. | Validated paired text, conservative UTF-16 length, fixture/stub only. |
| Narration | [Public Bulbul guide](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) and [pricing](https://docs.sarvam.ai/api/getting-started/pricing). The supplied event [Pro preview](https://sarvam-preview-01a2a6dd-b898-7320-b77f-85dbd2eaa570.docs.buildwithfern.com/api/api-guides-tutorials/text-to-speech/bulbul-v4-pro) could not be retrieved through the web tool. | Public documentation is insufficient to establish this account's Pro access, price or speaker contract. Owner reports these unconfirmed. P7 narration and Flash stay disabled. |

The official [model index](https://docs.sarvam.ai/api/getting-started/models) supports the three named non-voice model choices. The current [PAYG pricing page](https://docs.sarvam.ai/api/getting-started/pricing) lists INR 10/25 per million story input/output tokens, INR 0.49 per transcription minute billed per second and INR 2 per 1,000 translation characters, excluding GST. It does not establish an account-specific v4 Pro price. The [platform FAQ](https://docs.sarvam.ai/api/platform/faq) describes an organisation-shared balance without per-key/workspace spending caps.

Credit-to-INR conversion, account plan, taxes, minimums and any event terms must be confirmed before approving integer ledger rates. Doubling public rates is a proposed conservative reservation, not confirmation of billing. Account balances and provider request IDs stay private. A real access/model response, codec, quality, latency and debit observation remains necessary before making live claims.
