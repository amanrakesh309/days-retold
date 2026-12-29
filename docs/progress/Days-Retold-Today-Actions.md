# Days Retold — Today action hierarchy

28 December 2026 UTC. Documentation and image-reference revision requested by the writer.

Updated the saved-entry Today view so **Done** is the single primary action. **New entry** and **Twist this** are secondary outlined actions, on both the desktop and phone reference. The writing-state **Save entry** action and explicit story review remain documented separately.

- [Selected Today reference](../design/days-retold/pages/04-Days-Retold-Today-Saved-v2.png).
- [UI brief](../Twisted-Diary-UI.md), updated to record this hierarchy.
- [Reference gallery](../design/days-retold/index.html) and [index](../design/days-retold/README.md), rebuilt to select the revised image.
- [Exact edit prompt](../design/days-retold/generation-prompts.json), under `04-today-saved`.
- [Current image inventory](../design/days-retold/image-inventory.json) and [static verification](../design/days-retold/static-verification.json).

Used the **built-in image_gen** tool to edit the existing fictional reference. Inspected the result and confirmed a filled Done button, outlined New entry and Twist this actions, the same fictional original, Days Retold branding and Today navigation in both views. Preserved the earlier image under `iterations/` and retained its original prompt.

Verification commands from the repository root:

```sh
python3 docs/design/days-retold/build-gallery.py
node --check /private/tmp/days-retold-gallery-check.js
git diff --check -- docs/Twisted-Diary-UI.md docs/design docs/progress/Days-Retold-Today-Actions.md
```

Inline Python checks validated all PNGs, local HTML/Markdown targets, selected files and generation-step inputs. The library still contains 20 page/state sheets and three illustrations; it now retains nine earlier iterations and 32 generation steps. Python, Node and timestamps are recorded in `static-verification.json`.

Observed: generated-image inspection, file integrity and reference consistency. Simulated: the desktop and phone layouts in the image. Not rerun: gallery browser interactions, application tests/builds, packaged JAR checks, physical-device, model or audio verification. The previous gallery browser review remains historical and is labelled accordingly. This revision changes no application code, invokes no Sarvam service and reads no real provider key.

The image and presentation brief are ready for a later authorised implementation. Existing user changes outside these documentation files were preserved.
