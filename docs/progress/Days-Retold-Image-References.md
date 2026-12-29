# Days Retold — image reference report

Completed 26 December 2026 UTC. Scope: documentation and generated design references only; no implementation phase advanced.

Follow-up: the [Today action hierarchy revision](Days-Retold-Today-Actions.md) updates the saved-entry reference and UI brief. Counts and observations below describe the initial reference generation; the current inventory and static verification include that later revision.

## Result

Created **20 page and state reference sheets** and **three standalone illustrations**, all using **Days Retold** and **Your days, another way.** The selected PNGs total 52,429,187 bytes, about 50 MiB. Eight earlier iterations are retained separately as inputs to recorded edits.

- [Visual gallery](../design/days-retold/index.html): local search, filtering, image enlargement and keyboard browsing.
- [Complete page index](../design/days-retold/README.md): routes, surfaces and asset links.
- [Generation prompts](../design/days-retold/generation-prompts.json): exact initial and edit prompts, selected outputs and edit inputs.
- [Surface briefs](../design/days-retold/reference-set.json): common art direction and all requested surfaces.
- [Image inventory](../design/days-retold/image-inventory.json): selected dimensions, byte counts and SHA-256 hashes.
- [Browser review](../design/days-retold/gallery-review.json) and [static verification](../design/days-retold/static-verification.json).

Coverage includes every current application route (`/`, `/today`, `/diary`, `/book`, `/sample`, `/operator`) and the missing-page view. Additional sheets cover setup, saving, recording consent, transcript insertion, both story styles, outgoing context review, Hindi reading, local translation editing, memory approval, accepted chapter reading, correction/deletion, workspace reset and listening/recovery states. Most pair desktop and phone views; state boards show several phone panels together.

The Blue Door is the reusable fantasy header illustration. The kite city and waiting book are optional visual references. They introduce no runtime generation, additional world, or application feature.

## Sources and naming

Read the plan, architecture, UI brief, phase prompts, repository instructions and earlier visual concept, then mapped them to the current React routes and components. The earlier concept uses the internal codename; this request and repository instructions establish Days Retold as the public name. New visual branding follows that instruction. Existing source-document filenames, the earlier concept and prior user work are preserved.

Used the **built-in image_gen tool**, with 23 initial generations and eight targeted edits. No CLI fallback or API key was used. Edits corrected recording-panel scope, active navigation, unchanged chapter prose, sample navigation and explicit deletion impact; the [iteration note](../design/days-retold/iterations/README.md) records those corrections.

All displayed entries and scenes are fictional examples. This task invoked no Sarvam API, created no paid app client and read no real provider key. It did not run, deploy, publish, push or modify the application.

## Verification

Observed checks:

- Visually inspected every selected illustration and page sheet, including the edited variants.
- Rebuilt the gallery and checked selected PNG signatures, chunk checksums, dimensions and hashes. Additional validation checked all 31 PNG files, including eight archived iterations.
- Checked all local HTML asset/link targets and Markdown references, all generation-step files and JSON records; checked the inline JavaScript syntax with Node.
- Opened the gallery in the in-app browser through a loopback-only Python server. Verified 23 total references, 20 page references and three illustrations; the page search `audio` returns one result and an unmatched search returns zero with an empty-state message.
- Opened the Blue Door image, advanced to the kite city with the right arrow, and closed the viewer with Escape.
- Inspected the **gallery**, not the application, at emulated 390 × 844 and 1440 × 1000 viewports. Measured document widths 375 and 1425 respectively, with no horizontal overflow. Browser screenshots and accessibility states were observed in the conversation, not saved as application screenshots.
- Reset the temporary viewport and closed the verification tab. Stopped the local preview server. Added an inline empty favicon after the browser requested an unconfigured favicon; the final HTML and link checks cover that declaration.

Commands used from the repository root:

```sh
python3 docs/design/days-retold/build-gallery.py
python3 -m http.server 8779 --bind 127.0.0.1 --directory docs/design/days-retold
node --check /private/tmp/days-retold-gallery-check.js
node --version
git status --short --untracked-files=normal
```

The temporary JavaScript file contains the gallery's extracted inline script. Final inline Python verification used `HTMLParser`, `pathlib`, `json`, the builder's PNG inspector and relative Markdown links; results are saved in `static-verification.json`.

Versions observed: **Python 3.15.2**, **Node v26.12.1**, ChatGPT in-app browser. The image tool did not expose a model version. No dependency changes were made.

## Limits and readiness

Every app page and listening state shown is a **simulated design concept**, not observed application behavior. Rasterized copy, icons, decorative rules and optional layout variants remain visual guidance. The product documents continue to own behavior and final copy, and functional text and controls must remain real HTML.

JUnit/MockMvc, frontend type checks/Vitest, production frontend/combined builds, packaged JAR checks, health/capabilities, deep links and profile/access tests were **not rerun** for this documentation-only task. Physical devices, app breakpoints, screen-reader behavior, 200% zoom, local models, deployment, microphone behavior and audio quality remain untested here. This report makes no new claim about those existing checks.

The reference library is ready for review and a later authorised UI implementation. Reuse the bundled Blue Door illustration across fantasy chapters and verify the implemented interface through the existing phase process when application changes are authorised.
