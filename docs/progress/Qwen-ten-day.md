# Days Retold · real Qwen 3 8B ten-entry story review

Owner-authorised local model installation and quality test, 31 December 2026 IST / 30 December UTC. No publishing, deployment, paid calls or personal diaries were involved.

## Verdict

**Not good enough yet for a convincing continuing book.** Ten real generated chapters maintain the protagonist's alias and several recurring names, but repeat the same doorway/lantern scene and lose important daily actions. The final entry says the corrected letter was sent; the generated scene leaves it in the protagonist's hand and sends them up another staircase. This is an event-preservation failure, not merely a stylistic preference.

Read the complete, unpolished output beside the fictional inputs:

- [The City of Dusk Doors — all ten chapters and editorial observations](Qwen-ten-day/The-City-of-Dusk-Doors.md).
- Local standalone reader: `docs/progress/Qwen-ten-day/The-City-of-Dusk-Doors.html`. It has original/generated columns, per-chapter context disclosures and no external resources. Generated HTML and screenshots remain ignored under the existing media policy.
- [Reviewed application responses and context](Qwen-ten-day/reviewed-book.json), [objective counts and latency](Qwen-ten-day/quality-metrics.json).

Editorial notes and 1–5 scores are **the Codex assistant's subjective assessment**, not independent human ratings. The generated titles, scenes and proposed memory are retained verbatim. No fixture scene was substituted and no generated prose was polished.

## Why Qwen 3 8B, and why it is not exclusive

The original plan selected `qwen3:8b` for local Ollama development on the Mac, keeping a consistent baseline while the separate Sarvam adapter retained its own model. The current `LocalOllamaSettings.model()` returns that exact name, and the browser checks the same provider/model metadata. A different environment value alone does not change it. The four-interface architecture does not fundamentally require Qwen, but changing the supported local model should be deliberate and verified rather than a silent fallback.

