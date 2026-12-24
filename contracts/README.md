# Application contracts · revision 1

`api.ts` describes browser/API payloads without exposing upstream URLs, model selection, balances or credentials. Java records mirror this boundary. `story-response.schema.json` is reserved for the shared model boundary in P2; P0 does not dispatch story or speech requests. Originals and chapters have no server CRUD endpoints.

All API responses use `Cache-Control: no-store`. Safe failures contain `code`, `message`, `retryable` and `operationId`. Future explicit POSTs require `X-Expected-Mode`, a fresh `Idempotency-Key`, and (in live mode) session/CSRF/access/budget validation. P0 exposes only health and capabilities. A declared interface does not make an operation available.

Narration rules revision 1 separates clean written text from structured delivery fields. Plain narration uses null emotion and sound. Directed narration may use allowlisted cues. The 500-character completed-script ceiling, eight-part maximum, sentence planner, cue validation and all provider dispatch are implemented and verified in their designated later phases. No audio, verified voice list or paid clients are shipped in P0.
