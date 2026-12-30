# Days Retold

**Your days, another way.**

Days Retold is a browser-owned diary that turns a writer-reviewed memory into a continuing fantasy or a voluntary dry comedy. Your original words stay separate from every retelling. A fantasy preview becomes a chapter only when you review and confirm what the book will remember.

Built for the **Sarvam Year-End Hackathon 2026**. **Solo · Open Initiative** was submitted on 29 December 2026, matching the track used for Checkpoints 2–4. The current application source is on [`main`](https://github.com/amanrakesh309/days-retold/tree/main).

[Final demo](#final-demo) · [Quick start](#quick-start) · [Product journey](#the-product-journey) · [Sarvam integrations](#sarvam-integrations-and-evidence) · [Writer accounts](#writer-accounts-and-google-sign-in) · [Privacy](#data-privacy-and-sharing) · [Verification](#verification) · [Submission status](#checkpoint-5-and-final-submission-status)

## Current status

**Writer accounts and public Google sign-in are verified, and the final two-minute demo is published. The final submission was acknowledged as Solo · Open Initiative; any separate Checkpoint 5 acknowledgement remains unconfirmed.** This README describes the current app, rather than the older P8 demonstration snapshot.

- Personal diaries require sign-in. Username/password registration and Google OAuth support use separate writer identities and local workspaces; the fictional sample remains public. The public app and owner’s local installation are configured and tested. Fresh installations need their own privately configured Web application client.
- The implemented journey covers writing, recoverable drafts, explicit saves, reviewed story creation, chapter acceptance, approved continuity, translation controls and matching saved audio.
- Recorded live work used **Sarvam 105B**, **Saaras v4** and **Mayura v1**. Their quality limitations are described below; a successful request is not a blanket quality claim.
- **Bulbul v4 Flash** controls, catalogue checks and audio caching are implemented and verified offline. Live account access and audible voice quality remain unverified. **Bulbul v4 Pro stays disabled.**
- The [final two-minute demo](https://github.com/amanrakesh309/days-retold/releases/tag/demo-2026-12-29) is public, with English AI narration and captions. Its Sarvam story is clearly labelled as a saved replay.
- The official final form displayed **Form submitted** after one submission. The final-day organiser announcement linked that form and listed no separate Checkpoint 5 form. [Submission record](docs/progress/Final-Submission.md).

The writer-account baseline passed **268 backend tests, 426 frontend tests and 150 Chromium cases**, plus the production build, packaged security/profile checks and account persistence across restart. [Current verification and limits](docs/progress/Writer-Accounts.md). Real Google sign-in, sign-out and repeat sign-in have also passed on the owner’s configured local installation. [Google and account-menu follow-up](docs/progress/Google-Sign-In.md).

## Hosted app

[**Open Days Retold**](https://days-retold.vercel.app) · [Public fictional sample](https://days-retold.vercel.app/sample)

The public installation supports username/password accounts and **real Saaras v4 transcription** for signed-in writers under a **shared 10-credit total allowance**. Usage survives restarts; the allowance closes on exhaustion or expiry. This approval covers transcription only. Fresh story generation, translation and narration are not enabled by it; the saved fictional sample remains available. Google sign-in is configured and verified at the same public origin, alongside username/password registration and login.

Speech language, transcript format and the after-stop option are beside **Record**. Settings keeps world, artwork and local-data controls without repeating those recording dropdowns. Review every transcript before inserting it. Public tests used short fictional English/Hindi speech with explicit languages and Original-language format; they do not establish arbitrary recording or physical-microphone accuracy.

If you used the earlier demo, sign in and choose **Move my demo diary here** when offered to keep that same account's writing in the live version. This is a local, guarded move into an empty diary; nothing is sent to Sarvam. Automatic transcription is off until chosen again. [Deployment repair, verification and limits](docs/progress/Hosted-repair.md).

### Registration and public reviewer login

New writers can [create an account](https://days-retold.vercel.app/register) and [sign in with a username and password](https://days-retold.vercel.app/login). Registration remains open alongside Google sign-in support.

For fictional reviewer testing, use this intentionally public account:

- **Username:** `daysretold_demo`
- **Password:** `Paper-Kites-Open-2026!`

Anyone can use these credentials. Keep this account for fictional entries; create your own account for personal writing. Diaries are stored in the browser you use. The public account has ordinary writer access and shares the same capped transcription allowance; it has no operator privileges.

## Final demo

[**Final two-minute demo (MP4)**](https://github.com/amanrakesh309/days-retold/releases/download/demo-2026-12-29/Days-Retold-Final-Demo-Natural-Voice.mp4) · [Public release](https://github.com/amanrakesh309/days-retold/releases/tag/demo-2026-12-29) · [English captions (SRT)](https://github.com/amanrakesh309/days-retold/releases/download/demo-2026-12-29/Days-Retold-Final-Demo-Natural-Voice.srt)

**2:00 · 1080p · English AI narration and captions.** The walkthrough shows username/password login, saving a fictional memory, reviewing the story excerpt, accepting a fantasy chapter and returning to the unchanged original.

The Sarvam 105B scene is a **saved result from an earlier live fictional test**, replayed offline through the fixture contract for this recording. The separate conversational voiceover was created with **Sound**. No new Sarvam request was made for the demo. The video includes burned-in captions; the SRT is available separately.

Filmed application source: [2f6f6bd](https://github.com/amanrakesh309/days-retold/tree/2f6f6bd545c1e3da870c68b12cbd16c4ddb5da52). [Recording and public-access verification](docs/progress/Final-Demo-Publication.md). Video files are hosted as release assets, keeping them outside Git history.

## Quick start

The default `mock` profile needs **no provider key, operator login or paid credits**. Create a local writer account to open personal diaries, or read the public sample. It returns labelled fictional examples. Use it to explore the interface, storage and complete diary-to-book journey.

### Prerequisites

| Component | Requirement / tested version |
| --- | --- |
| Java | JDK **21**; tested with OpenJDK **21.0.13.0.3** |
| Node.js | Package engine: `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0`; tested with **26.12.1** |
| npm | Tested with **11.20.0** |
| Gradle | Use the included wrapper, **9.8.2**; a global Gradle installation is unnecessary |
| Browser | IndexedDB-capable browser; Chromium **161.0.8219.4** was used for automated verification |
| Optional local inference | Ollama on loopback with the exact **`qwen3:8b`** model |

Initial dependency and optional browser/model downloads require internet. Ordinary mock processing needs no Sarvam connection. The commands below use a macOS/Linux shell; Windows has `gradlew.bat`, but Windows and physical-device behaviour were not verified in the recorded checks.

### Build and run one application

```sh
git clone https://github.com/amanrakesh309/days-retold.git
cd days-retold
./gradlew check bootJar
java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=mock --server.port=8087
```

Open [Days Retold locally](http://127.0.0.1:8087). Spring Boot serves the bundled React app and the API from the same origin. After building, **Java 21 alone is sufficient to run the JAR**; Node is a build/development dependency.

Check the running application:

```sh
curl -f http://127.0.0.1:8087/api/v1/health
curl -f http://127.0.0.1:8087/api/v1/capabilities
```

Health returns `{"status":"UP"}`. Capabilities report the actual profile, effective processing mode, permitted operations, languages and available voices. An unconfigured `sarvam` profile is restricted; it does not become live just because it starts successfully.

On Apple Silicon with the tested Homebrew JDK, select Java 21 before building if your default Java differs:

```sh
export JAVA_HOME="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
java -version
```

Use your installed JDK path on another machine. If port 8087 is occupied, choose another port with `--server.port=18257` and open the matching URL. Keep the same scheme, host and port when returning to a diary: a different origin has different browser storage.

### Frontend development

Run the backend in one terminal:

```sh
./gradlew :server:bootRun --args='--spring.profiles.active=mock --server.port=8087'
```

In another terminal, from the repository root:

```sh
cd web
npm ci --no-audit --no-fund
npm run dev
```

Open [the Vite development app](http://127.0.0.1:5177). Vite uses port **5177** and proxies `/api`, `/session`, `/auth`, `/oauth2` and `/login/oauth2` to **8087**. The development origin and packaged-app origin have separate diaries.

## Writer accounts and Google sign-in

Choose **Sign in → Create an account** for a username/password account. Usernames are case-insensitive, 3–32 ASCII characters; passwords require 15–128 Unicode characters and confirmation. Registration signs the writer in automatically. The account menu provides sign-out. Personal routes require a confirmed session; the fictional sample stays public.

Writer accounts keep sign-in metadata in a **separate H2 accounts file**. Originals, drafts, stories, chapters and audio stay in account-scoped IndexedDB on the current browser/origin. Signing into another device does not copy a diary. Signing out preserves saved data; failed draft writes keep the words visible for copying. Sign-in does not encrypt browser storage, provide password recovery or grant operator access to paid processing.

**The public app supports Google sign-in and username/password registration/login.** Fresh installations need their own Google **Web application** OAuth client and private server configuration. The default local callback is `http://127.0.0.1:8087/login/oauth2/code/google`. The public installation uses a separate production project with the exact callback `https://days-retold.vercel.app/login/oauth2/code/google`. Keep the matching client ID/secret and public origin on the server; the secret never belongs in browser code or Git. [Complete setup, HTTPS/Vite callbacks, storage, account limits and troubleshooting](docs/Writer-Accounts.md).

Google accounts use verified issuer/subject IDs. They are separate from password accounts, even when the same person uses both; there is no automatic email linking or account merge. The application requests only `openid` and `profile`, and retains no Google access/refresh token after the callback. Real Google consent/callback, logout and repeat sign-in were verified on the public app, with the same Google writer identity restored. Username/password registration/login and the published reviewer account were retested after the production configuration restart. The existing accounts, separate spending ledger and shared transcription cap were retained. [Hosted Google verification](docs/progress/Hosted-Google.md).

The production Google project currently remains **Testing** with only `openid` / `profile`. Google documents a [basic-sign-in exception](https://support.google.com/cloud/answer/15549945) to its normal test-user restriction and seven-day authorization expiry. The owner’s account was manually tested; other Google accounts and Workspace restrictions were not. Google currently shows the app’s domain in its consent screen; brand verification has not been completed.

Earlier unowned local diaries are preserved. **Home** and **Settings** offer an explicit local transfer into an empty account after the writer confirms ownership. No old diary is silently assigned to the first account. The move rotates the diary ID to reject late writes from old tabs and preserves the other workspaces.

## The product journey

### Explore without sharing anything

Choose **Try a sample** to open two prepared fictional chapters with matching saved local speech. The sample is labelled throughout and has its own workspace. Browsing the sample, changing its saved language or replaying an available clip makes no provider request.

Sample voices **Samantha, Daniel and Lekha** are recorded **macOS system speech**, not Sarvam or Bulbul. Plain and Directed examples are offered only where matching clips exist. Missing audio is unavailable; another passage is never substituted.

### Keep a memory, then choose its retelling

1. Create/sign into your writer account, choose **Start my diary** and write a memory. The direct writing path uses **The City of Doors** as its default world; world settings can be changed later in Settings. The separate setup path also supports a custom world or Skip.
2. Draft autosave preserves recoverable work. **Save entry** explicitly commits the original. Editing a saved original stages a separate draft until another explicit save.
3. Open the saved entry and choose **Twist this** or **Retwist**. Review and edit the outgoing excerpt, select a style/language and inspect any fantasy context before choosing **Create story**.
4. Read the result. **Epic fantasy** can use the selected world and approved book memory. **Dry comedy** is standalone and receives no fantasy setting, identity, facts, recap or thread.
5. For fantasy, choose **Add to my book**, review the proposed memory and **Confirm chapter**. Nothing joins the book merely because it was generated.
6. Reopen Diary or My Book after reload. The original, saved retelling and accepted chapter remain distinct.

For a fictional first check, use: “I had three ideas. I chose one and called it the Blue Door.” In mock mode, results are fixed labelled examples; they do not establish personalised model generation. Use `local` for real Ollama generation or a separately authorised Sarvam session for paid processing.

### Current screens and controls

| Screen | What it provides |
| --- | --- |
| Sign in / Register | Username/password accounts, Google when configured, safe session feedback and a public sample link |
| Home | Calendar and entry points into writing and the saved collection |
| Today | Ruled notebook, recoverable draft, recording, explicit Save, Edit, New entry and existing-page navigation |
| All files | Illustrated Gallery/List views of saved entries, stories and the book; local search, date/style/language filters, sort and quick preview |
| Diary | Monday–Sunday browsing, multiple entries per date, original and saved retellings, Edit, Twist/Retwist and chapter actions |
| My Book | Accepted fantasy chapters, approved memory, chapter navigation and the selected included artwork |
| Settings | World, English/Hindi interface choice, recording/transcription preferences, artwork and separate local-data/reset controls |
| Owner processing controls | Direct `/operator` setup for authorised paid processing. Regular writers see no operator sign-in; **Manage processing access** appears only for an already-authorised operator. |

Previous/Next browse existing pages; **New entry** creates a blank one. Changing a world or artwork does not generate a story or rewrite accepted chapters. A saved retelling can be read without another model call.

## Recording, languages and audio

### Current input limits

| Input | Limit |
| --- | --- |
| World description | **500 Unicode code points** |
| Original entry | **2,000 Unicode code points** |
| Reviewed story excerpt | **2,000 Unicode code points** |
| Recording | **120 seconds** |
| Transcription part | Up to **30 seconds** per application request |

Text counts use Unicode code points rather than UTF-16 code units. Long recordings are prepared as mono 16 kHz PCM16 WAV and split into up to four parts. A two-minute transcription may therefore involve four separately guarded requests.

Recording stays in memory. By default, Stop lets the writer play the clip locally, choose **Transcribe** or discard it, then review and explicitly **Insert transcript**. Settings also offers **Transcribe automatically after stopping**: opting in before a new recording authorises that new clip to be sent on Stop. Enabling the preference never sends an existing clip. Transcript insertion and saving the original remain separate choices.

Mock/local transcription returns a fixed fictional transcript regardless of what was recorded; a long mock recording can repeat that fixture across parts. Real microphone accuracy is not established by those tests. Browser permission and a secure context are required for microphone capture; HTTPS is required for a hosted recording experience, while loopback development has browser-specific secure-context handling.

### Service-specific language coverage

The interface can be switched between **English and Hindi**; untranslated interface strings fall back to English. Story/voice language is a separate setting.

| Service | Implemented live contract |
| --- | --- |
| Stories / Sarvam 105B | English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu — **11** |
| Title/scene translation / Mayura v1 | The same **11** |
| Transcription / Saaras v4 | Those 11 plus Assamese, Bodo, Dogri, Konkani, Kashmiri, Maithili, Manipuri, Nepali, Sanskrit, Santali, Sindhi and Urdu — **23**, plus automatic detection |
| Narration / Bulbul v4 Flash | Catalogue checked for **22 speaker/language pairs**, two for each of the 11 story languages |

These are implemented contract/catalogue sets, not proof of fluent live results in every language. Mock/local capabilities expose the narrower English/Hindi fixture set. A live session can permit only a subset of operations and voices. The current capabilities endpoint determines what the UI may offer; catalogue membership does not establish account access or audible quality. See [language implementation evidence](docs/progress/Journal-Flow.md) and the [reviewed voice identifiers](server/src/main/java/com/twisteddiary/providers/sarvam/VerifiedFlashVoices.java).

Translation operates on the generated **title and scene**, retains the original version and keeps reviewed names exact where required. It does not translate or overwrite the saved diary original. New narration follows the displayed language and exact passage. Voice selection itself costs nothing; Listen requests missing audio only when access permits it. Saved audio is cached by passage/version, language, provider, model, speaker, format and delivery. Matching cached playback remains available after live access closes.

Flash uses plain delivery. Directed sample recordings are prepared local examples and do not establish Pro support.

## Sarvam integrations and evidence

| Product / configured model | Role | Recorded status |
| --- | --- | --- |
| **Sarvam 105B — `sarvam-105b`** | Reviewed third-person fantasy/comedy and proposed book memory | Live fictional stories and a two-chapter continuation were observed. A rejected preview stayed out of later approved context. Recap repetition, invented comedy backstory and sound-cue leakage were also observed; later offline guards do not prove every live issue resolved. |
| **Saaras v4 — `saaras:v4`** | Recording transcription with language/mixed-language controls | Live transcription, review, local correction, save and reload were recorded. Controlled word-for-word accuracy and physical microphone fidelity remain unverified. |
| **Mayura v1 — `mayura:v1`** | Title and scene translation | Live results were saved and reopened locally. The latest paired Hindi test preserved exact names but **failed manual title-meaning and scene-quality review**. |
| **Bulbul v4 Flash — `bulbul:v4-flash`** | Explicit narration with approved catalogue voices and matching cache entries | Adapter, controls, language/voice checks and replay are verified with loopback stubs or labelled simulations. **No live Flash audition or audible quality result is recorded.** |
| **Bulbul v4 Pro** | Earlier planned expressive-voice evaluation | **Disabled.** Beta access, pricing and live evaluation are not established. |

The [live reader/transcription report](docs/progress/UX-C-live-results.md), [Hindi result and stop rule](docs/progress/UX-I-negation-finish.md), [Flash preparation](docs/progress/Live-App.md) and [multilingual follow-up](docs/progress/Journal-Flow.md) separate historical live observations from later offline implementation checks. Older report headings and frozen artifact references describe their own candidate, not a current operational grant.

The Hindi negative-past guard rejects a specific observed proposal-sending regression and preserves the previous successful take on failure. It is a bounded lexical check, not a general semantic or translation-quality verifier. Every generated scene and proposed memory still needs human review. There is no automatic repair request, paid retry, model substitution or provider fallback.

## Processing modes and live access

| Spring profile | Story processing | Transcription / translation / narration | Paid behaviour |
| --- | --- | --- | --- |
| `mock` — default | Fixed labelled fixtures | Fixed speech/translation examples and available matching saved sample audio | No Sarvam client or live ledger |
| `local` | Loopback Ollama, exact `qwen3:8b` | Fixture speech/translation and matching sample audio | No cloud fallback or paid client |
| `sarvam` | Fixed Sarvam adapter after admission | Only explicitly permitted services and voices | Restricted until every live prerequisite passes |

Unknown and conflicting profiles are rejected. An absent local model or failed provider request preserves the original and previous successful take.

### Real local generation with Ollama

Install Ollama from its [official source](https://ollama.com/), keep its service on loopback, then run:

```sh
ollama pull qwen3:8b
java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=local --server.port=8087
```

The configured endpoint is `http://127.0.0.1:11434`. External Ollama URLs and silent model substitutions are rejected. The model download can be substantial. Real local-model observations are historical; the latest automated checks use an absent or stubbed loopback service and do not establish current model quality or installation.

### Live setup is deliberately separate

A provider key or environment flag alone cannot enable paid traffic. A live run additionally needs:

1. The explicit `sarvam` profile and an operator configuration.
2. A new private, approved, expiring session supplied explicitly as `--live-session=/absolute/private/session.json`.
3. Confirmed rates, a bounded service/operation allowance and the intact existing H2 spending ledger plus independent anchor.
4. An authenticated operator, current CSRF token, same-origin request and matching expected processing mode.
5. An explicitly allowed service and, for Flash, a schema-2 session with approved model, format, rate and speaker/language pairs.

[The public session example](config/live-session.example.json) is **unapproved documentation**, not an operational grant. Its schema-1 example does not enable narration. Existing owner launchers are tied to private pinned artifacts and retained state; a clean checkout does not include that private setup and an old scope cannot be restarted as fresh permission.

No `.env` file is automatically loaded. Keep provider credentials out of source, browser code, URLs, command arguments, screenshots and logs. Enter real credentials privately only through a separately authorised operational procedure. Session expiry/revocation, missing configuration, budget exhaustion or storage failure stops new paid work while local writing and available saved reading remain usable.

Reservations are committed before dispatch. Duplicate actions are deduplicated, uncertain charges remain reserved and a restart does not reset spending. Application reservations are conservative bounds, not independently verified provider invoices. See [spending design](docs/progress/P4/budget-design.md) and [usage/budget notes](docs/progress/P7/usage-and-budget.md). This README update and the automated verification use **zero Sarvam credits**.

## Data, privacy and sharing

**Feedback:** use **Share feedback** in Settings, the account menu, the landing page or sign-in/registration. The public [feedback page](https://days-retold.vercel.app/feedback) asks what you liked, what did not work and what to improve, then opens an email draft to `amanrakesh309@gmail.com`. Only your typed feedback is included. Review and send it in your email app, or use **Copy feedback**; a selectable message is available if clipboard access fails. The app does not save a server feedback submission or automatically attach your diary/account data.

The [public privacy page](https://days-retold.vercel.app/privacy) explains account metadata, browser-owned writing, chosen provider requests, retained backups and the account-removal contact. It is readable without signing in.

**The browser owns the diary and book. Spring Boot handles account identity, transient processing and separate spending metadata.**

| Action | What can leave the browser |
| --- | --- |
| Register or sign in | Native credentials sent to this server over its origin; configured Google sign-in sends identity requests to Google, never diary content |
| Type, autosave a draft, save, choose artwork/world, accept a chapter or browse saved files | No diary-processing request |
| Record/play/discard locally | Nothing until Transcribe, or Stop after explicit prior opt-in to automatic transcription |
| Transcribe | The consented recording parts, transcription mode and selected language hint |
| Create a story | The reviewed excerpt, style/language and selected fantasy context; comedy omits that context |
| Translate | The generated title/scene, language pair and reviewed exact names |
| Request missing narration | The current passage parts and approved voice/language/delivery settings |
| Replay exact cached audio | No new provider request |

A complete original can leave the browser if the writer leaves all of it in the reviewed excerpt. Provider-side retention or deletion is not controlled by deleting local data.

- **Storage:** Dexie/IndexedDB stores drafts, committed originals, retellings, translations, chapter snapshots, preferences and permitted replay audio. There are no server diary CRUD endpoints or server-side diary backups.
- **Accounts:** a separate server H2 file stores stable account IDs, safe display names, salted password hashes or Google issuer/subject IDs. It contains no diary text or recordings. The accounts volume must persist across app releases.
- **Isolation:** each writer/server-profile/purpose workspace has its own ID. Sample reset preserves personal data; personal clear preserves the sample. Reset rotates the selected workspace ID so late responses cannot recreate removed content.
- **Conflicts:** writes check both original and draft revisions. Stale responses and superseded audio cannot replace newer material. Failed writes keep the on-screen words and do not claim a successful save.
- **Book control:** acceptance is transactional and deduplicated. Editing/deleting an accepted source shows the affected chapter suffix before confirmation, rolls back its dependent fantasy memory and preserves unrelated originals.
- **Recording:** raw microphone buffers are transient and are not stored in IndexedDB or H2.
- **Local privacy limits:** there is no encrypted vault, cross-device diary sync, diary backup or password recovery service. Anyone sharing the browser profile may see its saved diary; clearing site data or eviction may remove it. Personal pages require a confirmed server session; losing or expiring that session locks the pages. Unsaved buffers remain in memory for that writer until the page closes. Cold-start offline loading is outside this release.
- **Logs/errors:** request-detail, wire/header and access logging are disabled in the application configuration. Safe errors avoid diary text, raw provider bodies and credentials. Hosting/proxy logging must follow the same boundary.

Writer sign-in controls personal pages; the separate operator account gates authorised paid processing. Regular writer menus/guides do not ask for a second operator sign-in. The owner can open `/operator` directly; only an authenticated operator sees **Manage processing access**. Operator sign-out preserves the writer session; writer sign-out closes both. Neither changes ownership of a saved original or authorises an automatic processing request.

## Architecture and API

One repository builds **one Spring MVC JAR containing React**, rather than a separately deployed frontend and diary backend.

```mermaid
flowchart LR
    Writer[Writer] --> UI[React interface]
    UI --> Browser[(Dexie / IndexedDB)]
    UI -->|Sign-in metadata| Identity[Writer authentication]
    Identity --> Accounts[(Separate H2 accounts)]
    Identity --> Google[Configured Google OIDC]
    UI -->|Reviewed processing only| Server[Spring Boot API]
    Server --> Fixtures[Labelled fixtures]
    Server --> Ollama[Loopback Ollama]
    Server --> Gate[Operator / session / spending checks]
    Gate --> Ledger[(H2 spending metadata)]
    Gate --> Sarvam[Sarvam APIs]
```

| Area | Responsibility |
| --- | --- |
| `web/src/diary`, `book`, `files`, `home`, `app` | Writing, book flow, collection, navigation and preferences |
| `web/src/domain`, `storage`, `api`, `player` | Pure rules, transactional persistence, typed requests, recording/playback |
| `server/src/main/java/com/twisteddiary` | API, access, budget, validation and provider adapters |
| `contracts/`, `fixtures/` | Shared types/schemas and fictional golden cases |
| `tools/`, `web/e2e/` | Verification, loopback stubs and browser journeys |
| `docs/` | Approved source documents, decisions and compact evidence |

The four server interfaces are `StoryGenerator`, `Transcriber`, `Translator` and `Narrator`. Provider choice stays on the server. The client cannot choose arbitrary upstream URLs, billing rates or models.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/v1/health` | Minimal health state |
| `GET /api/v1/capabilities` | Effective mode, operations, language/voice availability and CSRF token |
| `POST /api/v1/stories` | Reviewed story request |
| `POST /api/v1/transcriptions` | Bounded `audio/wav`, mode/language query controls |
| `POST /api/v1/translations` | Generated title/scene or supported text translation contract |
| `POST /api/v1/narrations` | One validated narration part per request |
| `GET /auth/session` | Writer identity/availability and CSRF token |
| `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` | Writer registration and session actions; form-encoded mutations require CSRF |
| `GET /oauth2/authorization/google`, `GET /login/oauth2/code/google` | Configured Google OAuth entry and standard Spring callback |
| `POST /session/login`, `POST /session/logout` | Operator session actions |

Processing POSTs require the current `X-CSRF-TOKEN`, `X-Expected-Mode` and `Idempotency-Key`, plus live authorisation when applicable. The typed clients manage these headers and refreshed capabilities. Provider/model/operation metadata is supplied by the server. Unknown API paths and authentication failures return safe JSON, not the app shell.

The packaged app serves deep links for `/`, `/home`, `/today`, `/files`, `/diary`, `/book`, `/sample`, `/settings`, `/operator`, `/login`, `/register`, `/privacy` and `/feedback`.

Pinned versions include Spring Boot **4.2.1**, React **19.3.1**, React Router **7.18.8**, TypeScript **7.1.2**, Vite **8.4.6**, Dexie **4.4.7**, Vitest **5.1.2** and Playwright **1.66.1**. Gradle/npm lockfiles are committed. See the [dependency compatibility record](docs/progress/P0-dependency-compatibility.md) and current verification reports rather than assuming every future dependency release is compatible.

## Verification

**Feedback page, 30 December 2026:** [Share feedback](https://days-retold.vercel.app/feedback) is live with an email draft and copy option. The matching release passed 441 frontend tests, 276 backend tests, packaged checks, public route/asset verification and password sign-in checks. Google sign-in configuration and entry checks remain valid; real Google consent was not repeated for this feedback release. [Release notes and public verification](docs/progress/Feedback-Page.md).

**Illustrated interface, 30 December 2026:** the [live app](https://days-retold.vercel.app/login) now includes the supplied faded artwork and refreshed sign-in/registration pages. The matching release passed **433 frontend tests**, **276 backend tests**, packaged checks and public asset/password-login verification. [Release notes and deployment evidence](docs/progress/Illustration-Polish.md).

Run the application checks from the repository root:

```sh
./gradlew check bootJar
python3 tools/package-p8.test.py
```

The Gradle check includes JUnit/MockMvc, TypeScript, Vitest and a loopback provider-stub test. `bootJar` builds the production frontend and bundles it into `server/build/libs/twisted-diary.jar`.

With the mock JAR running, browser checks use the URL you actually started:

```sh
cd web
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://127.0.0.1:8087 npm run test:e2e
```

Separate packaged checks start and stop their own loopback JAR processes. Use Java 21 on PATH and free test ports:

```sh
python3 tools/verify-packaged.py --java java --port 18087 --report /tmp/days-retold-packaged-verification.json
python3 tools/verify-p7-admission.py --java java --port 18090 --report /tmp/days-retold-admission-verification.json
```

These checks cover health/capabilities, deep links, safe unknown routes, profile conflicts, missing live prerequisites, CSRF, mode/origin controls and zero paid-client/request creation. Browser recording, quota failures, multilingual replies and Flash audio tests use synthetic input or labelled interceptions; silent decoder fixtures are not speech-quality evidence.

**Public Google/privacy follow-up, 30 December 2026:** the deployed candidate passed **276 JUnit/MockMvc tests**, **433 Vitest tests in 58 files**, TypeScript and production frontend/combined JAR builds. Thirteen packaged profile/security cases and two packaged account cases passed. Real public Google login/logout/repeat login, password login and registration were checked separately; authentication testing made **zero AI requests**. [Build, public browser and deployment evidence](docs/progress/Hosted-Google.md).

Writer-account baseline verification, **29 December 2026**:

| Check | Result |
| --- | --- |
| JUnit / MockMvc | **268 passed** |
| Vitest / TypeScript | **426 passed in 57 files**; type check passed |
| Chromium | **150 passed**, zero unexpected, skipped or flaky cases |
| Packaged profile/security / paid-admission negatives | **13 / 6 passed**; zero paid requests |
| Packaged account checks | **2 passed**; identity persisted across restart, cookie configuration observed |
| Production frontend and combined JAR | Passed; **43.01 MiB** |

[The account implementation evidence](docs/progress/Writer-Accounts.md) records its initial native/loopback tests. [Local Google verification](docs/progress/Google-Sign-In.md) adds the original local sign-in/logout/repeat observations and owner-only menu cleanup. [Public Google verification](docs/progress/Hosted-Google.md) records the later production callback, password registration/login, persistent account identities and private configuration checks. Older published verification, before writer accounts:

| Check | Result |
| --- | --- |
| JUnit / MockMvc | **247 passed** |
| Vitest | **412 passed in 55 files** |
| Chromium | **142 passed**, no skipped, unexpected or flaky cases |
| Packaged profile/route/security scenarios | **13 passed** |
| Paid-admission negative scenarios | **6 passed** |
| Packaging fixture tests | **10 passed** |
| TypeScript, production frontend and combined JAR | Passed |
| Sarvam requests / credits in that verification | **0 / 0** |

[The scoped verification report](docs/progress/Repository-size-cleanup.md) and [aggregate](docs/progress/Repository-size-cleanup/verification.json) record commands, artifact hash, versions and limits. The verified JAR was **42,213,021 bytes / 40.26 MiB**, SHA-256 `7c2081ab1de1a62c40fa2da7e7199d2c421fed4c59cf60ad65acb5e812b4fec1`.

The writer-account baseline is recorded in [Writer Accounts](docs/progress/Writer-Accounts.md), including native registration/login, account isolation, loopback OAuth callbacks and responsive sign-in pages. Its artifact differs from the earlier JAR above.

Physical-phone behaviour, microphone fidelity, live Sarvam voice quality and current model fluency remain unverified. Public HTTPS landing/sample access was observed during submission; hosted account/provider paths were not verified in that review. Hosted authentication was verified later in the [public Google follow-up](docs/progress/Hosted-Google.md). [Public demo availability](docs/progress/Final-Demo-Publication.md) was checked separately using signed-out access and anonymous asset downloads. Legacy P8 ZIP/rehearsal tooling is tied to its frozen manifest and private/local release inputs; it must not be presented as a newly verified package of current main.

## Checkpoint 5 and final submission status

**Submitted on 29 December 2026 as Solo · Open Initiative.** The [official final form](https://tally.so/r/GeLR4p) displayed **Form submitted** and **Your project is in.** The acknowledgement was observed by **23:59:10 IST**, before its displayed midnight cutoff. This is an observation bound, not an exact server timestamp. [Submission record](docs/progress/Final-Submission.md).

| Item | Current state |
| --- | --- |
| Product and repository | Submitted [public main](https://github.com/amanrakesh309/days-retold/tree/main), with documentation commit `129ffd2` identified in the form. Filmed application source is `2f6f6bd`. |
| Team / track | **Solo · Open Initiative**, explicitly confirmed by the owner. Contact details were entered privately into the form. |
| Sarvam evidence | Recorded live 105B, Saaras and Mayura use; known Hindi and narration limitations were disclosed. |
| Final demo | [Two-minute MP4](https://github.com/amanrakesh309/days-retold/releases/download/demo-2026-12-29/Days-Retold-Final-Demo-Natural-Voice.mp4) and [English captions](https://github.com/amanrakesh309/days-retold/releases/download/demo-2026-12-29/Days-Retold-Final-Demo-Natural-Voice.srt). Saved Sarvam replay with separate Sound AI narration. |
| Hosted app | [Days Retold](https://days-retold.vercel.app). Landing/sample access was observed during submission. A later [hosted follow-up](docs/progress/Hosted-Google.md) verified Google sign-in/logout/repeat sign-in and username/password registration/login. The original submission’s review scope and instructions remain historical. |
| Checkpoint 5 | The organiser's December 29 announcement directs builders to the final form above; no separate checkpoint form was listed in the inspected announcements. No separate Checkpoint 5 receipt or bonus is claimed. |
| TTS feedback | **Not submitted.** The final form accepted No. The separate feedback draft still needs genuine voice/audio evidence and complete explanatory answers. |
| Organiser review | Final submission acknowledged; judging, leaderboard and checkpoint awards remain unconfirmed. |

The event's Checkpoint 5 is distinct from development phase **P5**, whose book-memory and chapter-acceptance work is documented in the [P5 report](docs/progress/P5-report.md). The [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) distinguishes leaderboard updates from the final submission; the [final-day announcement](https://discord.com/channels/1273898584864985098/1273898584864985101) linked the form used here. No duplicate submission is needed.

### Earlier checkpoint evidence

| Checkpoint | Recorded outcome | Scope |
| --- | --- | --- |
| 1 — initial concept | Submission acknowledgement recorded; submitted late | Early wireframe and original Beta Testers intention; not evidence of current Pro access |
| 2 — It's Alive! | Submission acknowledgement recorded; Open Initiative | [15-second published clip](https://github.com/user-attachments/assets/66da8fd2-c538-472b-b657-b9c3be53dedc): an older fictional entry and genuine **saved** Sarvam output reopening, not a fresh generation transition |
| 3 — The Stranger Test | Submission acknowledgement recorded; Open Initiative | [2:16 published tester clip](https://github.com/user-attachments/assets/b60e1a3b-f8b6-4f4c-be9a-ef667bbbb618): consented silent **mock-mode**, older UI; later saved-entry and navigation improvements followed |
| 4 — Swap and Cheer | Checkpoint and wall acknowledgements recorded; Open Initiative | Builder review/cheer; not a project release or final submission |
| 5 | **No separate receipt confirmed** | Inspected final-day announcements link the acknowledged final form; no separate checkpoint form was listed |

These are historical acknowledgement records, not claims of organiser scoring, bonus acceptance or fresh playback verification in this documentation pass. The older clips do not replace a final video of the submitted candidate.

### Submission follow-up

The public source, demo and final entry are complete. Preserve the submitted/filmed version identifiers and the saved acknowledgement. Retain the saved-result and separate AI-voiceover disclosures when sharing the demo. Organiser review, any separate Checkpoint 5 bonus and latest-TTS feedback completion remain unconfirmed. Full audible playback review is separate from the technical media/access checks.

See [the updated readiness checklist](docs/progress/Final-Submission-Readiness.md) and [submission report](docs/progress/Final-Submission.md) for the evidence and remaining limits.

## Repository size and included assets

The tracked source is about **17.6 MiB**, reduced from **310.36 MiB** by excluding generated screenshots/video, design galleries, raw browser output, event drafts and unused illustrations. Required runtime artwork, fonts/licences, matching sample speech and fictional test fixtures remain versioned. The packaged app never included the documentation galleries.

Excluded copies remain local and ignored; they are not required to build or run a clean checkout. Published Git history can still contain older artifacts. See [the cleanup report](docs/progress/Repository-size-cleanup.md) and [evidence policy](docs/progress/README.md). This README and compact reports add only text, not another media bundle.

Third-party notices are retained in [public font licences](web/public/licenses), [source font licences](web/src/assets/fonts) and [audio-decoder notices](server/src/main/resources/licenses/audio/NOTICE.md). A repository-wide project licence has not yet been specified.

## Troubleshooting and contributing

| Symptom | What to check |
| --- | --- |
| Gradle cannot find Java 21 | Check `java -version` and select the correct `JAVA_HOME`; use the wrapper. |
| Address already in use | Keep the existing process intact; choose another port and open that exact origin. |
| Writing appears missing | Confirm the same browser profile, server profile, sample/personal workspace, scheme, host and port. Storage is local to that combination. |
| Google button disabled | Follow the [Google setup](docs/Writer-Accounts.md). An enabled flag alone or a partial client configuration does not enable sign-in. |
| Personal pages show sign-in | Register or sign in. There is no guest personal diary; the sample stays public. Accounts do not sync diaries across origins/devices. |
| Storage warning or unsaved text | Keep the page open and preserve the visible words; retry storage. Autosave or an error message is not a committed original. |
| Transcription repeats unrelated Sthira text | The app is probably in `mock`/`local`, returning a labelled fixed fixture per part. Check capabilities; this does not measure real speech recognition. |
| No live operations or voice list | Check profile, operator session, explicit grant, retained ledger and service/voice allowlist. A key or sign-in alone is insufficient. |
| Ollama unavailable | Confirm loopback service and the exact `qwen3:8b` installation; there is no cloud fallback. |
| A replacement story is rejected | Review the safe error and excerpt. The previous take/original remains; no automatic paid retry is made. |
| Audio unavailable | Check that the displayed passage/language/voice has matching saved audio or explicitly authorised missing-part generation. |

Before changing behaviour, read [AGENTS.md](AGENTS.md), the [product plan](docs/Twisted-Diary-Plan.md), [architecture](docs/Twisted-Diary-Architecture.md), [UI brief](docs/Twisted-Diary-UI.md) and [phase prompts](docs/Twisted-Diary-Codex-Prompts.md). Preserve browser-owned originals, workspace boundaries and zero-credit test defaults. Document observed, simulated and untested results separately. Public deployment, real paid processing and form/message submission each need their own authorisation.

**Twisted Diary** remains the internal codename in Java packages, `twisted-diary.jar`, the local directory and approved document filenames. The public product is **Days Retold**.
