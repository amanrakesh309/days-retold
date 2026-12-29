# Days Retold — restricted Vercel demo

Prepared on 28 December 2026 after the owner explicitly requested a Vercel link for other builders to try.

## Scope and artifact

This deployment uses the frozen P8/P9 packaged Spring MVC app, including React. No application source was changed or rebuilt, and no concurrent work was included. The public scope is browser-local writing and saving plus the fictional sample book with saved English/Hindi scenes and local system speech. Fresh AI processing and operator login remain unavailable. This does not lift P9's hold on an unrestricted live release.

Artifact: `runtime/vercel-public-demo/twisted-diary.jar`, 36,322,296 bytes, SHA-256 `1390aaba1abe59e666a698058f5797c010c5058130d227db36077bf9dc0221a7`. This is an exact copy of the P8/P9 candidate; a new public source commit corresponding to that binary was not established in this task.

The isolated upload context contains only the JAR, Dockerfile, `.dockerignore`, `.vercelignore` and `vercel.json`. It excludes keys, operator configuration, local ledgers, recordings, diary files, logs, CLI credentials and the working source tree. Runtime and CLI configuration remain under gitignored `runtime/`.

Vercel's Container Runtime documentation now supports an OCI application on all plans in beta. The image uses pinned `eclipse-temurin:21-jre-jammy` and starts the JAR on port 80. The public profile is keyless `sarvam`, which fails closed to restricted mode. No paid live ledger is configured; an ephemeral container must not be used to enable that ledger. No extra container-image publication is configured.

## Observed local checks

Java: Homebrew OpenJDK 21.0.13.0.3. CLI: Vercel 69.10.0 from the official npm registry, with a separate temporary npm cache and isolated global configuration. Docker is not installed locally; an actual container build has not yet been verified.

The staged JAR started on an unused isolated loopback port, 18431, with a sanitized environment and explicit classpath configuration. Health returned UP. Capabilities reported `serverProfile=sarvam`, `mode=restricted`, no allowed operations, disabled story generation, unavailable paid narration, empty voices and unavailable operator login. Six known frontend routes served the React shell. Unknown API and frontend paths returned safe JSON 404s. A valid-CSRF anonymous processing request returned 401. No ledger database appeared in the staging directory. A forwarded HTTPS simulation produced Secure, HttpOnly, SameSite=Strict session-cookie attributes; this is not a hosted HTTPS check.

In the in-app browser, the welcome page opened the fictional sample; the saved Hindi translation and provenance were visible. A fictional entry was saved locally and remained in the diary after a page reload. Record was disabled with the unavailable-transcription explanation. Playback audibility, real phones and hosted behavior were not verified at this stage. See `vercel-public-demo/local-smoke.json` and `local-browser-checks.json`.

Existing P8/P9 automated validation belongs to the frozen artifact's reports. No source changes were made here, so those suites were not rerun. Initial smoke-script assumptions about capability field names and SameSite=Lax were corrected against the actual response; the final assertions pass with `paidAvailable` and SameSite=Strict.

## Deployment status

Not deployed yet. The isolated Vercel CLI is signed out. The next required step is owner authentication/approval of CLI access, then inspection of the account plan and projects, a new restricted demo deployment and signed-out HTTPS/browser verification. No account upgrade, paid provider request, Git push or source commit is authorised by this deployment work.

Checkpoint 4 remains separate: sharing this app does not substitute for trying another builder's project and posting a genuine tagged cheer. No Checkpoint 4 form or cheer has been submitted.

Sources: [Vercel Container Runtime](https://vercel.com/docs/functions/runtimes/container), [Hobby plan](https://vercel.com/docs/plans/hobby).
