# One Hindi translation retry — used, provider rejected credential

**Current status:** this approved one-retry scope has been used and closed. After verified operator sign-in, one **Read in Hindi** action returned upstream **HTTP 403 / `INVALID_API_KEY`**. No Hindi was saved. The new 2.792-credit application reservation remains held, within the approved 3-credit additional cap; cumulative integration holds are 5.72694 across three operations. Spending is stopped with `UNCERTAIN_DEBIT`. No further retry, refund, marker removal or reset is authorised. See the [live retry result](hindi-retry-live-result.json) and [usage review](retry-provider-usage-review.json). The setup procedure below is historical and must not be rerun as a new scope.

The earlier attempt returned app HTTP 503 and saved no Hindi text. Its exact upstream cause cannot be recovered: the version used then discarded the upstream status/category, and Chrome had no retained error body. No further paid request or real-key inspection was made during this investigation. The existing English scene and original remain in the owner's browser.

## Findings without credits

- The request matches the [Mayura contract](https://docs.sarvam.ai/api-reference/text/translate-text): `POST /translate`, `mayura:v1`, `input`, `source_language_code=en-IN`, `target_language_code=hi-IN`, `api-subscription-key`. The measured source has 698 UTF-16 units/code points, within Mayura's 1,000-character limit. A fictional 698-unit request and native Hindi response pass through the actual adapter locally.
- The current [authentication reference](https://docs.sarvam.ai/api-reference/authentication) and [model overview](https://docs.sarvam.ai/api/getting-started/welcome) use the same key for chat and translation. A different key type or special Pro access is not established as a requirement. This does not validate the key privately entered for the failed attempt.
- The [error reference](https://docs.sarvam.ai/api/getting-started/errors-troubleshooting) documents invalid-key errors as HTTP 403 and rate limits as HTTP 429 or 503. The earlier generic app 503 does not identify which occurred. No claim of a confirmed provider outage, invalid key or malformed request is supported.
- Java 21 resolved `api.sarvam.ai` and completed a certificate/hostname-verified TLS 1.3 handshake in 654 ms. **Zero HTTP requests, credentials or text** were sent. This establishes current connectivity only, not the conditions of the earlier attempt or model access.
- A loopback test closes the live grant after reservation and still receives the one valid in-flight Hindi response. Another test enforces one operation even if a second, cheaper request would fit the remaining monetary cap. These are fictional tests, not a successful live translation.

## Prepared local changes

The transport reads at most 4,097 bytes of an error body and accepts only known fixed `error.code` values from a valid JSON object no larger than 4,096 bytes. Unknown, duplicated, malformed, oversized and non-JSON responses become `UNKNOWN`. Messages, request IDs, raw bodies, credentials and diary text never enter diagnostics. Logs contain the service enum, fixed failure-category enum, numeric upstream status, fixed provider-code enum and reservation-retained flag. DNS, TLS, connection and timeout failures are distinct. No retry or fallback was added.

Private sessions may now specify a preserved `baselineOperationCount` and `operationLimit`. The retry uses **2 + 1**. Reservation checks the operation ceiling and money ceiling together under the ledger lock; a second request cannot dispatch even if it is very short. The existing watcher additionally closes the grant when the count changes.

The standalone `BudgetReview` command can continue an explicitly reviewed `UNCERTAIN_DEBIT` pause while retaining **every reservation and uncertain operation**. It requires a private approved expiring file, exact ledger UUID, sequence, operation count and all three allowance totals, plus an explicit `--apply=` argument. It cannot provision a ledger, reduce amounts, clear another stop reason or create a provider client/session. Its private receipt prevents replay; a stale review is rejected. Receipt-write failure re-pauses spending. No API endpoint or startup hook performs this review. The public [review template](../../../config/budget-review.example.json) is unapproved.

The [retry launcher](../../../tools/run-translation-retry.py) checks the pinned JAR, exact baseline, one-operation scope, reviewed rates, private review and existing operator configuration. `--check` never reads a key or changes the ledger. Following the owner's explicit approval, the private retry, review and session-template approvals are true; no active session file exists yet. The old used-attempt markers and closed grants remain intact.

## Approved scope and private input

The previous approval covered one attempt and is closed. The owner has now explicitly approved **both**:

1. **Continue the reviewed pause while retaining all existing 2.93494 integration credits**: 0.14294 for the story and 2.792 for the uncertain translation. This accepts the conservative retained amount for budgeting; it does not claim the provider charge is settled or refund any amount.
2. **One new translation-only attempt capped at 3 additional integration credits**, using the same saved English scene and `mayura:v1`, with no story, transcription, narration, automatic retry or fallback.

The [public translation rate](https://docs.sarvam.ai/api/getting-started/pricing) remains INR 2 per 1,000 characters excluding GST. For the unchanged 698-unit scene, the forecast is **INR 1.396 excluding GST**, and the current 2x application reservation is **2.792 credits**. Expected cumulative retained integration reservations would be **5.72694 credits**. The absolute approval ceiling would be **5.93494 credits** (existing 2.93494 + at most 3). Beta and demo remain untouched. These are app reservations/forecasts, not confirmed provider charges.

Fresh review times and the approved private scope are prepared, and the keyless reader is stopped. Run this in the owner's interactive Terminal:

```sh
cd '/Users/amuyo/Documents/ChatGPT/Twisted Diary'
python3 tools/run-translation-retry.py
```

Start within the private review's 30-minute validity. The owner enters the same known-active Sarvam key at the hidden prompt and, after **Server ready**, signs in at `http://127.0.0.1:8087/operator` on Google Chrome as `operator` with the existing temporary operator password. Keep Terminal open and return to Codex when signed in. No key belongs in chat or a file. There is no additional paid authentication probe: the single approved translation is the only processing request.

The launcher applies the reviewed continuation only after private key entry, before creating the new live session. The server still requires operator login, CSRF, same origin, expected mode, an intact existing ledger, the approved service and both ceilings before dispatch. The agent will review the unchanged scene's count before one **Read in Hindi** action.

The reviewed continuation was applied with all prior reservations retained; the one approved retry was then rejected by the provider. The saved English scene survived reload, and the original entry was observed unchanged. API Usage reported no translation entry after one refresh; Token Factory still showed the earlier story's 473 input / 235 output tokens and INR 0.01 rounded spend. No entry is not proof of a final zero charge. The next step is private verification of the active Sarvam key; no extra authentication probe or processing request is included. The first attempt's original upstream category remains unknown; the 403 result definitively describes this retry only.
