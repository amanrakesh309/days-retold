# Days Retold · final demo publication

The owner authorised uploading the final conversational-narration video, adding its public link to the README, and committing/pushing the documentation to `main` on **29 December 2026**.

- [Public demo release](https://github.com/amanrakesh309/days-retold/releases/tag/demo-2026-12-29)
- [Final video — MP4](https://github.com/amanrakesh309/days-retold/releases/download/demo-2026-12-29/Days-Retold-Final-Demo-Natural-Voice.mp4)
- [English captions — SRT](https://github.com/amanrakesh309/days-retold/releases/download/demo-2026-12-29/Days-Retold-Final-Demo-Natural-Voice.srt)

GitHub published the release at **2026-12-29 18:15:45 UTC / 23:45:45 IST**. Only the final MP4 and SRT were uploaded manually. GitHub also supplies its standard source archives. Hosting the recording as a release asset keeps its bytes outside the Git source history.

## Artifact and provenance

The MP4 is **2:00 / 1920 × 1080 / 30 fps**, **5,235,221 bytes / 4.99 MiB**, SHA-256 `b961025cc7c7f6d776878b2b6a0738ec90c7f43a83c870a0217ffc2ca3300247`. The SRT is **2,099 bytes**, SHA-256 `ed541b8b75ba9d2a1f42c6495129507db38ec89fd1f635ec16922f5c4955acd9`.

The release tag identifies filmed application source `2f6f6bd545c1e3da870c68b12cbd16c4ddb5da52`. Its verified JAR is SHA-256 `692ab2f33fc417ec7130be124de74e0478639cab7078457797a9e0a8005831aa`. This publication changes documentation, not application behaviour. The [capture report](Final-Demo.md) and [narration revision](Final-Demo-Narration.md) describe the actual fictional workflow and review limits.

The demo and release notes identify the Sarvam 105B story as an earlier genuine saved result replayed offline through the fixture contract. Conversational AI voiceover comes from Sound and is separate from the app's Sarvam narration. No new Sarvam request, key access, spending grant or credit use occurred during publication. Credentials, private narration references, databases and generated local media remain ignored.

## Observed checks

The release page opened in the in-app browser while **signed out of GitHub**, with the title, final MP4/SRT links, source commit and saved-replay disclosure visible. Separate anonymous HTTPS requests downloaded both public assets with HTTP **200**. Each size and SHA-256 matched the final local file and GitHub's uploaded-asset digest. No GitHub token or authenticated cookie was supplied to these download checks.

The recording's earlier full decode, 3,600-frame count, caption text/timing and audio level checks remain in the narration record. Public availability and exact byte identity were checked here; a complete audible review of the hosted/downloaded movie was not observed. The assistant session cannot audition pronunciation.

The README now links the public recording, captions, release and filmed source. Its stale pending-video statements were removed. Final readiness retains the unverified Checkpoint 5 and final-submission receipt. The final form remains separate from publishing the recording and source.

Only the selected README/demo notes and sanitized JSON evidence are included in this documentation change. Concurrent deployment drafts are preserved outside its scope. Application builds were not repeated for these text-only updates; links, shell syntax, credential patterns, the unchanged first-party JAR and outgoing `main` text history were checked instead. These are scoped hygiene checks, not a complete security certification.

Publication tooling: **GitHub CLI 2.106.1**, **Git 2.54.0 (Apple Git-157)** and system **curl 8.7.1**. Read-only release and whitespace checks:

```sh
gh release view demo-2026-12-29 --repo amanrakesh309/days-retold --json tagName,isDraft,url,targetCommitish,assets
git diff --check
```

[Publication and hygiene evidence](Final-Demo/publication-verification.json) records the exact checked URLs, hashes and scope. No public application deployment or final form submission is claimed.
