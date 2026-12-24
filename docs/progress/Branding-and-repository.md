# Days Retold · Public name and repository

The owner selected **Days Retold** with the tagline **Your days, another way.** on 25 December 2026 IST and authorised a public GitHub repository with the reviewed P0 source.

Repository: [amanrakesh309/days-retold](https://github.com/amanrakesh309/days-retold).

## Changes

- Updated the application masthead, accessible home label, footer, HTML title/description and public README.
- Documented the public name in `AGENTS.md`. Kept the internal Twisted Diary codename in Java packages, artifact names, local directory and approved document filenames.
- Made README setup commands relative to the public checkout rather than a personal home directory.
- Removed personal account-balance figures from the plan and architecture without changing any project spending limits. The original handoff remains outside the repository in Downloads.
- Reviewed candidate source for private data and high-confidence credentials; found none. Did not read real keys or credential stores.
- Excluded local cloud/SSH/Codex configuration directories, caches, build outputs, recordings, databases and browser binaries from Git.
- Kept the original P0 PNGs as explicitly historical evidence. Removed two supplementary JPEG exports whose geometry differed from the canonical captures.
- Allowed the screenshot tool to take a report directory argument and captured new Days Retold evidence without overwriting P0 snapshots.

## Verification

`./gradlew check bootJar --console=plain` passed: backend JUnit/MockMvc 16 tests, frontend Vitest 8 tests, TypeScript checks, one provider stub test and production packaging. `npm run test:e2e` against the rebuilt JAR passed all four tests, including zero API/external requests or storage changes during sample navigation and responsive route checks. The packaged health endpoint returns `UP`.

The rebuilt, running JAR SHA-256 is `c07ddc8115d32856f055192d5f5b71d5efba4e50f5082905d74d94288fd595e7`. The historical P0 report retains the earlier pre-branding artifact hash.

Captured and inspected all six new PNGs at 390 × 844, 768 × 1024 and 1440 × 900. The new name fits all mastheads, page titles are Days Retold, and no clipping or horizontal overflow was observed. Captures use viewport emulation and do not establish physical-device verification.

| Viewport | Today | Sample reader |
| --- | --- | --- |
| Mobile | [mobile-today.png](branding/screenshots/mobile-today.png) | [mobile-sample.png](branding/screenshots/mobile-sample.png) |
| Tablet | [tablet-today.png](branding/screenshots/tablet-today.png) | [tablet-sample.png](branding/screenshots/tablet-sample.png) |
| Desktop | [desktop-today.png](branding/screenshots/desktop-today.png) | [desktop-sample.png](branding/screenshots/desktop-sample.png) |

Capture command: `PLAYWRIGHT_BROWSERS_PATH="$PWD/web/.browsers" node tools/capture-p0.mjs docs/progress/branding`. Metadata: [browser-capture.json](branding/browser-capture.json).

No product behaviour, provider integration or phase scope changed. P1 has not started. Sarvam traffic and credits remain zero. No hosted application deployment or hackathon form submission was performed. Official repository requirements and the uninspected Discord submission gap are recorded in [Repository-rules.md](Repository-rules.md).
