# Days Retold

**Your days, another way.**

Keep an ordinary memory in a private browser diary, retell a reviewed excerpt as third-person fantasy or voluntary dry comedy, and choose which fantasy previews belong in a continuing book. Originals stay separate from generated scenes. A rejected preview never becomes approved history.

The P8 demonstration package uses fictional examples and saved local speech with **zero paid requests**. Live Hindi title quality and the latest title/scene translation are deferred; Pro narration is disabled. See the [demo script](docs/progress/P8/Demo-script.md), [provider status](docs/progress/P8/provider-status.json) and [deferred work](docs/progress/P8/Deferred-fixes.md). This is a local demonstration candidate, not a claim of completed live verification or public release.

## Run from source

Tested with Java 21.0.13.0.3, Node 26.12.1, npm 11.20.0, Gradle wrapper 9.8.2 and Spring Boot 4.2.1. React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2 and Dexie 4.4.7 are pinned in the lockfiles. The first dependency download needs internet; mock processing needs no provider key.

From the repository root, select Java 21. This is the tested Homebrew path on Apple Silicon; use your installed JDK path on another machine:

```sh
export JAVA_HOME="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
./gradlew check bootJar
java -jar server/build/libs/twisted-diary.jar --spring.profiles.active=mock --server.port=18257
```

