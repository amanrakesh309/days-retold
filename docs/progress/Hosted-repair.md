# Days Retold · hosted transcription and layout repair

**30 December 2026 IST.** The owner reported the repeated Sthira transcript and clutter/placement issues on [days-retold.vercel.app](https://days-retold.vercel.app). The repair is deployed on the existing Oracle/Vercel origin. Final application JAR: **45,108,228 bytes**, SHA-256 `d60e5d194faa3c3e96569f272accbbd4251a0b71660dce7f86aa45947ec1950e`.

## Cause and changes

The public installation deliberately ran `mock`, so transcription returned the fixed Sthira fixture regardless of the recording. The owner explicitly approved real Sarvam transcription, **10 credits total shared by all signed-in writers**, and private key/spending-state transfer to the existing Oracle VM. No diary or account database was uploaded.

- A separate private schema-3 approval admits only **Saaras v4 transcription**. It requires the hosted ingress, explicit `sarvam` profile, CLI grant, private key, retained spending ledger/anchor and writer session. Login never creates an allowance or grants an operator role. Other paid operations remain unavailable to writers.
- The allowance retains every earlier reservation and has a fixed additional 10-credit ceiling, a 128-operation bound and an expiry of **28 January 2027, 18:58:26 UTC**. Restarts and JAR updates do not replenish it. Reservation precedes provider dispatch; duplicate IDs, uncertain debit, exhaustion and expiry stay closed. Pro remains disabled; there is no fixture/provider fallback.
- The frontend now accepts the narrow live-transcription contract with operator access false. It continues rejecting broader live permissions without operator authentication. This mismatch was found in the actual public browser after the first server deployment and fixed before completion.
- Settings no longer repeats the speech-language, format and after-stop dropdown/checkbox controls. Those options remain beside Record. Artwork changes preserve existing recording preferences.
- The desktop Diary date index is wide enough for all seven 44px targets without its earlier cramped scrollbar. Smaller screens stack; at 320px the week can scroll inside its own container while the page stays within the viewport.
- Recording options render in a body portal rather than inside the animated notebook. Positioning, focus return and visible unavailability feedback are retained.
- A live-profile change first offers a guarded local move of the same writer's earlier demo diary into an empty live diary. It preserves originals, drafts, takes, chapters, cached audio and preferences, rotates IDs to reject late writes, and turns automatic transcription off until chosen again. Starting a separate diary preserves the earlier copy. Nothing is sent to Sarvam by the move.

## Observed verification

The final combined `./gradlew check bootJar` passed **276 JUnit/MockMvc tests**, **432 Vitest tests in 58 files**, TypeScript, production frontend/JAR builds and the loopback provider-stub check. The existing large frontend chunk warning remains. New tests cover hosted writer/CSRF/origin/mode admission, operator separation, duplicate dispatch, cap exhaustion, grant scope/limits, diary ownership/transfer/races and the simplified preferences. These checks use fictional data and loopback providers, with zero paid requests.

Build tools: Homebrew OpenJDK **21.0.13.0.3**, Gradle wrapper **9.8.2**, Node **26.12.1**. The final public health check returned `UP`, and the deployed JAR hash matched the final local artifact above.

Before the final frontend contract correction, the preceding JAR (`d80e31f…`) passed [13 packaged profile/security cases](Hosted-repair/packaged.json) and [six live-admission negatives](Hosted-repair/admission.json), with no real key access or paid requests. Java classes were unchanged by that final frontend correction. The final JAR was separately started and verified through the actual public origin.

Real public HTTPS checks used only short **fictional macOS-generated speech**, not a physical microphone. Explicit English/Hindi and Original-language format both returned HTTP 200 with `sarvam` / `saaras:v4`, the expected content keywords and preserved negation; the fixed Sthira transcript was absent. Missing CSRF, forged Origin, stale mode and duplicate operation checks returned 403/403/409/409. Four successful paid test operations occurred across the initial automatic/code-mixed probes and the explicit-language verification. The initial Hindi native-script assertion did not pass in code-mixed mode; automatic detection/code-mixed Hindi quality is not claimed verified. [Public transcription evidence](Hosted-repair/public-transcription.json).

After the final JAR update, the retained anchor still recorded those four additional operations and **392,002 reserved subunits** against the approved **10,000,000-subunit** addition (1,000,000 subunits per credit), with no spending stop. These are conservative reservations, not a claim about the provider's final invoice. The redundant temporary uploaded key copy was removed after confirming the installed private copy matched.

Native in-app browser checks observed normal password sign-in after the update, the explicit demo-to-live prompt, and the owner-approved move of only the newly created **Fictional Repair Check** test diary. Its single fictional original remained exact after the move, reload and cancelling an unchanged edit. The test account was signed out afterward; the owner's personal diary was not opened or moved.

Diary and Settings were captured at **320, 390, 430, 768 and 1440 CSS pixels**. Measurements showed no document overflow, zero duplicate dropdowns in Settings and seven Diary day targets of at least 44px. The recording panel was observed within the actual 390 × 900 viewport, and closing it restored focus. Fictional screenshots remain ignored under `runtime/hosted-repair/screenshots/`. [Browser evidence](Hosted-repair/public-layout.json).

## Deployment and limits

The complete JAR still runs as the unprivileged `days-retold` service. The same persistent account database, public origin, proxy boundary and HTTPS route were retained. Prior application versions and a stopped-account database backup were preserved. The spending ledger was copied only after consistency checks on a disposable snapshot; the local originals were unchanged during preparation. Subsequent application updates retained the same deployed grant, ledger and anchor.

Initial admission rejected an overlong approval-description field before live processing was enabled. The private description was shortened and passed the actual Java loader; the cap, baseline, scope and expiry stayed unchanged. No allowance was reset to recover from that configuration failure.

The private configuration transfer and test-diary move each received explicit owner approval after automatic review requested more specific authority. Credentials, private grants, account files, raw recordings and provider responses are excluded from the public source and reports.

Production Google OAuth remains unconfigured. Story generation, translation and narration are not enabled by this transcription-only allowance. Physical microphones/phones, arbitrary recordings, sustained load and universal recognition accuracy are unverified. Review every transcript before inserting it. This later repair does not change the original final-submission acknowledgement or filmed demo tag.

Principal checks:

```sh
./gradlew check bootJar --console=plain --no-daemon
python3 tools/verify-packaged.py --java /path/to/java21 --port 18781 --report docs/progress/Hosted-repair/packaged.json
python3 tools/verify-p7-admission.py --java /path/to/java21 --port 18790 --report docs/progress/Hosted-repair/admission.json
```
