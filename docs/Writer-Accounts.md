# Days Retold · writer accounts

Personal diaries require a confirmed writer session. Visitors can read the fictional sample without signing in. Writers can register with a username/password or use Google after the installation owner configures an OAuth client.

## Run locally

Build and start the packaged application:

```sh
./gradlew check bootJar
java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=mock --server.port=8087
```

Open [Days Retold](http://127.0.0.1:8087), choose **Sign in → Create an account**, then enter your name, username and password. Registration signs you in automatically. The mock profile needs no provider credentials or paid credits. Google is visibly unavailable until configured.

Usernames are case-insensitive, 3–32 ASCII characters, starting with a letter; letters, numbers, `.`, `_` and `-` are allowed. Passwords contain **15–128 Unicode characters**, including spaces. Confirmation must match exactly. Controls and a small local list of common passwords are rejected; there is no claim of a comprehensive breached-password check. Passwords use salted Spring Security PBKDF2-HMAC-SHA256 with 600,000 iterations and are never stored as plaintext. There is no password recovery, email delivery, password-change screen or account-linking screen in this release; keep the password in a password manager.

## Google setup

The owner's local installation now has a confidential **Web application** OAuth client in Testing mode. Real Google sign-in, logout and repeat sign-in passed after the owner completed Google's device verification; normal username/password login remains enabled and tested. See the [local verification record](progress/Google-Sign-In.md). Other installations still need their own private client configuration. Google's [OpenID Connect setup](https://developers.google.com/identity/openid-connect/openid-connect#settingup) and [web-server credential instructions](https://developers.google.com/identity/protocols/oauth2/web-server#creatingcred) describe the console workflow and redirect requirements.

1. Select or create a Google Cloud project. Configure the Google Auth Platform branding/consent screen for **Days Retold**, including the owner/support information requested by Google. Choose an audience appropriate to your users and add the intended testers if using a restricted testing setup.
2. In **Clients**, create a **Web application** client. Add the exact authorised redirect URI below. Scheme, hostname and port must match the URL used to open the app.
3. Copy/download the client ID and secret into private storage before closing the creation dialog; Google warns that the secret cannot be viewed/downloaded again afterward. Keep the configuration outside source control. The server uses only `openid` and `profile`; it does not request Gmail, Drive, email access or offline refresh tokens. No browser SDK or JavaScript client secret is needed for this server flow.
4. Put the settings below in a private Spring properties file with permissions limited to the application owner. Do not paste a real client secret into chat, a command argument, a screenshot or source control.
5. Start the application with that private file and open the matching origin. Choose **Continue with Google**. Complete consent and confirm that the account name appears. Test logout, another login and the fictional diary journey before using it for a demonstration.

Packaged local redirect:

```text
http://127.0.0.1:8087/login/oauth2/code/google
```

Example **private** properties file, with placeholders to replace locally:

```properties
twisted-diary.accounts.google.enabled=true
twisted-diary.accounts.google.client-id=REPLACE_LOCALLY_WITH_WEB_CLIENT_ID
twisted-diary.accounts.google.client-secret=REPLACE_LOCALLY_WITH_WEB_CLIENT_SECRET
twisted-diary.accounts.google.public-base-url=http://127.0.0.1:8087
```

```sh
java -jar server/build/libs/twisted-diary.jar \
  --spring.profiles.active=mock \
  --spring.config.additional-location=file:/absolute/private/days-retold.properties
```

Use an actual private path. Spring does **not** auto-load `.env`. `.env.example` is documentation only. Starting Google sign-in requires the explicit enabled flag and all three valid settings; partial/missing configuration leaves the Google button disabled. Native registration/sign-in remains available.

For this owner's local run, the private settings are in the ignored `runtime/writer-login/google-oauth.properties` file with mode 0600. Real client credentials are absent from the public source, JAR and verification reports. The accounts database remains separate and persistent across app restarts.

For Vite development, use `http://127.0.0.1:5177`, register `http://127.0.0.1:5177/login/oauth2/code/google`, and set `public-base-url` to that origin. Vite proxies `/api`, `/session`, `/auth`, `/oauth2` and `/login/oauth2` to the loopback backend on 8087. Keep the same hostname in the frontend URL and callback. The Vite and packaged origins have separate local diaries.

For a hosted installation, use its actual **HTTPS** origin and `<origin>/login/oauth2/code/google` as the callback. Non-loopback HTTP origins, paths, queries, fragments and userinfo are rejected. HTTPS Google callbacks enable Secure session cookies; `sarvam` already requires Secure cookies. Configure HTTPS/Secure cookies for every public installation, including native-only installations. Preserve a single external origin through the proxy and suppress credential/code query strings in proxy logs. Deploy the complete JAR with a persistent private accounts volume. A static frontend host alone cannot run the authentication backend. No public deployment or hosted sign-in has been verified here.

## Identity, storage and existing diaries

| Data | Location and behaviour |
| --- | --- |
| Account ID, username, display name, salted password hash or Google issuer/subject, creation time | Separate server H2 file, default `runtime/accounts/accounts.mv.db` |
| Original writing, drafts, stories, translations, chapters, preferences and saved audio | Browser IndexedDB, separated by server profile, purpose and server-issued account UUID |
| Paid processing identity, allowance and ledger | Existing separate operator/session/spending controls; writer registration grants no operator role |
| Google access/refresh tokens and ID-token contents | Not persisted in the accounts file or retained in the writer session after a successful callback |

Google identity uses its verified issuer and subject. Matching names/emails do not link accounts. A password account and a Google account therefore have separate IDs and separate local diaries; signing into one does not import the other. We do not request or store Google email addresses.

Existing diaries saved before accounts remain untouched and unassigned. On **Home** or **Settings**, an empty writer account offers **Move my earlier diary here**. Explicitly confirm that the earlier diary belongs to you before moving it. The move is local and transactional, preserves the original words/derived records, rotates the diary ID to reject old-tab writes, and refuses to merge into an account that has started a diary. Other writers and the public sample are preserved. Until you choose to move it, the earlier diary stays stored but does not appear in a signed-in writer's collection.

Signing out preserves saved local data. It waits for staged draft writes and blocks with a copy/retry message if words cannot be saved. If a session expires, personal pages lock; in-memory buffers are retained for that writer during the same page lifetime and restored after signing back into that account. Reloading/closing a page can lose unsaved buffers; heed the browser's leave-page warning and copy unsaved text. Account switching aborts the old page's pending work and opens the new account's workspace.

Sign-in does **not** encrypt browser storage, provide cross-device synchronisation or back up a diary. A person with access to the same browser profile/device tools may inspect local data. Clearing site storage removes browser-owned data. Keep a private browser profile on shared devices. Back up the accounts database securely and preserve its IDs across releases; replacing it with newly registered identities does not recover the old account's local diary.

## Configuration and session controls

| Spring property | Default / purpose |
| --- | --- |
| `twisted-diary.accounts.database-base` | `./runtime/accounts/accounts`; private persistent base path ending in `accounts`, without `.mv.db` |
| `twisted-diary.accounts.registration-enabled` | `true`; false prevents new native/Google accounts while existing accounts can sign in |
| `twisted-diary.accounts.google.enabled` | `false`; explicit Google opt-in |
| `twisted-diary.accounts.google.client-id` | Absent; Web application client ID |
| `twisted-diary.accounts.google.client-secret` | Absent; server-only client secret |
| `twisted-diary.accounts.google.public-base-url` | Absent; fixed browser-visible origin used for the callback |
| `server.servlet.session.timeout` | `10m`; inactivity timeout, not a permanent login |
| `server.servlet.session.cookie.secure` | Required on public HTTPS; automatically true for `sarvam` and configured HTTPS Google callbacks |

The accounts file uses a separate H2 schema and is excluded from Git/build inputs. The parent directory/file use 0700/0600 where POSIX permissions are supported. This is single-process file storage, not a distributed identity service. Process restart expires HTTP sessions; account records remain. Native attempts are bounded per actual peer address per process/minute: 5 registrations and 10 logins. Forwarding headers do not select that address, so a reverse proxy can make users share a limit; configure an appropriate trusted edge limit before wider use. Limits are not a distributed abuse service.

Session cookies are HttpOnly and SameSite=Lax so Google's top-level callback can carry the state session. Mutation requests still need the current CSRF token and matching Origin. Successful registration/login rotates the session ID and CSRF token. Spring validates OAuth state, PKCE, nonce, signature, issuer, audience and token expiry; custom token-verification code is not used.

Writer and operator contexts have separate session keys. Writer authentication clears an existing operator context; an operator sign-in does not create a writer account. Operator sign-out preserves a writer session. Writer sign-out closes both. Neither login nor logout sends a waiting excerpt, recording or story.

Regular writer menus and guides do not show an operator sign-in. An already-authenticated operator can see **Manage processing access**; the owner can reach `/operator` directly for setup. These controls remain necessary for paid processing and do not grant writer accounts spending permission.

## Endpoints and checks

| Endpoint | Contract |
| --- | --- |
| `GET /auth/session` | Schema 1; confirmed safe account identity or null, registration/Google availability, CSRF token; no-store |
| `POST /auth/register` | Form: username, displayName, password, confirmation; CSRF; 201 and authenticated session |
| `POST /auth/login` | Form: username, password; CSRF; generic 401 for incorrect/unknown credentials |
| `POST /auth/logout` | CSRF; invalidates writer/operator session and expires cookie |
| `GET /oauth2/authorization/google` | Configured standard OAuth entry; no client secret in the browser |
| `GET /login/oauth2/code/google` | Spring callback, fixed `/home` success or safe `/login?error=google` failure |

Account errors are safe JSON; pages `/login` and `/register` receive the React shell. No diary CRUD or diary-upload endpoints were added. See the [initial implementation report](progress/Writer-Accounts.md) and [real local Google verification](progress/Google-Sign-In.md) for tests, artifact details and the remaining hosted/device limits.
