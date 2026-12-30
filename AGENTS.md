# Days Retold

Public product name: **Days Retold**. Tagline: **Your days, another way.** Use this name in the interface, page metadata and public README. **Twisted Diary** remains the internal codename; preserve existing Java packages, artifact names, local directory and approved document filenames unless a technical change requires otherwise.

Turn an everyday memory into a continuing fantasy or a voluntary dry comedy, while preserving the writer's original words and control of their book.

## Source of truth

Read `docs/Twisted-Diary-Plan.md`, `docs/Twisted-Diary-Architecture.md`, `docs/Twisted-Diary-UI.md` and `docs/Twisted-Diary-Codex-Prompts.md` before implementation. The plan owns behaviour and acceptance criteria; architecture owns boundaries and contracts; UI owns presentation; prompts own phase order. Inspect `docs/design/Twisted-Diary-Concept.png` for visual direction. Report material conflicts. Implement only the authorised phase; local diary persistence belongs to P1, story generation to P2, and paid adapters/access controls to P4.

## Boundaries

- Java 21, Spring Boot 4.2, Gradle wrapper 9.x; React, TypeScript, Vite, Dexie. Verify exact dependency compatibility.
- One repository and one packaged Spring MVC application. Bundle React in the JAR. Known frontend routes get the shell; API/authentication errors get safe JSON.
- Browser-owned originals, drafts, takes, chapters and audio. No diary CRUD or content persistence on the server. The separately authorised writer-account extension stores identity metadata and password hashes in its own H2 file; the live spending ledger remains separate. Writer registration or Google sign-in must never confer operator access or create a paid allowance. The owner-authorised hosted transcription grant may separately admit signed-in writers to Saaras only, with its durable shared cap; all other paid operations retain their existing access rules.
- Keep UI separate from domain and API code. Four server interfaces: StoryGenerator, Transcriber, Translator and Narrator. No automatic provider fallback.
- Local writes go through the Dexie repository. Keep staged drafts separate from committed originals; compare both original and draft revisions before writing. Reset only the selected profile/purpose workspace, rotate its ID, and reject late writes to removed IDs. Preserve the other workspace even when storage fails.
- `mock` is default; `local` prepares loopback-only Ollama (`qwen3:8b` by default, or an explicitly configured owner-authorised model from `contracts/local-story-models.json`); `sarvam` fails closed for paid work. No model fallback. Reject conflicting and unknown profiles and unapproved local models. Expose only verified voices.

## Privacy and zero credits

P0–P6 must use ZERO Sarvam credits. Do not read real API keys, invoke paid APIs, create paid clients in mock/local, or let environment variables alone enable live work. Use fictional fixtures and loopback HTTP stubs. Bulbul v4 Pro remains disabled. Never log diary text, generated prose, recordings, credentials or raw provider responses. Do not include real diaries in fixtures, reports or screenshots. Public samples are labelled and independent of personal data. Missing matching audio means unavailable, never unrelated playback.

No publishing, pushing, public deployment, submission, messaging others or paid traffic without explicit authorisation. Local implementation and verification are authorised.

## Completion

Run relevant JUnit/MockMvc, frontend type checks/Vitest, production frontend and combined builds. Exercise the packaged JAR, health/capabilities, deep links, unknown APIs, profile conflicts, missing live config and zero paid-client/request creation. Inspect actual browser layouts at the phase's required sizes and capture fictional screenshots. Distinguish observed, simulated and untested checks. Preserve prior user work. Fix routine failures, rerun affected checks, and write a phase report under `docs/progress/` with commands, versions, evidence, limits and next-phase readiness. Never claim unobserved device, model, deployment or audio verification.
