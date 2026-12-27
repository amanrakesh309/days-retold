# Before the first Sarvam credits

The owner approved **one English fantasy preview, at most 1 integration credit**, then **one Hindi translation, at most 3 additional integration credits**, using standard public pricing with no special minimums. The story succeeded. The one translation attempt returned app HTTP 503 without saving Hindi; no retry ran. Both grants are closed and their used-attempt markers remain intact. The app retains **0.14294 + 2.792 = 2.93494 integration credits** and spending is paused with `UNCERTAIN_DEBIT`. See the [translation result](translation-live-result.json) and [provider usage review](provider-usage-review.json). The owner and admitted server handled the key privately; no key/password value was inspected by the agent. Pro access/pricing remains unconfirmed and narration stays disabled.

**Current scope:** the separately approved fresh-key Hindi retry succeeded once, within its 3-credit additional cap. All **8.51894 integration credits** remain reserved across four operations, including earlier uncertain amounts. Every grant is closed; no further paid request is authorised. Saved Hindi survives reload and opens with the keyless restricted reader without a new operation. The English scene, source title and original remain available. The broader seven-call proposal below remains unapproved. Personal text stays in the browser and is omitted from evidence. See [successful result](fresh-key-hindi-live-result.json) and [provider usage](fresh-key-usage-review.json), which reports 698 characters and INR 1.40 rounded translation spend.

A subsequent zero-credit investigation prepared the [one-retry plan](translation-retry-plan.md), including a strict one-operation limit and a standalone approved continuation that retains every existing reservation. The owner then approved that exact scope; the continuation and retry have not yet been applied. Fresh [launch preflight](retry-launch-preflight.json) passes without a key or mutation. The expected new hold is 2.792, giving a 5.72694 expected cumulative hold. The owner now enters a known-active key privately using the prepared launcher.

Sarvam's public [pricing FAQ](https://www.sarvam.ai/api-pricing) states that INR 1,000 purchases 1,000 credits. The [API pricing](https://docs.sarvam.ai/api/getting-started/pricing) confirms the story input/output rates across self-serve plans and excludes GST. The owner confirmed standard public pricing and no special minimums. Private sessions reserved twice the public ex-GST rates as a conservative application bound. Token Factory now shows 473 input and 235 output tokens with INR 0.01 rounded spend for the story; the rate calculation is INR 0.010605 before GST. API Usage showed no matching translation entry at inspection, which does not prove zero charge. No balance or personal account identifiers are recorded here.

## Original broader proposal — historical, not approved

The following seven-call proposal is retained for later phase planning. Its ten-credit cap and additional services are not enabled by the current one-story approval.

1. **Private key setup.** Have a working Sarvam key ready in the terminal that will launch the server. Do not paste it into chat, code, command arguments, screenshots or a public document. We will prepare the ledger/operator/session first, then you can enter the key locally without echo. Setting a key alone enables nothing.
2. **Billing confirmation.** Confirm the account plan and whether one project credit corresponds to INR 1; confirm how GST/minimums/rounding affect the debited credits. Confirm that enough funds are available without publishing the balance. The example rates are deliberately marked unconfirmed.
3. **Explicit cap.** Proposed first session: at most **10 integration credits**, within the existing 30-credit integration allowance. No beta or demonstration allocation is used. Approve that cap only after the unit/rate assumptions are confirmed. It is not active now.
4. **Fictional test input.** The text-only Blue Door fixtures are already available. The transcription check will need a fresh short recording of the approved fictional Hinglish line, captured only after your mic consent. Typing is available throughout.

We will handle local operator setup, once-only ledger provisioning, private file permissions and expiry. For the first local check the server stays loopback-only. A public HTTPS host, physical-phone journey and the Mac-off hosted check need separate deployment authorisation and remain pending.

## Concrete proposed test

The phase plan puts the Pro A/B/C check before the broader live sequence. Pro is currently blocked. The following non-voice test is a proposed order change that needs the owner’s explicit approval; it has not been executed.

Run once, with no automatic retries: one fresh fantasy and one comedy, the three Blue Door story calls including the rejected preview, one transcription and one translation. Replay any saved result locally. This is **5 story + 1 transcription + 1 translation + 0 narration calls**. Failure/uncertain debit stops the ledger for review rather than repeating a request.

The offline `:server:livePreflight` report uses the full maximum legal story payload, a 768 billed-output-token cap, up to 30 seconds of recording, and up to 1,600 conservative translation billing units. It forecasts **INR 4.328150 before GST**, or **INR 8.656300 at twice the public PAYG rates**. Those are application bounds under the stated pricing/token assumptions, not an account charge guarantee. The session's integer credit ceiling stays authoritative after the conversion is confirmed.

Rates checked against [official pricing](https://docs.sarvam.ai/api/getting-started/pricing): 105B input/output INR 10/25 per million tokens, transcription INR 0.49/minute billed by second, translation INR 2/1,000 characters; public prices exclude GST. The [platform FAQ](https://docs.sarvam.ai/api/platform/faq) says there is no per-key/workspace spending cap. Our ledger limits this application; other account keys remain outside it.

## Pro is a separate blocked step

Before A/B/C or any narration, obtain the organiser's Pro enablement and billing terms, verify the current beta REST contract and candidate voices, and approve its separate evaluation cap. The public price page does not list a v4 Pro rate, and the supplied preview URL could not be retrieved through the web tool. No Pro, Flash or other voice is exposed as a verified live choice. B06 is pending.

## Staged startup contract

The public [example](../../../config/live-session.example.json) has `approved: false`, `pricesConfirmed: false`, placeholder IDs/times and no secret. It cannot activate anything. After the above approval, a private owner-only session file will pin the existing ledger UUID, current reserved total, absolute session ceiling, permitted services, verified rates and an expiry no more than two hours away.

The server requires an explicit `--live-session=/absolute/private/session.json` argument, `sarvam` profile, configured operator, valid private approval file and intact existing ledger before it reads `SARVAM_API_KEY`. Environment flags or a key alone cannot enable processing. Changing/removing the session file, expiry or exhausted session allowance stops further work. Invalid setup leaves the signed-out sample and local writing available.

The example launch shape (not executable until the private setup is prepared) is:

```zsh
# In your own terminal, after approved private setup; the read does not echo the key.
read -s 'SARVAM_API_KEY?Sarvam API key: '
export SARVAM_API_KEY
printf '\n'
java -jar server/build/libs/twisted-diary.jar \
  --spring.profiles.active=sarvam \
  --spring.config.additional-location=file:/ABSOLUTE_PRIVATE/operator.properties \
  --live-session=/ABSOLUTE_PRIVATE/session.json
```

Key entry and server launch do not submit content. A later reviewed user action with an authenticated operator session and CSRF token is required for each provider request. Do not run this with real credentials yet; finish the rate/cap approval first.