Open [the local demonstration](http://127.0.0.1:18257). Port 18257 is reserved for this rehearsal so existing development apps can keep running. The normal app default remains loopback port 8087; Vite uses 5177 and proxies to 8087. Reuse the same origin for a diary. Stop only your own demo process with Ctrl+C when finished.

If using the packaged ZIP, Java 21 is sufficient. Follow its [START-HERE](docs/progress/P8/START-HERE.md); no Node installation, real API key or operator login is needed.

## What works locally

- Choose or skip a fantasy world, recover a draft, explicitly save, edit and delete originals.
- Review the exact excerpt and optional accepted memory before creating a retelling. Comedy has no fantasy context.
- Keep previews separate from accepted chapters. Chapter acceptance, duplicate protection and correction rollback run in guarded Dexie transactions without provider calls.
- Read prepared English/Hindi sample scenes, switch style, choose saved local voices and replay exact matching recordings. Missing recordings remain unavailable.
- Record up to 30 seconds, review consent and insert an editable transcript. In mock/local mode the transcript is a labelled fixed example, independent of the recording.

The sample and personal diary have separate workspaces. Resetting the sample preserves personal data; clearing a personal diary preserves the sample. There is no account, cross-device sync, cloud diary backup or encrypted vault. Anyone sharing the browser profile can see its diary. Clearing site data or browser eviction may remove it. A loaded page can keep working locally; cold-start offline loading is outside this release.

## Processing modes

| Profile | Behavior | Paid access |
| --- | --- | --- |
| `mock`, default | Deterministic labelled fixtures and approved saved sample audio | No Sarvam client or ledger |
| `local` | Stories through loopback Ollama with exact `qwen3:8b`; speech/translation remain labelled fixtures | No cloud fallback |
| `sarvam` | Fixed-provider adapters behind operator, CSRF, current approved session and retained spending ledger | Fails closed without every live prerequisite |

For local stories, install Ollama from its official source, keep it on loopback, run `ollama pull qwen3:8b`, then launch the same JAR with `--spring.profiles.active=local`. A missing or stopped model preserves saved writing and reports an error. No other model is substituted.

Historical live work exercised `sarvam-105b`, `saaras:v4` and `mayura:v1`. The latest Hindi request format is accepted, but its title-language guard still rejects the result. Fresh paired title/scene translation with exact **Blue Door** preservation remains unverified. Those checks are deferred at the owner's request. No old launcher, used grant or leftover cap authorises another paid attempt.

Bulbul v4 Pro access, prices and speakers remain unconfirmed. Live narration and live voice choices are disabled. Samantha, Daniel and Lekha in the sample are approved recordings from **macOS system speech**, not Sarvam or Bulbul. A/B/C files in the demonstration ZIP are recorded local comparisons. Never present them as Pro evidence.

## Data, privacy and costs

Dexie owns drafts, originals, takes, translations, accepted chapters, approved memory and replay audio in IndexedDB. Spring Boot handles transient processing and spending metadata; it has no diary CRUD or diary-content persistence. Raw microphone recordings stay in memory and are released after completion, discard or navigation.

Typing, saving, accepting chapters, reading and cached replay require no AI request. Explicit live actions send only the reviewed fields: one consented clip for transcription; excerpt/style/language and selected fantasy context for a story; generated **title, scene, reviewed names and language pair** for translation; the exact current passage and verified settings for narration. Translation changes neither source text nor chapter count. Local deletion cannot promise deletion of material already sent to a provider.

No `.env` is automatically loaded. Never put a real provider key in the browser, URLs, repository, screenshots or logs. Live work needs a separately approved private terminal procedure, current operator session, verified prices and intact existing spending storage. Login or an environment flag alone cannot enable it. All prior reservations remain retained; estimates are not independently verified provider debits.

The application keeps 30 integration, 20 evaluation and 40 demonstration credits separate. Reserve before dispatch, preserve uncertain charges and pause for review. No automatic provider fallback, repair request or paid retry. P8 rehearsal and packaging use zero Sarvam credits.

## Verify and rehearse

Generated screenshots, design galleries, raw browser reports and event drafts stay local and are ignored by Git. Application source, required artwork and sample audio, fixtures, source documents and compact verification summaries remain versioned. See [the evidence policy](docs/progress/README.md).

```sh
./gradlew check bootJar
python3 tools/package-p8.test.py
curl -f http://127.0.0.1:18257/api/v1/health
curl -f http://127.0.0.1:18257/api/v1/capabilities
```

The root check runs JUnit/MockMvc, frontend type checks, Vitest and the standalone loopback provider-stub tests. The production JAR bundles React. Known routes `/`, `/today`, `/diary`, `/book`, `/sample` and `/operator` support direct navigation; unknown routes and API/authentication failures return safe JSON.

For the frozen P8 package, use `runtime/p8-demo/twisted-diary.jar` on port 18257; this leaves any shared build output untouched. With that mock JAR running, install the pinned browser once and run browser checks:

```sh
cd web
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18257 npm run test:e2e
cd ..
PLAYWRIGHT_BASE_URL=http://127.0.0.1:18257 node tools/rehearse-p8.mjs
python3 tools/package-p8.py --include-rehearsal
```

The rehearsal uses a fresh browser context, a fictional rehearsal diary prepared through the normal UI and a separate saved sample. It verifies a Blue Door callback and one new acceptance, then records a **silent** 90-second UI rehearsal. The supplied recorded A/B/C WAV files are separate. This is not a fresh Sarvam, microphone-accuracy or Pro demonstration. The packaging command accepts only the verified artifact, explicit documents and approved matching clips; it refuses tampering, symlinks and existing output. A changed build needs fresh verification and a new release manifest before packaging.

See the [recording checklist](docs/progress/P8/Recording-checklist.md), [feedback note](docs/progress/P8/Feedback-note.md), [deployment guide](docs/progress/P8/Deployment.md) and [submission draft](docs/progress/P8/Submission-draft.md). Physical-device, hosted HTTPS/Mac-off and live narration evidence remain pending. Nothing in P8 publishes, pushes, sends feedback or submits a form.

Twisted Diary remains the internal codename in Java packages, the `twisted-diary.jar` filename, local directory and approved design documents. Read [AGENTS.md](AGENTS.md), the [plan](docs/Twisted-Diary-Plan.md), [architecture](docs/Twisted-Diary-Architecture.md), [UI brief](docs/Twisted-Diary-UI.md) and [phase prompts](docs/Twisted-Diary-Codex-Prompts.md) before changing behavior.
