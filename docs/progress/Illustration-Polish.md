# Days Retold · supplied illustrations and account-page polish

Local implementation and verification completed on 30 December 2026 (IST). This follow-up implements the owner's supplied artwork and sign-in references. It does not change the authorised product phases or processing contracts.

## Result

Home, Diary and My Book use the misty lake; Today and Settings use botanical vases; All files uses the lakeside tree. CSS washes and an edge fade keep these backgrounds quiet. They do not add interactive layers or change local storage. Sample and fantasy/chapter reading routes retain their existing artwork.

Sign-in and registration now use a centred warm-paper card, a Google action with its provider mark, labelled username/password fields, visible error/status messages, and a concise browser-storage notice with the public privacy link. The supplied tree and plants frame the card on larger screens and recede on phones. Existing field names, autocomplete, validation, endpoints, return routes, CSRF and account behaviour are preserved. No provider, dependency or permission was added.

Only three supplied image files are bundled: **1,426,555 bytes**, about **1.36 MiB**. Their bytes are unchanged; fading and placement use CSS. The reference login screenshots and other supplied images are not packaged. See [asset provenance](../../web/src/assets/ambient/README.md).

## Verification

Environment: Java **21.0.13.0.3**, Gradle wrapper **9.8.2**, Node **26.12.1**, React **19.3.1**, TypeScript **7.1.2**, Vite **8.4.6**, Vitest **5.1.2**. Dependency versions were inspected locally; none was changed.

Commands were run from the repository root unless noted:

```sh
# From web/:
npm run typecheck
npm test -- --run src/accounts/AuthFlow.test.tsx

# From the repository root:
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
./gradlew check bootJar --console=plain --no-daemon

# Rebuild after the final CSS edge-fade adjustment:
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
./gradlew webBuild bootJar --console=plain --no-daemon

python3 tools/verify-packaged.py \
  --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java \
  --port 18823 --report docs/progress/Illustration-Polish/packaged-runtime.json
python3 tools/verify-writer-accounts.py \
  --java /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java \
  --port 18824 --report docs/progress/Illustration-Polish/packaged-accounts.json
git diff --check
```

- Type checking passed; the focused account run passed **9 tests**. The complete successful check passed **433 frontend tests** and **276 backend tests** with no skips or failures. Production frontend and combined JAR builds passed.
- The first full run hit the existing `LoginRateLimitHttpTest` at a UTC minute boundary (started at 22:17:59.822 UTC). Its sixth request entered the next fixed-minute bucket. The complete rerun passed; the rate policy and test were not changed for this presentation task.
- [Packaged runtime checks](Illustration-Polish/packaged-runtime.json) passed **13 profile/startup scenarios**, health/capabilities, all known deep links, safe JSON errors, profile conflict rejection, missing live configuration and synthetic admission/CSRF checks. **Zero paid provider requests**.
- [Packaged account checks](Illustration-Polish/packaged-accounts.json) passed fictional registration, case-insensitive login after restart, logout, CSRF rotation, cookie configuration and writer/operator separation, with Google configuration both absent and fictional.
- [Packaged artwork checks](Illustration-Polish/packaged-artwork.json) fetched all three fingerprinted PNGs from the final loopback JAR, verified HTTP 200/image MIME types, and compared their SHA-256 hashes with the supplied assets.

Final artifact: `server/build/libs/twisted-diary.jar`, **46,518,044 bytes**; SHA-256 **`1ded518f6380f7379db8aa6b41d7afd3c2b009108780651a2728a104bbc34201`**. Detailed build logs remain in ignored `runtime/illustration-polish/`.

## Observed browser checks

The connected in-app browser used the isolated loopback origin `http://127.0.0.1:18820`, a mock backend on port 18821 and a dedicated fictional account database. The owner's existing server and browser diaries were not used.

- Inspected sign-in and registration with viewport overrides at **320, 390, 430, 768 and 1440 CSS pixels**, including long registration help and the Google-failure alert. Point checks at the narrow widths showed no horizontal document overflow. Full-page screenshot dimensions can include extra canvas from the browser's screenshot adapter; they are evidence of the rendered layout, not physical-device testing.
- Inspected Home, Today, Diary, All files, My Book and Settings across desktop, tablet and phone layouts. Refreshed the preview after the final edge fade and confirmed the computed stylesheet contained it.
- Observed a visible **3px keyboard focus outline**, successful native sign-in by button and by Enter, navigation and sign-out. Saved one explicitly fictional paper-kite memory and reloaded Diary to confirm its original words remained available and readable.
- Reviewed decorative accessibility, input labels/autocomplete, focus, touch sizing, forced-colour rules and reduced-motion rules against the bundled web-design-guidelines. Artwork is decorative, static, locally bundled and non-interactive.

