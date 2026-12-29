# Days Retold · real Google sign-in and writer menu cleanup

On 29 December 2026, the owner requested Google OAuth setup and real sign-in testing before the final video, while retaining normal username/password registration and login. After completing Google's device check, the owner also asked to remove the confusing operator access shown to an already-signed-in writer.

## Result

Real Google sign-in, logout and repeat sign-in passed on the configured local installation at `http://127.0.0.1:8087`. `/auth/session` confirmed `authenticated: true` and provider `google`; a new login after logout restored the same writer account. The final updated JAR was retested with the same successful results. The owner completed Google's passkey/device verification and initial consent; these steps were not simulated or bypassed.

Normal username/password registration, incorrect-password rejection, case-insensitive correct login and logout passed against the running app. Password login was repeated with the real Google client enabled and after replacing/restarting the app with the final JAR. A fresh fictional native account was also registered and tested on that final Google-enabled build. The same earlier native account ID survived the restarts, and registration remains enabled. The login page offers both methods.

Google and native writer sessions had **no operator privileges**. Ordinary writers now see Settings and writer sign-out in the account menu, with no operator sign-in link or prompt in the guide. **Manage processing access** appears only when server capabilities already confirm an authenticated operator. The owner can still open `/operator` directly. All backend role, CSRF, same-origin, live-session and spending controls remain necessary for paid work and were retained; writer login does not grant spending permission.

Login/logout hints now describe the selected account instead of implying every sign-in is an operator session. The new service-access explanation has a Hindi translation. The settings navigation cases were updated for the removal of the regular-writer operator link while preserving draft and sample scope.

## Private setup

A Google Web application client was created for the exact local callback `http://127.0.0.1:8087/login/oauth2/code/google`. Its consent configuration remains **External / Testing**, with one approved test user. The owner approved the contact details, completed Google's required policy agreement and entered the client secret privately after the browser download did not yield an accessible local JSON file. No client secret, native test password, Google email/subject, account UUID, authorization code or provider token is included in this report or public source.

The local app uses ignored `runtime/writer-login/google-oauth.properties`, mode **0600**, and the separate persistent account file. Google requests only `openid`/`profile`. The running app stays in `mock` for AI services. No Sarvam key was read or paid operation requested. The existing unowned local diary was left unassigned; no private writing was opened, copied or transferred during these checks.

## Verification

| Check | Observed result |
| --- | --- |
| JUnit / MockMvc | **268 passed**, no failures/errors/skips |
| TypeScript / Vitest | Passed; **426 tests in 57 files** |
| Production frontend / combined JAR | Passed |
| Chromium | **150 passed**, no unexpected/flaky/skipped cases |
| Packaged profile/route/security scenarios | **13 passed** |
| Paid-admission negative scenarios | **6 passed**, zero provider POSTs |
| Packaged account scenarios | **2 passed**, including native persistence across process restart |
| Real local Google | Callback, provider identity, logout and repeat login passed |
| Real local native auth | Registration, wrong-password rejection, correct login and logout passed; retested with Google enabled |
| Signed-in writer UI | No operator link in the account menu or sign-in prompt in guide; observed on the running final build |
| Sarvam requests / credits | **0 / 0** |

The offline Google tests remain fictional loopback OIDC cases, separate from the real Google observations above. The full Chromium suite uses fictional writer accounts, isolated browser storage and loopback fixture processing; intercepted operator capabilities in its owner-menu case do not claim real operator authentication. Existing chapter, original-preservation, sample, recording, translation and layout checks remain covered.

An isolated source copy based on `cfbb9fcb1b76029a99bebf857693db6d21b69ebe` plus this UI cleanup was used for verification. Concurrent deployment preparation was preserved separately. Commands:

```sh
./gradlew --offline --no-daemon check bootJar --console=plain
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18887 \
  node web/node_modules/playwright/cli.js test --config web/playwright.config.ts --reporter=json
python3 tools/verify-packaged.py --java /absolute/java21/bin/java --port 18888
python3 tools/verify-p7-admission.py --java /absolute/java21/bin/java --port 18889
python3 tools/verify-writer-accounts.py --java /absolute/java21/bin/java --port 18890
```

The same Java 21.0.13.0.3, Gradle 9.8.2, Spring Boot 4.2.1 / Security 7.2.1, Node 26.12.1, npm 11.20.0, TypeScript 7.1.2, Vite 8.4.6, Dexie 4.4.7, Vitest 5.1.2, Playwright 1.66.1 and Chromium 161.0.8219.4 toolchain was used. Dependency versions did not change.

Final JAR: **45,100,698 bytes / 43.01 MiB**, SHA-256 `692ab2f33fc417ec7130be124de74e0478639cab7078457797a9e0a8005831aa`. The running local app uses that exact artifact. Credentials, databases, browser state, logs and generated screenshots remain private/ignored.

Evidence: [aggregate](Google-Sign-In/verification.json), [real local auth](Google-Sign-In/live-verification.json), [packaged profiles](Google-Sign-In/packaged-verification.json), [paid admission](Google-Sign-In/admission-verification.json), [packaged accounts](Google-Sign-In/packaged-accounts.json), [scoped hygiene](Google-Sign-In/hygiene-verification.json).

The scoped credential-pattern scan found no matches in the selected public source candidate, all main-reachable text history and 164 first-party packaged entries. It excludes ignored private runtime data, binary media and nested third-party JARs. The 49 local documentation links resolved, 12 shell examples parsed, and the private OAuth/account files remained ignored. This is a scoped hygiene check, not a complete security certification.

These observations establish local authentication for this configured installation. Hosted Google sign-in, public deployment, physical-device/microphone quality, new Sarvam/model/audio quality, final video and final submission remain outside this verification. A different origin needs a matching registered Google callback and its own browser-owned diary state. The final video should use the matching source/build and clearly label AI fixtures, saved results and actual live provider output.
