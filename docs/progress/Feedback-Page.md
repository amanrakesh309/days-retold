# Days Retold · public feedback page

**30 December 2026 IST · implemented, published and deployed.** The owner requested a page for what people liked, disliked and wanted improved, then selected a short form that opens an email draft to the existing public contact, **amanrakesh309@gmail.com**, without a new delivery service. The [public feedback page](https://days-retold.vercel.app/feedback) is now live.

## Behaviour

- Public `/feedback`, reachable from Settings, the account menu, the landing page and sign-in/registration. It remains readable when the account service is unavailable and never opens a personal workspace.
- Three optional prompts: **What did you like?**, **What didn’t work for you?**, **What should we improve?** Any one nonblank answer is enough; each field has a 600-character HTML limit.
- **Open email draft** builds a fixed-recipient, encoded `mailto:` from only these fields. Opening a draft is never reported as sending feedback. The person reviews and sends in their own email app.
- **Copy feedback** includes the address, subject and typed answers. If clipboard access fails or is unavailable, show selectable prepared text and retain the inputs. Empty feedback shows an accessible error and focuses the first field.
- The current warm-paper typography and supplied faded tree artwork are reused. Labels, keyboard focus, a skip link, touch targets and responsive stacking remain available without depending on the illustration. Existing English/Hindi navigation labels include the new links; the standalone page is English, as is the existing public privacy page.
- Feedback lives in component memory only. No feedback endpoint, database, mail provider, automatic account/diary attachment or AI request was added. Known internal links confirm before leaving unhanded feedback, and `beforeunload` requests the browser's normal unsaved-work warning. Browser history navigation is not a persistent draft store.
- The privacy page now explains email delivery, sender details, maintainer correspondence and removal contact. The README explains this workflow. Existing unrelated README and deployment drafts were retained.

This is an owner-authorised extension recorded in the plan, architecture, UI and phase prompts. It preserves the existing diary/account/spending boundaries and does not require a new paid adapter or service.

## Verification

No dependencies changed. The existing Java 21 / Spring Boot 4.2.1 / Gradle 9.8.2 application and React 19.3.1 / TypeScript 7.1.2 / Vite 8.4.6 / Vitest 5.1.2 toolchain built successfully.

```sh
# From web/:
npm run typecheck
npm test -- --run src/feedback/FeedbackPage.test.tsx \
  src/accounts/AuthFlow.test.tsx src/app/Settings.test.tsx

# From the repository root:
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
./gradlew check bootJar --console=plain --no-daemon

python3 tools/verify-packaged.py \
  --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java \
  --port 18833 --report docs/progress/Feedback-Page/packaged-runtime.json
git diff --check
```

| Check | Result and scope |
| --- | --- |
| Focused frontend | **22 passed**. Fixed recipient and encoded Hindi/header-like text; whitespace validation; explicit draft action; no sent claim/network request; copy success/failure; retained input; cancel leaving; public auth-outage route isolation and sign-in entry point. The first run had one unsupported asymmetric matcher in the fallback-value assertion; that test assertion was corrected, then the complete focused run passed. |
| Complete frontend | **441 passed in 59 files**, with TypeScript checking. |
| Complete backend | **276 passed**, no failures/errors/skips. The known-shell-route test includes `/feedback`. |
| Production build | Frontend and combined JAR passed. Existing large-JavaScript-chunk warning remains. |
| Packaged runtime | [13 profile/startup cases passed](Feedback-Page/packaged-runtime.json), now checking **13 known frontend routes** including `/feedback`, health/capabilities, six safe-error routes, profile conflicts, missing configuration and restricted paid admission. **Zero paid provider requests**. |
| Browser | [Actual observations](Feedback-Page/ui-verification.json): responsive layouts, visible first-field error focus, skip-link keyboard navigation, encoded Hindi/ampersand feedback, successful clipboard copy, public privacy disclosure and sign-in → feedback navigation. |
| Hygiene | [Scoped checks](Feedback-Page/hygiene.json) found no recognizable credential patterns in 16 selected implementation/test files or 198 first-party packaged resources, and no packaged private configuration/database files. Actual secrets, full Git history and nested third-party resources were not inspected. |

The final JAR is **46,520,862 bytes**, SHA-256 **`ed7399bb2e62f0a19bb3b7468cbf56043b6640d6854fef118af658f7a8180062`**. Build and preview logs remain in ignored `runtime/feedback-page/`. No new artwork or dependency was added; the JAR is 2,818 bytes larger than the preceding illustrated release.

## Observed and simulated checks

The actual connected browser used `http://127.0.0.1:18830/feedback`, with an isolated loopback mock backend on port 18831 and its own account database. The feedback page did not create a writer account or personal diary. No personal writing was read or edited.

Inspected **320, 390, 430, 768 and 1440 CSS-pixel** viewport overrides. Document widths were respectively **305, 375, 415, 753 and 1425** pixels, with the scrollbar gutter accounting for the difference and no horizontal document overflow. The desktop/tablet layout uses two columns and the phone layout stacks them. The viewport override was reset afterwards. A focused field had a visible **3px outline**; keyboard skip navigation moved focus to `feedback-main`. Clipboard contents matched the deliberately fictional English/Hindi test feedback and fixed contact/subject. The preview console had no observed errors.

Generated captures contain empty forms or fictional feedback only and remain excluded from Git under the existing media policy:

- `docs/progress/Feedback-Page/feedback-desktop.jpg`
- `docs/progress/Feedback-Page/feedback-phone.jpg`

Auth-service failure, clipboard denial and the native email-launch invocation were verified in frontend tests. The actual browser verified clipboard success and the rendered encoded email link; **the native email client was not opened and no email was sent**. Delivery depends on the person's configured email application; the copy/manual-copy paths are the alternative. Actual 200% browser/text zoom, OS forced-colour mode, screen-reader output and physical devices remain unverified. Forced-colour CSS and decorative accessibility were reviewed against the bundled web-design-guidelines; there is no new animation.

## Delivery status

The owner explicitly authorised committing and pushing the feedback changes to `main`, then deployment to the existing public site. Application source commit **`16caf2c10a435b1b244b8abbe1c19666f3ee4449`** was pushed and independently matched against the public remote. The exact JAR above was deployed at **2026-12-30 00:49 UTC** to the existing Oracle host; Vercel continues to proxy the same public origin. No new hosting service or paid processing was introduced.

SSH was initially blocked after the owner's public IP changed. With fresh explicit approval, the existing Oracle TCP/22 ingress rule and the single guest SSH accept rule were updated to only the approved current IPv4 `/32`. All other firewall rules were retained. A temporary serial console and maintenance boot restored access; normal boot, strict known-host SSH, public-key-only authentication, disabled root/password login and both services were then verified. [Recovery checks](Feedback-Page/ssh-recovery.json). The [temporary connection and ephemeral key were removed](Feedback-Page/recovery-cleanup.json) after recovery; the ordinary application SSH key remains in place.

The guarded installer verified both old and new JAR hashes before switching the release symlink. It stopped the application for a consistent private backup of account and spending state, retained the same persistent paths, then restarted and checked readiness. Private configuration file identity, size, modification time, owner and mode remained unchanged; provider credentials were not read by the installer. The transcription grant's exact hash and spending-anchor identity were retained. The operation count stayed **34 → 34**, including the final host check. [Deployment record](Feedback-Page/deployment.json), [final host verification and upload cleanup](Feedback-Page/host-verification.json). The active release, previous release and private state backup remain available for recovery; only the three temporary upload files were removed.

| Public check | Observed result |
| --- | --- |
| HTTPS routes and resources | [14 route checks passed](Feedback-Page/public-release.json): 12 frontend routes including `/feedback`, plus safe JSON for unknown API/authentication routes. Current JavaScript, CSS and all three illustration files matched the packaged bytes. Health was `UP`. |
| Existing accounts | [Real public HTTPS checks](Feedback-Page/public-auth.json) passed for the existing fictional writer's password login/logout, retained identity, incorrect password, CSRF/origin rejection and secure session cookies. Registration remains advertised. The writer has no operator access; the existing transcription-only allowance remains separate. |
| Google entry | The configured public callback, basic `openid/profile` scopes, state, nonce, PKCE and invalid-state rejection passed. The redirect was not followed to Google, and real Google consent was not repeated for this feedback-only release. Earlier genuine Google verification remains recorded in the hosted Google report. |
| Actual browser | [Public signed-out `/feedback` review](Feedback-Page/public-browser.json) observed the page, fixed-recipient link with encoded fictional Hindi/ampersand feedback, and the copy-completion notice. The 1265px document had no horizontal overflow. The connected clipboard readback returned empty, so exact public clipboard contents were not independently verified; prior local observation and frontend tests cover that path. Test inputs were cleared. |
| Publication hygiene | [Scoped publication checks](Feedback-Page/publication-hygiene.json) covered 25 selected source/doc/evidence files and 198 first-party packaged entries, with no recognized credential patterns or private packaged files. This is not a full history/third-party secret audit. |

The first public health request during normal startup returned a temporary `502`; loopback and public health subsequently became ready before deployment, and final public checks passed. The source publication check reran `./gradlew check bootJar`: frontend checks passed again, backend tasks were up to date from the earlier complete passing run, and the JAR hash remained identical. No application source changed after that build.

Verification opened no email client, sent no email, accessed no diary and made no AI processing request. The email draft and copy workflow still depends on the person's own email application; successful message delivery is outside this verification.

Preview command forms:

```sh
# A private copy keeps the running preview independent of later rebuilds:
cp server/build/libs/twisted-diary.jar runtime/feedback-page/preview.jar
java -jar runtime/feedback-page/preview.jar --spring.profiles.active=mock \
  --server.address=127.0.0.1 --server.port=18831 \
  --twisted-diary.accounts.database-base="$PWD/runtime/feedback-page/accounts/accounts"
node web/node_modules/vite/bin/vite.js --config runtime/feedback-page/vite.config.mts
```

Source commit: **`feat: add public feedback page with email draft and copy fallback`** (`16caf2c`).