The practical rationale is a relatively small **5.2 GB quantised package**, multilingual capability and a local structured-output route. Those are reasons to try it, not evidence that it is the best storyteller. [Ollama's Qwen package](https://ollama.com/library/qwen3:8b) identifies the size/quantisation; [Ollama's structured-output documentation](https://docs.ollama.com/capabilities/structured-outputs) documents the JSON-schema/OpenAI-compatible mechanism. [Qwen's release description](https://qwenlm.github.io/blog/qwen3/) describes the family's multilingual support. This English run does not establish Hindi/Hinglish quality, and no second model was evaluated here.

## What actually ran

The model was downloaded through the existing loopback Ollama `/api/pull` endpoint. Ollama reported digest verification and manifest completion. The exact installed model is:

| Item | Observed value |
| --- | --- |
| Name | `qwen3:8b` |
| Digest | `500a1f067a9f782620b40bee6f7b0c89e17ae61f686b92c24933e4ca4b2b8b41` |
| Package | 5,225,388,164 bytes, GGUF, 8.2B, Q4_K_M |
| Ollama API version | 0.40.26 |
| Model metadata context length | 40,960; this was not a long-context-capacity test |
| Application | Existing packaged JAR, local profile at `127.0.0.1:18842`, Ollama at `127.0.0.1:11434` |
| JAR SHA-256 | `4b174ba3d111d0f17fd33a16ca30461addfbbc107b43bddc23a018a75a75f0e3` |

[Installation metadata](Qwen-ten-day/installation.json). Runtime files stay under ignored `runtime/qwen-ten-day/`; model storage is managed by the existing Ollama service. No other model was removed or substituted.

The application prompt, schema, temperature (**0.2**), output cap (**768 tokens**), prose ceiling (**800 code points**), provider and memory rules were unchanged. Non-thinking instructions/settings are those already used by the adapter. The harness sent only the bundled fictional original for each day plus the latest simulated approved setting/alias/three facts/recap/thread. It did not send the fixture's authored scene, desired recap, desired thread or an entire book.

Seven entries used the existing optional exact named-detail requirement. The harness deliberately selected Blue Door, Lantern and Mira, replaced Mira with Bell Tower on entry five, and skipped other proposed facts. Recaps and threads came from actual model replies without correction. This is a controlled, assisted continuity scenario, not a claim about the default controls or uncoached writer choices. Acceptance was simulated in the harness; no writer's IndexedDB book was modified. The dates span ten entries with a deliberate gap, not twelve consecutive generated days.

## What held up and what failed

| Observation | Evidence and implication |
| --- | --- |
| Alias retention | Every one of the nine later scenes uses the established **The Wanderer**. Names and props can recur successfully. |
| Duplicate headings | Only **6 distinct titles** across 10 chapters. **The Lantern's Whisper** occurs four times; **The Wanderer's Map** twice. This makes an actual book repetitive and harder to browse. |
| Identity proposals | All nine later proposals supply a non-null new book title despite the instruction to preserve established identity via null fields. The app/harness keeps the approved book identity, so stable stored identity is partly an application guarantee. |
| Weak causal progression | Repeated runes, a pulsing lantern, approaching the Blue Door and discovering another passage substitute for a developing sequence. Several threads repeat the same question instead of resolving or sharpening it. |
| Entry 4 recap drift | The scene reveals a corridor; the recap says the protagonist stepped into it. A summary can add an event the scene has not actually shown. |
| Entry 5 functional memory | The diary marks Bell Tower as the next stop. The proposed fact describes its old, watchful atmosphere rather than retaining its role as the marked destination. |
| Entry 7 reference failure | The diary carries the lamp to the marked stop and reads a sign. The model returns to the Blue Door. Bell Tower is still in the supplied facts, but the relation needed to resolve “the marked stop” is weak. |
| Entry 8 missing meaning | “I did not send the letter. I wanted to check the words first.” becomes hesitation and unspoken words. The physical letter/checking action disappears; the recap drops the unsent fact. |
| Entry 9 event omission | The corrected letter and discovery of a collection slot are both absent. A magical bell and another light-revealed path take their place. |
| Entry 10 contradiction | The diary says the corrected letter was sent. The scene explicitly leaves the letter in the protagonist's hand and ends on a new staircase. The letter arc does not resolve. |

The current shape, exact-name and recap checks do not establish general semantic fidelity. The existing targeted negation rules do not cover this English letter example. No prose was repaired or accepted into a personal book to hide these issues.

## Failures, timing and limits

It took **12 explicit story requests to obtain 10 validated chapter responses**. Two responses were rejected; there were no automatic retries.

1. [Initial run](Qwen-ten-day/baseline.json): first request failed before any usable chapter. The earlier harness retained a generic error only, so its precise application code remains **unclassified**. Do not infer a cold-load timeout or a particular schema error.
2. [Second run](Qwen-ten-day/attempt-two.json): chapter one succeeded; entry two was rejected with HTTP 502, **STORY_REQUIREMENT_UNMET**. This means the named-detail requirement was not satisfied, but no raw provider body was retained to identify the exact failing subfield.
3. [Explicit resumption](Qwen-ten-day/attempt-three.json): preserved chapter one's exact text and memory, retried entry two once, and completed the remaining nine chapters. The report carries the failed-request count and resumption history. Model and prompt were not changed between attempts.

The ten successful requests averaged **14.07 seconds**, ranging **11.74–16.65 seconds**, totalling **140.70 seconds**. These are client-observed application request durations; rejected-request durations and download time are not included. No fresh cold-start benchmark or physical-device performance claim is made. Their application request bodies were **290–1,152 bytes**. Continuity drift occurred far below a context-size limit, so increasing context capacity alone is not an established fix.

This is one selected English trajectory from a small quantised model. The fictional inputs already form a related route/lamp/letter sequence and use explicit named-detail selections, which helps continuity. The result should not be generalised into a ranking of all models or a claim about arbitrary real diaries. Hindi/Hinglish, translations, audio, larger books, real writers and hosted generation were not tested.

## Verification and changes

- No application source, production prompt, provider adapter, dependency, account boundary or spending permission changed for this evaluation. The earlier [combined build and profile/browser evidence](Beta-continuity.md) identifies the unchanged JAR used here.
- Updated `tools/evaluate-long-book.py` to checkpoint completed fictional outputs, expose only safe application error codes, and permit **explicit** resumption without rewriting completed chapters or hiding failure counts. Resume rejects mismatched/nonfiction inputs and changed model digests. All **6 Python guard/workflow tests passed**; syntax and whitespace checks passed.
- Added `tools/render-book-evaluation.py`, which escapes text into a standalone reader. A synthetic escaping check verified that script-like input stays inert and no external resource is embedded. Actual Chromium checks verify the ten exact scene/original pairs, normal widths and CSS zoom; [reader evidence](Qwen-ten-day/reader-verification.json). Screenshots contain this fictional experiment only.
- Operational logs contain no fictional excerpts or generated scene markers in the scoped checks. The saved story/report artifacts are the explicitly requested fictional evaluation, not raw upstream envelope logs. The application processed content transiently; no personal diary endpoint or server content store was added.
- **Zero paid requests and zero Sarvam credits.** No paid key was read, no paid provider was instantiated for the local profile, and no transcription, translation or narration request was made. Existing workspaces and the separate live ledger were untouched.

## What to do next

First improve **event grounding**: the current entry's actual action and negation must survive into the scene and recap. Recalling Blue Door is insufficient when “sent the letter” is changed into “still holding the letter.” Test that as a semantic acceptance criterion, rather than treating JSON success as success.

Then improve **functional continuity**: retain active goals, object states and relations such as “Bell Tower is the next marked stop” and “the corrected letter has/has not been sent.” A fact that only describes a tower's atmosphere consumes a slot without supporting later references. A reviewed arc summary or a small recent-chapter window could help preserve plot state; the existing three-fact contract must be deliberately extended and tested before adopting that design.

Finally compare a stronger local candidate on the **same inputs, prompt and context policy**, ideally with a blind human reading. Separately compare memory policies with a fixed model. This separates model limitations from information the application omitted or selected poorly. No second model or memory redesign was implemented in this task.

## Reproduction

With the existing Ollama service running, the installation used:

```sh
curl --silent --show-error --no-buffer http://127.0.0.1:11434/api/pull \
  --header 'Content-Type: application/json' \
  --data '{"model":"qwen3:8b","stream":true}'
```

Run the packaged local application without provider credentials, using an isolated account directory:

```sh
mkdir -p runtime/qwen-ten-day/accounts
cp server/build/libs/twisted-diary.jar runtime/qwen-ten-day/application.jar
/usr/bin/env -i PATH=/usr/bin:/bin:/opt/homebrew/bin \
  /opt/homebrew/opt/openjdk@21/bin/java -jar runtime/qwen-ten-day/application.jar \
  --spring.profiles.active=local --server.address=127.0.0.1 --server.port=18842 \
  --twisted-diary.ollama.base-url=http://127.0.0.1:11434 \
  --twisted-diary.accounts.database-base="$PWD/runtime/qwen-ten-day/accounts/accounts"

# From another terminal; a fresh run produces new model output:
python3 tools/evaluate-long-book.py --entries 10 --report runtime/qwen-ten-day/new-run.json
# Only after inspecting an incomplete result, explicitly resume it into a new file:
python3 tools/evaluate-long-book.py --entries 10 --resume runtime/qwen-ten-day/new-run.json \
  --report runtime/qwen-ten-day/resumed-run.json
python3 tools/render-book-evaluation.py docs/progress/Qwen-ten-day/reviewed-book.json \
  docs/progress/Qwen-ten-day/The-City-of-Dusk-Doors.html
python3 tools/evaluate-long-book.test.py
git diff --check
```

The exact inspected output is retained in the linked artifacts; rerunning generation is not a promise of identical prose. No commit, push or deployment was performed. Suggested commit: `test: evaluate ten fictional diary entries with real local qwen3`.

**Subsequent owner-authorised comparison.** The owner requested stronger installed candidates. [The later comparison](Local-model-comparison.md) adds explicit approved local model selection, completes separate Muse/Qwen 3.8 books and records controlled Nemotron/GPT-OSS probes. It leaves the historical 8B output and findings above unchanged.
