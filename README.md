# Days Retold

**Your days, another way.**

An ordinary memory, another way of telling it. A personal paper diary will become a continuing fantasy or a voluntary dry comedy, with the writer's original words kept intact.

Choose an optional story world, recover unfinished drafts, explicitly save originals, browse dated entries, and edit or delete entries that have no accepted chapters. Multiple entries can share a date. Personal and fictional sample workspaces stay separate, including when either is cleared or reset.

Review an editable excerpt, choose fantasy or dry comedy in English or Hindi, and keep each retelling beside the original. The default mock profile returns labelled fictional fixtures. The local profile calls only loopback Ollama with `qwen3:8b`. A replacement must pass validation and revision checks before it replaces a saved take.

P3 adds recording up to 30 seconds, explicit transcription consent, editable transcript insertion and paired example translations. These services return labelled fictional fixtures in mock/local mode; the transcript is independent of what was recorded. The reader includes ordered playback and exact local replay caching. P6 adds owner-approved local system speech for the exact fictional sample passages; arbitrary stories still report unavailable when no matching recording exists. P4 adds loopback-tested REST adapters, operator sessions, CSRF and durable spending controls. P5 adds local chapter acceptance, approved memory and correction rollback; paid traffic stays disabled.

My Book contains only fantasy chapters you explicitly confirm. Review the first book title and alias, up to three recurring details, a recap and an optional thread before acceptance. A repeated confirmation returns the existing chapter. New fantasy review uses accepted memory only; leaving a detail out clears the outgoing recap/thread and blocks sending while its name still appears in the visible material. Name corrections require an explicit regenerated preview.

Editing or deleting an accepted source shows its dependent chapter range first. Confirmation removes that suffix and its derived fantasy/audio, restores the previous memory and preserves the world, later originals and unrelated comedy. A failed transaction preserves the prior book and the edited words. Acceptance and correction send no provider request. The prepared Blue Door sequence uses exact labelled fictional inputs from [book-sequence.json](fixtures/book-sequence.json); arbitrary entries keep the generic mock response.

Twisted Diary is the internal codename. The Java packages, JAR name and original design-document filenames retain it; the public product is Days Retold.

## Run locally

Requires Java 21, Node 26 and npm 11. Dependencies are pinned; the Gradle wrapper downloads its verified distribution. The example uses Homebrew's Java 21 path on Apple Silicon; adjust `JAVA_HOME` if your JDK is installed elsewhere. For an existing checkout, start at its repository root and omit the clone commands.

```sh
git clone https://github.com/amanrakesh309/days-retold.git
cd days-retold
export JAVA_HOME="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
export GRADLE_USER_HOME="$PWD/.gradle-user-home"
export NPM_CONFIG_CACHE="$PWD/.npm-cache"
./gradlew clean check bootJar
java -jar server/build/libs/twisted-diary.jar
```

