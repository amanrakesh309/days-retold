# Days Retold · writer accounts

The owner authorised username/password registration and sign-in, Google sign-in with setup instructions, and required sign-in for personal diaries before recording the final video. The fictional sample stays public. This extends the original P0–P6 identity/storage scope; the plan, architecture, UI brief, phase prompts and AGENTS boundary now record the authorised extension. Baseline: `5bcd61de74ddd84f8ea722e81da9d77d029d4aad` on main.

## Delivered behaviour

- Native self-registration signs the writer in automatically. Case-insensitive usernames, confirmed 15–128-character Unicode passwords, salted Spring PBKDF2-HMAC-SHA256 (600,000 iterations), safe credential failures, CSRF/Origin checks, session/token rotation and bounded peer-address attempt limits are implemented.
- Spring Security 7.2.1 handles Google authorization-code OIDC with state, nonce and PKCE. Only `openid`/`profile` are requested. Fixed Google endpoints and an explicit safe callback origin prevent caller-selected provider/callback URLs. Google is honestly unavailable until enabled and fully configured. No OAuth client was supplied or created.
- Writer IDs and password hashes/Google subjects persist in a separate private H2 accounts file. Diaries, chapters, drafts, translations, preferences and audio remain browser-owned. No diary CRUD/content-persistence endpoint was added. Google tokens are discarded after the callback; the retained session principal contains only writer identity/role.
- Personal pages wait for a confirmed session and then open the workspace for that server-issued UUID. Switching writers remounts/aborts the prior page and uses separate IndexedDB workspaces. The public sample remains separate. Writer authentication cannot inherit operator permissions; operator logout preserves a writer session, and writer logout closes both.
- Saved diaries survive sign-out. Failed draft writes block voluntary sign-out with a copy/retry message. On expiry, personal pages lock while the same-page writer memory retains unsaved buffers for reauthentication. Buffers are never reassigned to another account.
- Earlier unowned diaries remain untouched. An empty account offers an explicit local ownership transfer on Home/Settings. The transaction preserves originals and derived records, rotates the diary ID to reject old-tab writes, refuses a used destination and rolls back completely on storage failure.
- Responsive sign-in/registration pages use the existing warm paper/ink interface, real labels/autocomplete, safe errors, keyboard navigation, a public sample link and truthful local-storage limits. Vite proxies the auth/OAuth routes as well as existing APIs.

[Owner setup and configuration](../Writer-Accounts.md) includes exact packaged/Vite/HTTPS callbacks, private client-secret configuration, database persistence, registration controls, identity/account-linking behaviour and current limits. README and submission readiness now account for the added login journey. No final video, Checkpoint 5 receipt or submission acknowledgement was invented.

## Observed verification

| Check | Result |
| --- | --- |
| JUnit / MockMvc | **268 passed**, zero failures/errors/skips |
| TypeScript / Vitest | Type check passed; **426 tests in 57 files** passed |
| Production frontend / combined JAR | Passed |
| Chromium | **150 passed**, zero unexpected/flaky/skipped cases |
| Packaged profile/route/security scenarios | **13 passed**, including missing/conflicting/unknown profiles and zero-paid admission |
| Paid-admission negative scenarios | **6 passed**, zero provider POSTs |
| Packaged account scenarios | **2 passed**: native registration/login/logout, identity after process restart, configured/unconfigured Google availability and cookie configuration |
| Account file permissions | Observed **0600** on the fictional local file |
| Sarvam traffic / credits | **0 / 0** |

Google tests perform the complete Spring callback against loopback token/JWKS endpoints using freshly generated fictional keys and signed test tokens. Valid callbacks yield stable writer IDs without operator access or retained tokens. Wrong/replayed state cannot call the token endpoint; invalid nonce, audience, issuer, expiry and signature fail closed. Different subjects sharing an email claim remain separate. Configuration tests reject partial/unsafe origins and fix the redirect to the configured origin.