Screenshots contain only empty forms or fictional material. They remain local under `docs/progress/Illustration-Polish/`, following the repository's generated-media exclusion policy:

- `sign-in-desktop.jpg`
- `sign-in-phone.jpg`
- `registration-phone.jpg`
- `diary-desktop.jpg` (fictional original)
- `settings-desktop.jpg`

The initial preview read an obsolete Vite stylesheet until its process was refreshed. Rebuilding the original running preview JAR also invalidated its lazy ZIP reads; that isolated preview was restarted using a separate copy of the final artifact, then native sign-in and saving were verified again. These were local preview process issues; no authentication or storage code was altered.

## Limits and delivery status

The initial review was local. The owner subsequently explicitly authorised committing, pushing to `main` and updating the existing live site; that publication is recorded below. Existing unrelated README and deployment work was preserved.

The Google button was rendered with fictional local configuration; no real OAuth flow or provider request was opened in this visual follow-up. Native registration was exercised by the packaged checks; no real user account was created. Physical devices, assistive-technology output and OS forced-colour mode were not tested. Browser zoom shortcuts did not change the connected viewport, so **actual 200% text/browser zoom remains unverified**; responsive checks are not presented as a substitute.

The existing Vite large-JavaScript-chunk warning remains. This task adds image assets but no JavaScript dependency.

## Published release · 30 December 2026 IST

The illustration/account-page source was committed and pushed to `main` as [51b8f4c](https://github.com/amanrakesh309/days-retold/commit/51b8f4c6bda3018e5e5850b08269e8fc03e87787). A fresh `check bootJar` before publication again passed **433 frontend tests**, **276 backend tests**, type checking and the provider-stub check. The JAR checksum remained exactly the final artifact recorded above. A subsequent documentation commit records the deployment; it does not change application code or the deployed artifact.

The matching JAR was uploaded to the existing Oracle host and installed as `/opt/days-retold/releases/illustrations-1ded518f6380`. A consistent, private server-side backup of account/ledger/anchor state was taken while the app was stopped. The release symlink was switched and the app restarted, with the earlier release retained for rollback. Vercel continues routing the same public origin to this host; no separate frontend release or routing change was needed.

- [Deployment result](Illustration-Polish/deployment.json): application and proxy active; exact Google/private service configuration, permissions and transcription grant retained; the same account database and budget anchor retained. The ledger operation count was **34 before and 34 after** installation. No firewall, Google-client, paid allowance or hosting-plan change was made.
- [Public HTTPS checks](Illustration-Polish/public-release.json): **13 frontend/error routes**, health, registration/Google availability and **five exact matching static assets** (JS, CSS and all three illustrations). Certificate verification remained enabled.
- [Public authentication checks](Illustration-Polish/public-auth.json): the existing fictional native identity survived the restart; password login/logout, wrong-password rejection, CSRF/Origin protections and Secure/HttpOnly/Lax cookies passed. The writer retained only its existing transcription allowance and no operator role. Google entry redirected to the exact approved callback with basic scopes and state/nonce/PKCE; its redirect was not followed, and an invalid state was rejected.
- [Actual public browser observations](Illustration-Polish/public-browser.json): the redesigned sign-in page, enabled registration form and Google action were visible. The public fictional reviewer signed in to Home, reached Settings with the new botanical background, and signed out to the illustrated login page. The capture `live-sign-in.jpg` remains local under the generated-media exclusion policy. No personal diary was read or edited. Real Google consent was not repeated in this presentation-only deployment.
- [Final host state](Illustration-Polish/final-host.json): matching JAR, both services active, operation count **34**, and no automatic application restart. [Scoped publication hygiene](Illustration-Polish/publication-hygiene.json) found no recognizable credential patterns or packaged private configuration/database files in the selected source and first-party resources; its stated scope is not an exhaustive secret audit.

The existing live Google setup was preserved and its entry/configuration checked. All publication verification made **zero AI processing requests**. No public submission or message was sent, and no additional demo account was created.
