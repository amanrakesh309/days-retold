# Days Retold

**Your days, another way.**

An ordinary memory, another way of telling it. A personal paper diary will become a continuing fantasy or a voluntary dry comedy, with the writer's original words kept intact.

P0 provides one deployable application, a paper journal shell, a fictional Blue Door reading sample, typed API contracts and isolated provider profiles. Personal saving, world setup, generation, recording and playback belong to later phases. The sample contains synthetic text and an original bundled illustration. No matching audio is approved yet.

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

The root check includes backend JUnit/MockMvc, frontend type checking and Vitest, and the standalone HTTP fixture test. The production JAR includes the React build. Known UI routes `/`, `/today`, `/diary`, `/book` and `/sample` support direct navigation. Unknown APIs and unknown frontend routes return a safe JSON error rather than the HTML shell.

With the packaged app running, verify the browser journey and capture the three required viewports:

```sh
cd web
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"
npx playwright install chromium
npm run test:e2e
cd ..
node tools/capture-p0.mjs
python3 tools/verify-packaged.py --java "$JAVA_HOME/bin/java"
python3 tools/verify-clean-source.py --java-home "$JAVA_HOME"
```

The last two scripts also require Python 3. Packaged verification uses a separate loopback port 18087 and synthetic values only. The clean-source check builds a temporary copy without prior outputs or node modules, reusing download caches. Browser tooling uses full Chromium with `--disable-gpu` to avoid the observed Mac headless-shell compositor hang. Observed results and screenshots are in [the P0 report](docs/progress/P0-report.md).

## Provider modes and zero spend

Exactly one profile may be selected: `mock`, `local` or `sarvam`. Other or conflicting profiles stop startup.

| Profile | P0 behaviour |
| --- | --- |
| `mock` (default) | Deterministic fictional provider implementations; no network clients. |
| `local` | Prepared loopback Ollama configuration (`qwen3:8b`); story integration begins in P2. No cloud fallback. |
| `sarvam` | Restricted mode. Every new processing operation stays disabled; the bundled sample remains available. |

For example, `java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=local` selects the prepared local mode. It does not call Ollama in P0.

P0 has **no paid provider adapters, key binding, live session, pricing table or spending ledger**. No environment variable enables live work. Capabilities advertise no available operations or verified voices. Bulbul v4 Pro is disabled in code. HTTP writes fail before payload processing. Do not set real keys during P0–P6. `.env.example` contains placeholders/documentation only and is not automatically loaded.

The optional offline provider stub uses only fictional responses, binds exclusively to loopback, and never forwards traffic:

```sh
node tools/provider-stub.mjs 9091
node --test tools/provider-stub.test.mjs
```

Its speech route returns an honest 503 because the [approved clip manifest](fixtures/approved-audio-manifest.json) is empty. It does not generate audio. The [Blue Door comparison](fixtures/blue-door-comparison.json) keeps plain/directed text separate and marks candidate voices unverified.

## Data and boundaries

The browser owns the diary and book. P0 does not yet create IndexedDB records. Future local saving uses Dexie and requires no provider request. There is no server diary CRUD, cloud sync, account system or encrypted vault. A shared browser profile can expose saved entries; clearing site data can lose them. Future cloud processing requires a separate reviewed action and disclosure.

Do not log original text, generated prose, recordings, credentials or raw provider errors. Fixtures, reports and screenshots must remain fictional. Public sample browsing must never issue provider calls. See [AGENTS.md](AGENTS.md) and the four [approved documents](docs/Twisted-Diary-Codex-Prompts.md) before extending the app.

## Deploy the packaged application

Build with Java 21 and Node 26 using the commands above. Copy `server/build/libs/twisted-diary.jar` to a Java 21 host and launch the same JAR with `--spring.profiles.active=mock`. No separate frontend server or application database is needed in P0. Keep a stable host name and serve through an HTTPS reverse proxy. Configure the proxy to forward to the loopback port 8087 on the same host. A remote container host must explicitly bind its private interface using `--server.address=0.0.0.0`; protect it behind the platform proxy.

Forward API statuses and JSON errors unchanged. Use a same-origin deployment and avoid logging request bodies or sensitive headers. P0 needs no persistent server volume; future authorised paid work requires a separately provisioned existing ledger on a persistent writable volume, verified prices, operator session and the full access/budget controls from Architecture §7. A `sarvam` profile alone remains insufficient.

No HTTPS host, physical phone or public deployment is authorised or verified by this local phase. Do not publish, push or submit without explicit authorisation.
