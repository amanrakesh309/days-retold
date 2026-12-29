# Days Retold · public Google sign-in

**30 December 2026 IST · completed on [days-retold.vercel.app](https://days-retold.vercel.app/login).** Real Google sign-in, sign-out and repeat sign-in passed in the actual browser. Username/password login, open registration and the published fictional reviewer account remain available. Authentication checks made zero AI processing requests.

## Google configuration and privacy

The owner approved production OAuth setup, the exact public callback, private credential transfer to the existing Oracle VM, the Google API Services User Data Policy acceptance, and the temporary console/restart recovery required to restore restricted SSH.

A separate **Days Retold Production** project and **Days Retold production web** client were created, following Google’s [separate-project guidance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance). The existing local client and loopback callback were retained. The production client has only `https://days-retold.vercel.app/login/oauth2/code/google` as its callback. The declared non-sensitive scopes are `openid` and `userinfo.profile`; the app requests `openid profile`. No JavaScript origin is needed for this server-side flow.

Branding uses Days Retold’s approved support/contact address, public home URL, exact hosted domain and the new [public privacy page](https://days-retold.vercel.app/privacy). The project remains **Testing**, with no completed brand verification or switch to In production. Google documents a [basic-sign-in exception](https://support.google.com/cloud/answer/15549945) to normal test-user restrictions and seven-day authorization expiry for these scopes. The consent screen displayed the app’s domain and basic name/profile access. Only the owner’s Google account was manually tested; other accounts, Workspace restrictions and physical devices were not.

Private Google configuration is kept in an ignored local file at mode 0600 and in a separate server file at **0640 root:days-retold**. No credential is embedded in frontend code or public evidence. An enabled button is treated as configuration availability; the real callback was verified separately.

## Application changes

- Added public `/privacy`, linked from login, registration and the landing page. It describes sign-in metadata, browser-owned writing, chosen provider processing, essential sessions, hosting, retention and account-removal contact.
- The privacy route bypasses personal workspace creation and remains readable during an authentication-service failure. The server explicitly serves its deep link and retains safe JSON for unknown routes.
- Google and password providers remain separate writer identities, without automatic email linking. Their browser workspaces remain separate. Authentication grants no operator role and starts no AI request.
- Kept the same persistent accounts database, spending ledger/anchor, exact transcription grant and existing service configuration while adding private Google settings.

## Verification

| Check | Observed result and evidence |
| --- | --- |
| Combined build | **276 JUnit/MockMvc tests**, **433 Vitest tests in 58 files**, TypeScript, provider-stub check, production frontend and packaged JAR passed. [Build](Hosted-Google/build.json). |
| Packaged profiles/security | **13 passed**, including twelve known UI routes with `/privacy`, safe errors, profile conflicts, restricted live startup and zero paid requests. [Packaged cases](Hosted-Google/packaged.json). |
| Packaged accounts | **2 passed** using fictional credentials, including native identity persistence across restart with Google configured. These are loopback checks. [Account cases](Hosted-Google/packaged-accounts.json). |
| Real public native authentication | Password login/logout, incorrect-password rejection, CSRF/Origin rejection, Secure/HttpOnly/Lax cookies, retained native identity and transcription-only writer permissions passed after the final configuration restart. [Public checks](Hosted-Google/native-after.json). |
| Registration and reviewer | A fresh fictional account registered successfully. Its subsequent login/logout and the original published reviewer’s retained identity passed after restart. [Registration](Hosted-Google/registration-after.json), [original reviewer creation](Hosted-Google/public-reviewer.json). |
| Real public Google | Consent and callback reached `/home`; the rendered session identified provider `google`. Sign-out returned to login. Repeat Google sign-in restored the same writer ID. The browser also signed in/out with the public fictional password reviewer. Registration fields, Google link and signed-out privacy page were observed. [Browser observations](Hosted-Google/browser.json). |
| Layout | Actual loopback browser checks at 320, 390, 430, 768 and 1440 CSS pixels had no document overflow. Captures at 320 and 1440 were inspected. The hosted sign-in, registration and privacy screens were also observed. [Local layout](Hosted-Google/local-layout.json). No physical-phone claim. |
| Restricted SSH recovery | Strict known host key retained; active/persistent guest rules allow SSH only from the current single IPv4 `/32`. All other guest rules retained. Public-key SSH remains enabled, password/keyboard-interactive SSH and root login remain disabled. Normal boot has no recovery arguments. Temporary Oracle console connection and its private key were removed. [Recovery](Hosted-Google/ssh-recovery.json). |
| Final host state | Same tested JAR; account/budget state retained; application and proxy active; ledger operation count **34 before and 34 after** auth checks. Temporary uploaded files and the obsolete incorrect-credential backup were removed. [Final state](Hosted-Google/final-host.json). |
| Scoped hygiene | **29 staged files**, **195 first-party JAR resources** and **21 referenced Git text revisions** were checked. No selected-source/packaged credential-pattern matches, exact private Google credential matches in the text history, or packaged private configuration/database files were found. [Scope and limits](Hosted-Google/hygiene.json). |

Toolchain: OpenJDK **21.0.13.0.3**, Gradle **9.8.2**, Node **26.12.1**. The existing large frontend chunk warning remains. The deployed JAR is **45,109,556 bytes**, SHA-256 `e9ec98f763b62118f5c469388125e2e139e73ad82e94b81f458dbe468d0c5a3e`.

The public reviewer is the owner-requested **Fictional Demo Writer**, with credentials intentionally published in the README by [commit a22970b](https://github.com/amanrakesh309/days-retold/commit/a22970b7e6bdb8ac42323935a654942df56b0d5e). It is an ordinary writer with the existing shared capped transcription allowance. Provider credentials remain private. No personal diary was read or edited during this follow-up.

## Recovery and resolved failures

The admin IP had changed, leaving SSH blocked by the existing guest firewall. OCI ingress was restricted to the current `/32`; an owner-approved temporary serial console and maintenance boot then replaced only the old SSH source in the saved Ubuntu rules. A backup and syntax validation preceded normal startup, strict-host-key SSH verification and console cleanup. No new VM or paid infrastructure was created.

Two application-install attempts rolled back because the installer’s restrictive umask left the public release directory unreadable to the service user. The installer was corrected to set explicit release permissions and verify JAR readability as that user. The subsequent deployment passed admission. [Deployment result](Hosted-Google/deployment.json).

The first real Google callback failed because the saved production file contained the local client’s secret. The matching existing production credential was retrieved from the approved client and saved privately through a one-use loopback form; the listener was closed. No client reset was performed. After the corrected credential was installed and the app restarted, the real Google callback and repeat-login checks passed. [Credential-install checks](Hosted-Google/credential-correction.json), [actual browser result](Hosted-Google/browser.json).

An initial read timeout occurred during the new fictional account’s password-login check. The account had already registered successfully; it was retained rather than duplicated, then passed explicit login/logout verification after the final restart. No performance or availability guarantee is inferred from these checks.

## Commands and limits

The combined and packaged checks used Java 21 selected for this workspace:

```sh
./gradlew check bootJar --console=plain --no-daemon
python3 tools/verify-packaged.py --java java --port 18774 --report docs/progress/Hosted-Google/packaged.json
python3 tools/verify-writer-accounts.py --java java --port 18775 --report docs/progress/Hosted-Google/packaged-accounts.json
```

Owner-specific private helpers under ignored `runtime/hosted-google/` performed the approved transfer, recovery and guarded installation. The final real public HTTP checks were:

```sh
python3 runtime/hosted-google/verify-auth.py --expect-google true --report docs/progress/Hosted-Google/native-after.json
python3 runtime/hosted-google/verify-registration-after.py
```

Actual Google consent, browser password login, sign-out/repeat sign-in and public privacy navigation were separate browser observations, not simulated by those scripts. Earlier loopback OIDC and layout evidence retains its original scope. The existing Sarvam transcription allowance was preserved without an AI request; this follow-up does not re-verify transcription accuracy, story quality, narration or another Google account’s policy restrictions. Password recovery, account merging, diary synchronization and encrypted browser storage remain outside the implemented account scope.