Open [Days Retold](http://127.0.0.1:8087). The default profile is `mock`. The stable ports are **8087** for Spring Boot and **5177** for Vite. Stop the app with Ctrl+C before rebuilding its JAR. The server binds to loopback by default.

For development, use the same exports above, then run the server:

```sh
./gradlew :server:bootRun
```

Open another terminal at the repository root, then:

```sh
cd web
npm ci --no-audit --no-fund
npm run dev
```

Open [the Vite app](http://127.0.0.1:5177). Its API and session proxy targets `127.0.0.1:8087`. Both ports fail rather than silently move to a new origin. A stable origin matters for the future browser-owned diary.

## Verify

```sh
./gradlew check bootJar
curl -i http://127.0.0.1:8087/api/v1/health
curl -i http://127.0.0.1:8087/api/v1/capabilities
curl -i -H 'Accept: text/html' http://127.0.0.1:8087/api/v1/not-a-route
```

The root check includes backend JUnit/MockMvc, frontend type checking, storage/UI Vitest tests, and the standalone HTTP fixture test. The production JAR includes the React build. Known UI routes `/`, `/today`, `/diary`, `/book`, `/sample` and `/operator` support direct navigation. Unknown APIs and unknown frontend routes return a safe JSON error rather than the HTML shell.

With the packaged app running, verify the browser journey and capture the phase viewports:

```sh
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
npx playwright install chromium
npm run test:e2e
cd ..
node tools/capture-p6.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P6/runtime-verification.json
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME" --report docs/progress/P6/clean-source-build.json
```

The last two scripts also require Python 3. Packaged verification uses a separate loopback port 18087 and synthetic values only; its unavailable-local-service checks never invoke an installed model. The clean-source check builds a temporary copy without prior outputs or node modules, reusing download caches. Browser tooling uses full Chromium with `--disable-gpu` to avoid the observed Mac headless-shell compositor hang. P3 recording checks use Chromium’s virtual device, never a physical microphone. P6 capture uses isolated fictional sample copies, saved system speech and real 200% Chromium page zoom in a disposable profile. Phase evidence is in the [P0](docs/progress/P0-report.md), [P1](docs/progress/P1-report.md), [P2](docs/progress/P2-report.md) and [P3](docs/progress/P3-report.md) reports.

## Provider modes and zero spend

Exactly one profile may be selected: `mock`, `local` or `sarvam`. Other or conflicting profiles stop startup.

| Profile | P4 provider behaviour |
| --- | --- |
| `mock` (default) | Deterministic story/transcript examples and exact paired translations; no network clients. |
| `local` | Stories through loopback Ollama (`qwen3:8b`); transcription and translation use the same labelled fixtures. No cloud fallback. |
| `sarvam` | Restricted mode. Every new processing operation stays disabled; the bundled sample remains available. |

To use local generation, install Ollama from its official source, turn off **Expose Ollama to the network**, and verify it listens on `127.0.0.1:11434`. Download the exact model with `ollama pull qwen3:8b`, then launch `java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=local`. Generation happens only after an explicit reviewed action. Stopped or missing models return a safe error and keep the original and last good take. Another model is never substituted.

With that exact model installed, `python3 tools/verify-local-story.py --java "$JAVA_HOME/bin/java"` starts a temporary local-profile application and makes two explicit fictional text requests, with no retry. It records the observed responses and latency separately from mock evidence. JSON validation does not establish literary quality; inspect each preview before using it.

P4 includes REST adapters for Sarvam 105B, Saaras v4, Mayura v1, Bulbul v4 Pro and a separately selected plain Flash path. Their P4 rehearsal path accepts a literal loopback endpoint and an explicitly fictional credential. P7 adds a separate fixed-HTTPS construction path for story, transcription and translation only, behind an explicit private approved session, operator and intact ledger. An approved English story and a subsequent fresh-key Hindi translation succeeded and remain readable from browser storage, including with paid services disabled. Earlier failed attempts and all reservations are preserved. The [P7 report](docs/progress/P7-report.md) records observed results and quality/phase limits. No profile, environment flag, key or login alone enables paid work. Mock/local create no Sarvam client or ledger. Fresh server narration remains unavailable and server capabilities expose no voices. The P6 sample player independently offers approved bundled system-voice recordings; it never calls a narration endpoint. Enter a real key only through a separately approved private terminal procedure. `.env.example` contains documentation only and is not automatically loaded.

Every processing POST, including WAV, requires a session CSRF token from capabilities. The API clients send it in `X-CSRF-TOKEN`. `/operator` provides the separate operator screen; login is unavailable by default. A configured operator can sign in with a BCrypt password hash in a sarvam deployment, but paid operations require an additional approved P7 session. Without it, all fresh paid operations remain disabled. Login/logout refresh the token and never submit waiting content. API errors use safe JSON, with same-origin checks, rate limits and a ten-minute session. A sarvam session cookie is Secure, HttpOnly and SameSite Strict. HTTPS proxy behavior remains a deployment check.

The H2 ledger is spending metadata only. It reserves integer bounds before dispatch, keeps integration (30), beta (20) and demonstration (40) credits independent, rejects duplicate action IDs and retains uncertain debits. A separately preserved anchor detects counter resets and an older/replaced database. Neither store is created during application startup. Provisioning alone enables no traffic; see [P4 budget design](docs/progress/P4/budget-design.md) for the independent-storage requirement and rollback limits.

Explicit live sessions can also bound the operation count atomically with the money ceiling. A standalone, privately approved operator review can continue a reviewed uncertainty pause while retaining every amount and uncertain operation. It cannot refund, reset, provision or enable a provider session. It rejects stale state, other stop reasons and replay. After an earlier credential rejection, the separately approved [fresh-key scope](docs/progress/P7/fresh-key-retry.md) ran once within its 3-credit additional cap and saved Hindi successfully. Its grant is closed and the app is restored as a keyless reader. Never remove old used-attempt markers or replace an existing ledger to retry.

To rehearse provisioning on disposable, already-created sibling directories, run this explicit command with absolute paths. It refuses an existing database or anchor and prints the ledger UUID to pin privately:

```sh
./gradlew :server:provisionBudget \
  -PbudgetDatabase=/absolute/volume/event-budget \
  -PbudgetAnchor=/independent/anchor/event-state
```

The local JUnit HTTP stubs exercise the adapters, login, spending race, restart, reviewed continuation, quota, timeout and per-part narration paths. They configure fictional rates; live prices need separate confirmation and approval. Pro access and pricing remain unconfirmed. Test audio is generated silence used for decoding checks, never an approved narration or an audition.

The optional offline provider stub uses only fictional responses, binds exclusively to loopback, and never forwards traffic:

```sh
node tools/provider-stub.mjs 9091
node --test tools/provider-stub.test.mjs
```

Its speech route returns an honest 503 because there is no REST narration fixture. The P6 sample player instead loads matching recordings from the [approved clip manifest](fixtures/approved-audio-manifest.json), verifies their hashes and decodes them locally. Neither path generates new speech. The [Blue Door comparison](fixtures/blue-door-comparison.json) keeps plain/directed text separate and marks candidate voices unverified.

## Data and boundaries

The browser owns originals, approved memory, accepted chapters and replay. Dexie manages versioned IndexedDB stores for diaries, entries, takes, chapters and replay audio. P3 adds translation provenance, narrator preferences and revision-checked replay caching. P5 accepts chapters and applies source corrections in guarded IndexedDB transactions; no new server content store is introduced. A draft is separate from its saved original, and only a completed explicit save receives a saved state. Original text is preserved exactly, including literal control-like text.

Each server profile and purpose has its own workspace ID. Clear my diary removes only the selected personal workspace, rotates its ID and brings back setup. Reset sample restores only the fictional workspace. There is no server diary CRUD, cloud sync, account system or encrypted vault. Anyone sharing this browser profile can see its diary; clearing site data or browser eviction can lose it. Cloud processing will require a separate reviewed action and disclosure.

The app reads capability metadata at startup to select its workspace. Choosing a world, typing, saving, editing, deleting and reopening never dispatch provider operations. Review shows the exact outgoing excerpt, style, language and fantasy context; comedy has no world or memory fields. The story request is bound to the reviewed runtime mode. If the connection fails, a known cached profile permits local access; an unknown profile or denied storage offers volatile writing with an explicit unsaved warning. No environment variable alone enables paid processing.

Recording begins only on Record. Stop/Cancel release microphone tracks; the browser decodes its actual recording format and prepares mono 16 kHz PCM16 WAV. Transcribe explicitly sends only that clip to this app server. Recordings stay in memory and are cleared after success, discard, cancellation or leaving; a failed request may retain the consented clip on the page for explicit retry. No raw microphone clip enters IndexedDB. A transcript is reviewed and inserted into the current draft, never silently written over the saved original.

Translation sends only the generated scene and its language pair. The [paired examples](fixtures/service-examples.json) preserve known fixture text and negation. Arbitrary local scenes may have no paired translation; the app keeps the source readable and reports unavailable. Returning to the source keeps the same take, title and chapter count.

The narration planner validates optional cues, preserves every written word, and bounds each planned script to 500 Unicode code points and UTF-16 units. The player prepares missing parts in order and stops on failure, selection changes or cancellation. Replay keys include the exact passage, take, language, provider, model, voice, format, delivery, rules, part index and final script. Local cache limits are 5 MiB per clip and 20 MiB per diary; old replay is evicted first. Completed replay may work with fresh processing disabled. The [approved recording manifest](fixtures/approved-audio-manifest.json) contains exact local system-voice samples only. The public sample offers Samantha and Daniel for English text and Lekha for Hindi. Directed playback slows and softens the selected sentence; these clips establish no Bulbul or Sarvam quality. Missing combinations remain unavailable. Test-only media adapters do not establish voice quality.

Do not log original text, generated prose, recordings, credentials or raw provider errors. Fixtures, reports and screenshots must remain fictional. Public sample browsing must never issue provider calls. See [AGENTS.md](AGENTS.md) and the four [approved documents](docs/Twisted-Diary-Codex-Prompts.md) before extending the app.

## Deploy the packaged application

Build with Java 21 and Node 26 using the commands above. Copy `server/build/libs/twisted-diary.jar` to a Java 21 host and launch the same JAR with `--spring.profiles.active=mock`. No separate frontend server or application database is needed for mock/local. Keep a stable host name and serve through an HTTPS reverse proxy. Configure the proxy to forward to the loopback port 8087 on the same host. A remote container host must explicitly bind its private interface using `--server.address=0.0.0.0`; protect it behind the platform proxy.

Forward API statuses and JSON errors unchanged. Use a same-origin deployment and avoid logging request bodies or sensitive headers. Mock/local need no persistent server volume; future authorised paid work requires a separately provisioned existing ledger on a persistent writable volume, verified prices, operator session and the full access/budget controls from Architecture §7. A `sarvam` profile alone remains insufficient.

No HTTPS host, physical phone or public deployment is authorised or verified by this local phase. Do not publish, push or submit without explicit authorisation.

P5 verification helpers (fictional isolated profiles only):

```sh
node tools/capture-p5.mjs
node tools/verify-local-book.mjs "$JAVA_HOME/bin/java"
```

The local-book helper requires the exact installed `qwen3:8b`, uses up to three explicit story calls without automatic retries, and reports actual local output separately from fixtures. It fails when the observed continuity is unusable. It does not enable Sarvam. See [P5 evidence](docs/progress/P5-report.md) for observed results and limits.


## Offline sample

Try a sample opens chapter two of a separate, prepared two-chapter book. Browse either original, switch fantasy/comedy or Hindi/English, choose a local narrator, compare Plain/Directed and replay. Reading and playback make zero provider requests in every profile, including signed-out restricted mode. Narrator/language changes never change chapter text or start playback.

The 23 owner-approved WAV files were prepared with installed macOS voices from fictional text. Twenty cover every supported sample combination; three short A/B/C rehearsal clips are reserved for evaluation notes. They are local system speech, not Sarvam or Bulbul recordings. Playback verifies the exact passage, language, voice, delivery, part, script and SHA-256 before a guarded local cache write. Retry opens only missing matching files. After the app is loaded and audio is cached, replay also works offline; cold-start offline loading is outside this build.

Existing sample copies are preserved. Use Reset sample to load the new two-chapter book; the selected sample ID rotates, and personal data stays untouched. Reset failure leaves both workspaces intact. Clearing the personal diary does not clear the sample. The browser still owns all saved content.

The local preparation helper is optional and never runs during build, tests or startup. It requires macOS, the exact installed voices and explicit recording approval; it downloads nothing and has no provider fallback. Existing approved assets require an additional explicit replacement flag. See the [P6 report](docs/progress/P6-report.md) for the observed offline checks, simulated cases and remaining live work.


## P7 integration and current readiness

P6 is published as `4dad166`. P7 adds an explicit expiring session file supplied as `--live-session=/absolute/private/session.json`; the public [example](config/live-session.example.json) has approval and price confirmation disabled. The server checks the sarvam profile, operator, owner-only file permissions, approved services/rates, existing ledger UUID and an absolute session ceiling before reading a provider key. Mock/local never read that key or create paid clients. Editing/removing the file or reaching expiry revokes subsequent actions; restart does not replenish the session allowance.

Only the three confirmed text/transcription/translation services can be enabled by this staged path. Pro access and pricing are unconfirmed, so narration and live voices remain unavailable. The offline sample retains its matching local speech. There is no automatic Flash or provider fallback.

`./gradlew :server:livePreflight --console=plain` prints a pure offline forecast without starting Spring, reading credentials, opening a ledger or contacting a provider. It is a planning tool, not a live grant. Historical one-use integration checks produced saved fantasy, comedy, Hindi translation and transcription results; reported usage and limitations are in the [P7 report](docs/progress/P7-report.md). Earlier failed calls and every retained reservation remain recorded. No old scope or unused cap authorises another attempt.

The complete fictional Blue Door application flow passes offline: explicit place review, chapter acceptance, rejected-context exclusion, continuation, duplicate confirmation, comedy isolation and correction/rollback. An installed local `qwen3:8b` observation produced a physical doorway and grounded proposed fact. Diary/recording/reader polish improves saved-entry actions, compact composition, honest mock transcription, sharing review and chapter-action order. [Combined verification](docs/progress/commit-p7-ux.md) identifies the current tested source; older reports retain their artifact scope.

Full P7 live quality/continuity, controlled language fidelity, Pro access/pricing/voices and hosted physical-device/Mac-off checks remain incomplete. Narration remains disabled. Public example approval flags stay false; any live action requires its own reviewed current scope and explicit owner authorisation. Public documentation and recorded launch states do not enable paid processing.
