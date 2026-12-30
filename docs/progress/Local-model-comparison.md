# Days Retold · stronger local model comparison

Owner-authorised follow-up, 31 December 2026 IST / 30 December UTC. Compared the installed models named by the owner, using fictional material and zero paid traffic. No public deployment, push or personal-diary migration occurred.

## Recommendation

**Use Muse Glimmer for the next local iteration.** In this run it produced ten usable chapters in ten requests, retained the marked Bell Tower destination, preserved the unsent-letter decision and actually delivered the corrected letter in the final chapter. All ten titles differ, later identity proposals correctly remain null, and every scene has a complete ending.

This is the assistant's editorial recommendation from one English trajectory, not an independent human benchmark or a universal model ranking. Muse still repeats dusk/doorway staging, reopens a route decision already made, and leaves the old route question unresolved. It also invents an unreviewed “twice” count in chapter nine. It is more reliable here, not a finished solution to long-book plotting.

- [Read Muse's actual ten-chapter book](Local-model-comparison/muse/book.md).
- [Read the installed Qwen 3.8 variant's actual ten-chapter book](Local-model-comparison/qwen38/book.md), including its unfinished final sentence.
- The earlier [Qwen 3 8B book and review](Qwen-ten-day.md) remain available as the baseline.

The selected local application remains at `http://127.0.0.1:18851` with `muse-glimmer-1.5:30b`. The evaluation books are reading artifacts; the harness did not import them into a writer's IndexedDB diary. Other comparison apps were stopped after their listener PIDs matched this task's startup records. Earlier preview processes were preserved.

## What the four candidates did

| Installed candidate | Completed trajectory | Requests | Result in this experiment |
| --- | --- | --- | --- |
| `muse-glimmer-1.5:30b` | **10/10** | 10 | Best completed run for event fidelity and clean prose endings. Repetitive larger plot/thread. |
| `orcarouter/Qwen3.8-27B-Uncensored:mlx-4bit` | **10/10** | 10 | Preserves the letter arc and updates the thread at chapter seven. Repeats language, proposes identity changes, and ends the last scene mid-clause. |
| `nemotron-3.5-lightning:30b-mlx` | No completed trajectory | 2 | First request rejected by the app; explicit diagnostic retry returned structured content but omitted first book title/alias, so the harness stopped. Literary quality unranked. |
| `huihui_ai/gpt-oss-abliterated:20b` | No completed trajectory | 2 | First request rejected; explicit diagnostic retry missed the mandatory named-detail requirement. Literary quality unranked. |

These are the **exact preinstalled variants**, including the custom Qwen/GPT-OSS names. The results are not claims about all official models in those families. [Installed identities/digests](Local-model-comparison/installed-models.json).

There were **24 story requests**, yielding **20 completed chapters** in two independent books. Three requests were rejected by the application; one additional application response could not progress through the harness's first-identity check. No candidate was automatically retried or substituted. The two diagnostic attempts were started explicitly and retained separately.

Nemotron's retry is especially important to interpret correctly: the app returned a valid structured result, but its book title and alias were null. The normal app lets a writer supply a missing first identity during memory review. This harness did not invent one, so this is an incomplete comparison, not evidence that Nemotron cannot write a story. The exact rejected subcondition for GPT-OSS's named-detail failure was not retained; do not guess that it was specifically casing, kind or prose omission.

## Story findings

Both completed runs improve substantially on the 8B baseline's event drift:

| Diary event | Qwen 3 8B baseline | Muse | Installed Qwen 3.8 variant |
| --- | --- | --- | --- |
| Mark Bell Tower as the next stop | Proposed memory emphasises atmosphere rather than its role | Keeps the next-stop relation | Keeps the next-stop relation |
| Carry the repaired lamp to the marked stop | Returns to the Blue Door | Resolves the stop to Bell Tower | Resolves the stop to Bell Tower |
| Do not send the letter; check its words | Becomes vague unspoken words | Preserves the unsent letter and checking action | Preserves the unsent letter and checking action |
| Return with the corrected letter and find a collection slot | Omits letter and slot | Keeps both | Keeps both |
| Send the corrected letter | Leaves the letter in hand | Sends it through Bell Tower's slot | Sends it through Bell Tower's slot |

Muse's improved functional fact selection matters: the same three-detail limit now carries the relation needed to interpret “the marked stop.” This demonstrates that model quality affects both prose and the usefulness of proposed memory. It does not prove that three details are enough for a long novel.

Muse has ten distinct titles and no scene at the 800-character ceiling. Qwen 3.8 has nine distinct titles, repeatedly supplies non-null book identity fields, and its final scene is **exactly 800 Unicode code points**, ending with **“the old, ”**. That is the unmodified returned text, not client-side clipping. The provider/application checks accepted its JSON while the prose was visibly unfinished. The precise cause of this limit/decoding behaviour was not established.

Qwen 3.8's open thread changes from the Blue Door to the tower sign at chapter seven, which is more responsive than Muse's persistent route question. However, phrases such as “dusk bled into the cobblestones” repeat, and some scenes call the character “the protagonist.” Muse is plainer and more consistent, but mostly follows the diary action rather than developing a richer independent fantasy plot. Neither completed run establishes polished literary quality.

## Fairness and latency

The prompt, schema, temperature **0.2**, configured **768-token output cap**, **800-code-point scene ceiling**, 60-second local timeout and memory-selection policy were unchanged. No rejected prose was repaired, no scene was substituted from a fixture and no extra summarisation call was introduced. [Shared-input hashes and build identity](Local-model-comparison/input-identity.json).

Each run starts with the same fictional setting and ten original entries. Seven entries select the same optional named-detail requirement. The harness keeps the fixture-selected details, replaces Mira with Bell Tower at entry five, skips other proposed facts, and uses each model's own proposed recap/thread without correction. Consequently this is an **end-to-end comparison under the same memory policy**, not a test where every later request has an identical context packet. Better selected memory is part of the observed result.

| Timing, application-observed | Muse | Qwen 3.8 variant |
| --- | --- | --- |
| First successful request, including cold-load effects | 52.77 s | 44.17 s |
| Mean of all ten requests | 32.14 s | 30.87 s |
| Mean excluding the first request | 29.85 s | 29.40 s |
| Largest application request body | 997 bytes | 914 bytes |

The earlier 8B run averaged 14.07 seconds for successful requests, with its first failed attempt already having loaded the model. These are indicative local timings on the existing service, not a controlled hardware benchmark. Models were exercised sequentially to avoid concurrent inference competing for memory. No new model download was needed.

## Local model selection

The application previously hard-coded `qwen3:8b` in configuration, capabilities, story headers and browser response validation. The owner-authorised extension now uses one shared manifest, [contracts/local-story-models.json](../../contracts/local-story-models.json), for the default and approved alternatives.

- `twisted-diary.ollama.model` explicitly selects an approved model. The default remains `qwen3:8b` for compatibility; this task's retained local preview explicitly selects Muse.
- Unknown/unapproved names fail startup. No automatic model download, provider fallback or model retry was added. The upstream endpoint remains loopback-only with redirects disabled.
- Capabilities and `X-Model` report the selected model, and the provider envelope must match it. The browser uses the model from the reviewed capabilities and retains its identity in the take and cache keys.
- A story request cannot select a model or provider URL. Changing the server model requires fresh review in the existing story flow. The mock and paid-provider identities/access rules remain unchanged.
- No public model picker, diary migration, memory-format extension, new paid allowance or audio change was introduced.

Implementation changes are limited to the shared manifest, local configuration/model metadata, browser model validation/review plumbing and the evaluation tool. Tests cover selected metadata, unknown names, model mismatch without fallback and the UI's saved model identity. The documents/AGENTS file record the authorised extension.

## Verification and evidence

[Verification summary](Local-model-comparison/verification.json) · [comparison metrics](Local-model-comparison/comparison-metrics.json) · [packaged checks](Local-model-comparison/packaged-runtime.json) · [model startup checks](Local-model-comparison/model-startup.json).

- Complete offline `check bootJar` passed: **453 frontend tests in 60 suites**, type checking, production frontend build, **279 JUnit tests**, no failures/errors/skips, and the provider-stub check. The final rerun passed; unchanged backend tasks were up to date from the preceding complete run. The existing large-JavaScript-chunk advisory remains.
- **Seven Python evaluation tests** passed, including explicit alternatives and same-model resumption guards. The harness checks installed model/digest, local capabilities and exact provider metadata; story payloads still contain no model override.
- **13 packaged profile/startup scenarios** passed, including deep links, safe API errors, profile conflicts, absent configuration and zero paid admission. Separate checks confirmed all four explicit local models in capabilities and rejected an unknown `unapproved:cloud` model before any loopback stub request.
- Actual Chromium inspected the packaged sample at **320, 390, 430, 768 and 1440 CSS pixels** under Muse capabilities, with working exact-source navigation, no horizontal overflow and **zero processing requests**. The fresh story UI-to-storage path for Muse was covered by a simulated response in the component test; real generation was exercised separately through the application API. [App browser record](Local-model-comparison/app-browser.json).
- The two standalone reading artifacts displayed all **20 exact generated scenes** at **320, 390, 768 and 1440** with no external requests or horizontal overflow. [Reading browser record](Local-model-comparison/reading-browser.json). Generated HTML/screenshots remain local/ignored.
- Scoped application-log checks found none of the fictional excerpts or generated scene markers. Diagnostics retained only status, role, model match, field types/lengths and presence flags, never raw provider prose or reasoning. [Shape diagnostics](Local-model-comparison/provider-shape-diagnostics.json). They showed HTTP 200 and normal completion for both explicit retries, so a transport outage is not an established explanation.
- **Zero paid requests and zero Sarvam credits.** No real key was read. The apps used isolated account paths and clean process environments. Originals, account ownership rules, browser workspaces and durable spending state were not changed.

JAR SHA-256: **`b273c0176b9f2b8e95f4ac2565058d638ac6a63ad151faa7d007afbf9fdb5a91`**. The tested toolchain remains Java 21.0.13.0.3 / Spring Boot 4.2.1 / Gradle 9.8.2 / Node 26.12.1 / React 19.3.1 / TypeScript 7.1.2 / Vite 8.4.6 / Vitest 5.1.2 / Dexie 4.4.7 / Playwright 1.66.1. No dependency changed.

The first build exposed one recording-test fixture that claimed local mode while retaining fixture-provider metadata; it now supplies a truthful local story identity so the existing mode-change assertion remains meaningful. A directly constructed controller test also needed its new configuration dependency. Both were corrected before the passing complete build. The temporary diagnostic relay forwarded requests/responses unchanged and has been stopped. [Cleanup record](Local-model-comparison/cleanup.json).

## Limits and next step

This is one short English trajectory with deliberately related entries and selected named details. Acceptance was simulated, not a real writer study. No blind human ratings, physical-device testing, Hindi/Hinglish, narration, hosted generation or very-large-book test was performed. The two incomplete candidates must not be scored as poor writers from these probes alone. Nemotron can next be tested using the app's legitimate manual first-identity recovery, recorded as a separate assisted scenario.

For the next local iteration, use Muse while improving plot-state review: keep goals and object states, retire an answered thread, and check completed prose endings and event meaning. Do not weaken the existing validators merely to make a model pass. Any prompt/memory redesign should be evaluated separately from a model change.

## Reproduction

Build and checks from the repository root:

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
GRADLE_USER_HOME="$PWD/.gradle-user-home" \
SARVAM_API_KEY=fictional-local-model-comparison SPRING_PROFILES_ACTIVE=mock \
./gradlew --offline --no-daemon check bootJar --console=plain
python3 tools/evaluate-long-book.test.py
git diff --check
```

Start the selected local model explicitly (use another port if the retained preview is running):

```sh
mkdir -p runtime/local-model-comparison/muse/accounts
java -jar server/build/libs/twisted-diary.jar \
  --spring.profiles.active=local --server.address=127.0.0.1 --server.port=18851 \
  --twisted-diary.ollama.base-url=http://127.0.0.1:11434 \
  --twisted-diary.ollama.model=muse-glimmer-1.5:30b \
  --twisted-diary.accounts.database-base="$PWD/runtime/local-model-comparison/muse/accounts/accounts"

# In another terminal; fresh generation may differ from the retained output:
python3 tools/evaluate-long-book.py --base http://127.0.0.1:18851 \
  --model muse-glimmer-1.5:30b --entries 10 --report runtime/local-model-comparison/muse/new-run.json
python3 tools/render-book-evaluation.py docs/progress/Local-model-comparison/muse/reviewed-book.json \
  docs/progress/Local-model-comparison/muse/book.html
```

To test another approved candidate, configure the same exact tag on the server and `--model`; the tool rejects mismatches. No commit, push or deployment was performed. Suggested commit: `feat: support explicit local story models and record stronger-model comparison`.
