# Days Retold

**Your days, another way.**

An ordinary memory, another way of telling it. A personal paper diary will become a continuing fantasy or a voluntary dry comedy, with the writer's original words kept intact.

Choose an optional story world, recover unfinished drafts, explicitly save originals, browse dated entries, and edit or delete entries that have no accepted chapters. Multiple entries can share a date. Personal and fictional sample workspaces stay separate, including when either is cleared or reset.

P2 adds an editable excerpt review, fantasy and dry comedy in English or Hindi, and saved retellings. The default mock profile returns labelled fictional fixtures. The local profile calls only loopback Ollama with `qwen3:8b`. A replacement must pass validation and revision checks before it replaces a saved take. Recording, translation, chapter acceptance and playback belong to later phases. The Blue Door sample contains synthetic text and an original bundled illustration. No matching audio is approved yet.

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

The root check includes backend JUnit/MockMvc, frontend type checking, storage/UI Vitest tests, and the standalone HTTP fixture test. The production JAR includes the React build. Known UI routes `/`, `/today`, `/diary`, `/book` and `/sample` support direct navigation. Unknown APIs and unknown frontend routes return a safe JSON error rather than the HTML shell.

With the packaged app running, verify the browser journey and capture the three required viewports:

```sh
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
npx playwright install chromium
npm run test:e2e
cd ..
node tools/capture-p2.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java" --report docs/progress/P2/runtime-verification.json
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME" --report docs/progress/P2/clean-source-build.json
```

The last two scripts also require Python 3. Packaged verification uses a separate loopback port 18087 and synthetic values only; its unavailable-local-service checks never invoke an installed model. The clean-source check builds a temporary copy without prior outputs or node modules, reusing download caches. Browser tooling uses full Chromium with `--disable-gpu` to avoid the observed Mac headless-shell compositor hang. Phase evidence is in [the P0 report](docs/progress/P0-report.md), [the P1 report](docs/progress/P1-report.md) and [the P2 report](docs/progress/P2-report.md).

## Provider modes and zero spend

Exactly one profile may be selected: `mock`, `local` or `sarvam`. Other or conflicting profiles stop startup.

| Profile | P2 provider behaviour |
| --- | --- |
| `mock` (default) | Deterministic fictional story fixtures; no network clients. |
| `local` | Story generation through loopback Ollama (`qwen3:8b`). No cloud fallback. |
| `sarvam` | Restricted mode. Every new processing operation stays disabled; the bundled sample remains available. |

To use local generation, install Ollama from its official source, turn off **Expose Ollama to the network**, and verify it listens on `127.0.0.1:11434`. Download the exact model with `ollama pull qwen3:8b`, then launch `java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=local`. Generation happens only after an explicit reviewed action. Stopped or missing models return a safe error and keep the original and last good take. Another model is never substituted.

With that exact model installed, `python3 tools/verify-local-story.py --java "$JAVA_HOME/bin/java"` starts a temporary local-profile application and makes two explicit fictional text requests, with no retry. It records the observed responses and latency separately from mock evidence. JSON validation does not establish literary quality; inspect each preview before using it.

P2 has **no paid provider adapters, key binding, live session, pricing table or spending ledger**. No environment variable enables live work. Only story generation is available in mock/local; narration and all other processing remain disabled. Capabilities advertise no verified voices. Bulbul v4 Pro is disabled in code. Do not set real keys during P0–P6. `.env.example` contains placeholders/documentation only and is not automatically loaded.

The optional offline provider stub uses only fictional responses, binds exclusively to loopback, and never forwards traffic:

```sh
node tools/provider-stub.mjs 9091
node --test tools/provider-stub.test.mjs
```

Its speech route returns an honest 503 because the [approved clip manifest](fixtures/approved-audio-manifest.json) is empty. It does not generate audio. The [Blue Door comparison](fixtures/blue-door-comparison.json) keeps plain/directed text separate and marks candidate voices unverified.

## Data and boundaries

The browser owns the diary and book. Dexie manages versioned IndexedDB stores for diaries, entries, takes, chapters and replay audio. P2 writes local setup, drafts, originals and validated takes; later phases enable chapter acceptance and cached audio. A draft is separate from its saved original, and only a completed explicit save receives a saved state. Original text is preserved exactly, including literal control-like text.

Each server profile and purpose has its own workspace ID. Clear my diary removes only the selected personal workspace, rotates its ID and brings back setup. Reset sample restores only the fictional workspace. There is no server diary CRUD, cloud sync, account system or encrypted vault. Anyone sharing this browser profile can see its diary; clearing site data or browser eviction can lose it. Cloud processing will require a separate reviewed action and disclosure.

The app reads capability metadata at startup to select its workspace. Choosing a world, typing, saving, editing, deleting and reopening never dispatch provider operations. Review shows the exact outgoing excerpt, style, language and fantasy context; comedy has no world or memory fields. The story request is bound to the reviewed runtime mode. If the connection fails, a known cached profile permits local access; an unknown profile or denied storage offers volatile writing with an explicit unsaved warning. No environment variable enables paid processing.

The pure narration planner validates optional cues, preserves every written word, and bounds each planned script to 500 Unicode code points and UTF-16 units. It generates no audio and dispatches no requests in P2. Bad cue sets leave valid prose readable. Shared Java/TypeScript fixtures cover Hindi, emoji, unsafe markup and length boundaries.

Do not log original text, generated prose, recordings, credentials or raw provider errors. Fixtures, reports and screenshots must remain fictional. Public sample browsing must never issue provider calls. See [AGENTS.md](AGENTS.md) and the four [approved documents](docs/Twisted-Diary-Codex-Prompts.md) before extending the app.

## Deploy the packaged application

Build with Java 21 and Node 26 using the commands above. Copy `server/build/libs/twisted-diary.jar` to a Java 21 host and launch the same JAR with `--spring.profiles.active=mock`. No separate frontend server or application database is needed in P0. Keep a stable host name and serve through an HTTPS reverse proxy. Configure the proxy to forward to the loopback port 8087 on the same host. A remote container host must explicitly bind its private interface using `--server.address=0.0.0.0`; protect it behind the platform proxy.

Forward API statuses and JSON errors unchanged. Use a same-origin deployment and avoid logging request bodies or sensitive headers. P0 needs no persistent server volume; future authorised paid work requires a separately provisioned existing ledger on a persistent writable volume, verified prices, operator session and the full access/budget controls from Architecture §7. A `sarvam` profile alone remains insufficient.

No HTTPS host, physical phone or public deployment is authorised or verified by this local phase. Do not publish, push or submit without explicit authorisation.