Storage/UI checks cover owner isolation, selected reset/ID rotation, unchanged legacy data before consent, explicit transfer, transfer refusal and transaction rollback, disabled Google before configuration, safe failed login/password clearing, public sample access, expired-session locking/recovery and blocked logout when draft persistence fails. Existing diary-to-book, unchanged originals, chapter/memory, recording, translation, cancellation and playback checks remain green.

Actual Chromium layouts were exercised on `/login` and `/register` at **320, 390, 430, 768 and 1440px**, including keyboard Tab into password and **CSS 200% zoom** without horizontal overflow. Twenty fictional screenshots remain local/ignored. Login 320/390, registration 430/768/1440 and login 768 zoom were visually inspected. A long writer name exposed an existing tablet/zoom header constraint; compact headers now reveal the full name inside the account menu. See [layout metadata](Writer-Accounts/layout-verification.json).

Commands were run against a private source copy with an isolated accounts directory and sanitised Java/Node environment:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
cd web
npm run typecheck
npm test -- --run
```

The final combined build includes the explicit legacy-transfer UI and storage-failure rollback tests, truthful Google-availability feedback while session metadata is loading, and disabled H2 account trace logging. All public production inputs were byte-compared with the verified JAR build copy; no production change followed the final packaged/browser checks.

From the repository root, with the packaged mock JAR on an isolated loopback port for the browser command:

```sh
PLAYWRIGHT_BROWSERS_PATH=web/.browsers PLAYWRIGHT_BASE_URL=http://127.0.0.1:18887 \
  node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /absolute/java21/bin/java --port 18888
python3 tools/verify-p7-admission.py --java /absolute/java21/bin/java --port 18889
python3 tools/verify-writer-accounts.py --java /absolute/java21/bin/java --port 18890
```

The browser setup creates a fictional account through real CSRF-protected endpoints; each browser context still owns independent IndexedDB. New anonymous/authentication cases use empty cookie state. Existing diary-unit tests exercise the extracted diary composition directly, while new application-root tests verify the required session gate. No production authentication bypass or test-only endpoint was introduced.

Versions: Java **21.0.13.0.3**, Gradle **9.8.2**, Spring Boot **4.2.1**, Spring Security **7.2.1**, Node **26.12.1**, npm **11.20.0**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2**, Playwright **1.66.1**, Chromium **161.0.8219.4**. The new OAuth starter uses Boot-managed versions recorded in the dependency lock; unrelated dependency versions were preserved.

Verified JAR: **45,100,523 bytes / 43.01 MiB**, SHA-256 `ba08d0154cf39f8805b57476c9bd0a6525599b7ad6dc755507dab8e775bbea05`. Runtime OAuth dependencies account for approximately 2.75 MiB beyond the previous artifact. Generated media, private H2 files, login state, build outputs and downloaded dependencies remain excluded from Git.

Evidence: [aggregate](Writer-Accounts/verification.json), [packaged profiles](Writer-Accounts/packaged-verification.json), [paid admission](Writer-Accounts/admission-verification.json), [packaged accounts](Writer-Accounts/packaged-accounts.json), [layouts](Writer-Accounts/layout-verification.json), [scoped credential-pattern check](Writer-Accounts/hygiene-verification.json).

## Limits and next step

**Live Google consent/sign-in is untested** until the owner creates and privately configures a Web application OAuth client. Mock OAuth success is not labelled as live Google verification. Secure cookies were observed for the configured HTTPS callback using explicit synthetic cookie transport on loopback; hosted TLS/browser transport was not tested. No deployment, physical-device/microphone verification, new Sarvam/model/voice-quality check, paid request, final video or final form submission occurred.

This release has no password recovery/change UI, email verification/delivery, account linking/deletion UI, encrypted local vault or cross-device diary sync. Account IDs depend on preserving the separate accounts file; the attempt limiter and file store are single-process facilities. Scoped credential-pattern checks exclude ignored private/runtime files, binary media and nested third-party JARs and are not a complete security certification. Existing local work, private writing, provider credentials, retained spending state and owner processes were preserved.

The next owner action is the [Google client setup](../Writer-Accounts.md#google-setup), followed by a fresh real Google login/logout check. The final video should then show the same authenticated source candidate and accurately labelled story/provider output.
