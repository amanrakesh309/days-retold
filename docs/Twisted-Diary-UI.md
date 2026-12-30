# Twisted Diary · Interface design

**Sarvam continuity review · owner authorised 31 December 2026 IST.** The fantasy request settings show “Last accepted scene ending”, an exact bounded excerpt and “Leave scene ending out”. It follows the same privacy omission rules as the recap and recent openings. This context remains visible before generation; accepted prose and originals are unchanged.

**Sarvam comparison reading artifacts · owner authorised 31 December 2026 IST.** Show the ten fictional inputs beside exact Sarvam output and provide a Muse comparison with labelled model names and assistant editorial notes. Distinguish real paid inference from simulated acceptance, display truthful paid-call counts, and preserve all prose. The artifact itself makes no provider request. Existing app navigation, personal writing and account access remain unchanged.

**Muse continuity review · owner authorised 31 December 2026 IST.** Explain Recap as current story state, show up to three accepted opening excerpts and recently resolved questions under Story settings, and allow either group to be left out. Omitting any approved name/detail also clears these fields. In memory review, show the previous unfinished question and a reversible “Resolve previous thread” checkbox; show the resulting closed-question history in complete memory and Book memory. Acceptance remains explicit. The new local Muse reading artifact must retain exact model prose and label simulated acceptance and assistant editorial review; inspect actual narrow and wide browser layouts.

**Local model comparison · owner authorised 31 December 2026 IST.** Keep the existing story review and reader. Local model selection is explicit server configuration, with the selected identity validated against capabilities and saved on the take. Do not introduce a public model picker or expose configuration controls in the writer's flow. Comparison books use separate labelled fictional reading artifacts; the sample and personal writing remain independent.

**Beta navigation follow-up · owner authorised 30 December 2026.** Show Share feedback with a speech-bubble icon and a Beta label directly below the five destinations in the desktop sidebar. At tablet/phone widths put it on a separate full-width navigation row so the five existing targets keep their space. Retain the public feedback page, Settings/account and public links. In every accepted fantasy reader, including the sample and My Book, show View original diary entry immediately after the prose. Use the exact source ID and current workspace, align Diary to its date, and focus the saved-entry heading. Keep Back to my book/contents and previous/next chapter controls. The link discloses no original words in My Book and triggers no processing.

**Feedback extension · owner authorised 30 December 2026.** Add a warm-paper public `/feedback` page with the current faded lakeside artwork. Ask “What did you like?”, “What didn’t work for you?” and “What should we improve?”; any one nonblank answer is sufficient, with 600 characters per field. Label the primary action **Open email draft**, the fallback **Copy feedback**, and explain review/send in the person's email app. Show the existing public contact, only include typed feedback, and retain entered text on clipboard failure. Distinguish prepared/copied from sent. Keep visible focus, empty-input feedback, safe leaving behaviour and responsive layouts. Link from Settings, the account menu, landing and sign-in/registration; retain the privacy link and account methods.

**Hosted repair · 30 December 2026 IST.** Keep speech language, transcript format and after-stop controls in the recording-options panel beside Record; omit their duplicates from Settings. Mount the panel outside the animated notebook so its viewport positioning and focus remain reliable. Give the desktop Diary week at least 308px inside its padding so all seven 44px day targets fit. Show recording unavailability visibly. Before a live-profile update can open a fresh personal page, offer an explicit local move of that same writer's earlier demo diary or a separate new diary; no content is automatically sent or merged.

**Bulbul v4 Pro revision · Mobile first · 24 December 2026**

The same moment has two spaces. The writer sees their own sentence in a quiet paper diary. Opening fantasy reveals a full-width twilight illustration and a typeset story. Going back always brings the writer home to the same entry.

## 1 · The two pages

| | Today | Fantasy preview |
|---|---|---|
| First thing the eye finds | “What stayed with you today?” | The illuminated Blue Door |
| Page | Warm paper, date, hairline with a small diamond, generous writing space | Deep blue sky, ink-wash edge, parchment reading area, chapter ornament |
| Text | “I finally let someone hear the story I wrote.” | “The Architect slipped a story under the Blue Door. Halfway down the stairs, a knock came from the other side. Then another.” |
| Primary action | **Save** while writing; saved page offers Edit | Add to my book |
| Secondary action | **Record** while writing; **New entry** and **Twist this** after saving | Listen and choose a voice |
| Navigation | Today, Diary, My Book | Back to diary, Preview marker |

These are two states of one journey. Typing autosaves a recoverable draft. **Save** is the single explicit action that commits the original and opens its saved diary page with Edit. There is no second Done action. A two-step Draft → In Diary indicator reflects actual persistence. **New entry** and **Twist this** are quieter secondary actions. Choosing **Twist this** opens the outgoing-material review; **Create story** is a separate choice before seeing the second page. Ordinary writing never opens the reader by itself.

## 2 · Journey and decisions

```mermaid
flowchart TD
    A["Start"] --> B["Start my diary"]
    A --> C["Try a sample"]
    B --> D["Choose a world or skip"]
    D --> E["Today"]
    E --> F["Saved entry"]
    F --> G["Review excerpt and style"]
    G --> H["Fantasy preview"]
    G --> I["Dry comedy"]
    H --> J["Review book memory"]
    J --> K["My Book"]
    H --> F
    I --> F
    C --> L["Prepared book and saved audio"]
```

| Surface | Content and interactions | Exit and persistence |
|---|---|---|
| Welcome | Small open-book mark, the promise in one sentence, **Start my diary** and **Try a sample**. Explain local storage and cloud sharing in plain language | Sample opens a labelled, separate copy. Personal setup waits until requested |
| First page | “What kind of world would you like your story to unfold in?” One short field. Example “A floating city where letters travel by kite.” Show the proposed default beside **Skip and start writing** | **Use my world** saves locally. Blank or Skip chooses The City of Doors. Never generate a chapter here |
| Today | Date from the device, a single prompt, an editable ruled page and a Record/options split control. Saved dates appear as tabs on the right. Previous/Next browse existing pages only, and Next is disabled on the last page. New entry is the explicit creation action beside Edit and Twist/Retwist at the saved-page heading; omit Entry 1/Entry 2 shortcuts and show only the front arcs of its rings. No last-chapter note appears on the writing page | **Save** commits locally and opens the same saved page with Edit; New entry and Twist this remain secondary. Draft autosave never commits an original. Recording options use an out-of-flow panel, with the notebook frame remaining consistent in size. No AI action on save |
| Recording | Replace the Record row with elapsed time, a 30-second limit, Stop and Cancel. After Stop, explain where the clip goes and offer **Transcribe** or **Discard** | Show an editable transcript. Let the writer insert it into existing text. Never silently overwrite typed words |
| Diary | A Monday–Sunday strip with Previous/Next week controls replaces the static Diary heading in the index. Selecting a day lists all of its committed entries; selecting a row opens that original. Previous/Next entry controls stay within that date and share the bottom footer with the chapter CTA. Keep the entry index on the left and the actual original on the right from 850px desktop widths; smaller screens may stack. Show Retwist when a saved retelling exists for the current original revision. Empty dates stay empty, and direct entry links align the selected week. Group Edit, Twist this and Delete beside the saved-entry heading. A secondary + control opens today’s writing page. Put the primary chapter action at the bottom right, after the original and saved retellings. Keep chapter guidance in an adjacent info button that supports hover, keyboard focus and tap | Choosing a take opens its saved version. Return to the previous date and scroll position |
| Story review | Editable excerpt copied from the entry. Single-choice controls for Epic fantasy or Dry comedy and English or Hindi. Preview the actual destination and fields | Fantasy shows the world and a removable continuity section. Comedy clears that section from the request. **Create story** starts one operation |
| Fantasy preview | Illustrated opening, Back to diary, Preview, title, scene and narration row. Offer translation and **What the book will remember** beneath the text | **Add to my book** opens a concise memory review. **Confirm chapter** saves locally. **Back** preserves the preview without changing the book |
| Dry comedy | Use the paper reader with a smaller typographic flourish, understated title and audio. Retain the same passage on narrator change | Offer the other style from the reviewed excerpt. Keep comedy out of the book |
| My Book | Book title and alias once accepted, chapter list in acceptance order, small recap, previous and next chapter controls. Show approved history only | A saved chapter has its number instead of Preview. Quiet empty state “Your first chapter can begin with any entry.” with **Open Diary** |
| Edit or remove | Show the affected entry date, dependent chapter count and exactly which content survives. Recalculate if another tab has changed the book | Explicit confirmation and an equally easy Cancel. On rollbacks retain the world. Full clear explains that setup will return |

In the public sample, show **Sample · saved scenes and audio** throughout. A preview of a sample feature must never imply that a visitor’s own words were transcribed or narrated. Public visitors can write locally. When live services are unavailable, replace the paid action with a clear explanation and a route to the sample.

Fantasy review also offers **Keep a named detail in this story**, initially off. Selecting it reveals **Name to keep** (80 characters) and **Detail kind** (Person, Place or Object). Explain that the exact name must be in the reviewed excerpt or an included approved detail; the returned fact still needs review. Show the name/kind in the exact outgoing fields, never fill a name automatically or restore an old requirement without review, and omit this choice from comedy. A result that misses the requirement shows an actionable error and leaves the previous preview available. These controls never start generation or accept memory by themselves.

Associate kind-specific help with both the name and kind controls: Place asks for a physical location in the fantasy scene and a fact grounded there; Person asks for a character; Object asks for a tangible item. State that the model can miss the intended meaning, so the writer reviews the scene and proposed fact before adding the chapter. This help changes no outgoing field and creates no memory.

### Reader detail · Listen to this scene

Keep playback inside the paper reader, immediately below the last sentence and above translation and memory review. The chapter title, prose and **Add to my book** remain available while audio loads. On mobile, keep controls in the document flow so they never cover the story. On desktop keep them aligned with the text column.

| Row | Example on a phone | Interaction |
|---|---|---|
| Story | *The Blue Door... it knocked back.* | Clean text only. The reader never displays spoken markup or model JSON |
| Narrator | **Narrator · Rustom** ▾ | Open a small labelled choice sheet. Mark the current option and saved recordings. Selecting an option costs nothing |
| Delivery | **Directed** / Plain | Show only when this version has valid cues and the model supports them. Directed is the default for eligible stories |
| Player | **Listen** · 2 parts | State that new audio sends the displayed passage in parts to Sarvam. Use **Replay** for a complete local copy |
| Source | Bulbul v4 Pro · Saved on this device | Derive the label from actual audio metadata. Identify Flash and sample audio explicitly |

**Choosing a voice.** Offer up to two verified voices for the current language. Use a human name and a short description based on an actual audition. Remember the choice separately for fantasy and comedy. Never start generation from a selection. When changing language, stop playback and show the matching voice list. A translation starts with plain delivery. Returning to the original restores its previous choice.

**Listening states**

| State | Visible copy and controls | Required behaviour |
|---|---|---|
| Preparing | “Preparing part 2 of 3…” · **Cancel** | Announce each part once in a polite live region. Keep reading and chapter actions available |
| Ready | **Play** | Use when a second tap is required. No extra request |
| Playing | **Pause** · Part 1 of 3 | Resume from the same point. On completion offer **Replay** |
| Partial failure | “Part 2 didn’t finish. Part 1 is saved.” · **Retry missing audio** | Explain that missing parts may cost credits. For uncertain charges, wait for operator review |
| Cancelled | “Audio stopped. Your story is here.” | Keep completed parts. Ignore any late audio and never auto-resume |
| Warning | “Some voice directions were adjusted.” | Use only for an adjustment. For incomplete checks say “Audio quality checks were incomplete.” Keep valid audio playable |
| Pro unavailable | “This voice is unavailable.” | Offer saved audio or reading. Show a verified Flash alternative by name only when configured. Never switch silently |
| Too long | “This passage can’t be voiced in this form.” | Offer a valid plain version where possible. Keep every written word |

**Demo without a new screen.** In the fictional sample, use the same player to compare Plain then Directed with one narrator, then switch narrator while Directed remains selected. Only show combinations that have matching saved clips. Identify the source as recorded and keep the sample offline. Put technical details and feedback in the evaluation notes, outside the diary.

**Accessibility and review.** Keep the primary control at least 44 × 44 CSS pixels. Wrap the secondary row at 320 px. Use labelled radio groups for narrator and delivery, restore focus when the sheet closes and keep keyboard focus stable when parts change. Test cancellation, a switch during preparation, reload after partial failure and full cached replay offline. Verify no cue is visible, copied into the story or announced by a screen reader.

## 3 · Visual system

| Role | Starting value | Application |
|---|---|---|
| Paper and ink | `#FFF8EA` and `#2A221D` | The default canvas and body copy |
| Rust | `#8A3D22` | Date, active tab and focus detail |
| Forest | `#293D2C` | Save entry, paired with ivory |
| Midnight | `#152843` | Reader controls and chapter confirmation |
| Brass | `#AB6A2E` | Decorative ornament and rule only |
| Title | Georgia with a local serif fallback, 32–38 px on phones | Two lines are fine. Avoid forced line breaks |
| Body | Readable serif at 18–20 px, 1.55–1.7 line height | Keep the story text selectable. Use a tested Devanagari fallback such as Noto Serif Devanagari and allow extra line height |
| Controls | System sans or sturdy book serif, 16 px minimum | Visible labels, keyboard focus, 44 px minimum interactive area |

Use the handwritten treatment from the concept only for a short illustrative sample. Use readable, editable text in the real diary. Rules should recede or disappear when they clash with Hindi marks, line wrapping or text zoom. The full UI must remain usable without the illustration. Use a reusable twilight header with a dark backing for the top controls. No runtime image requests, autoplay, counters, streaks or reward messages.

**Phone.** Design around 390 px with 20–24 px gutters. Verify 320 px and 430 px. Put the writing controls above the three labelled destinations. Keep the active line visible with the keyboard open. In the reader, the illustration occupies about the upper third of the first viewport. Allow normal scrolling on shorter screens. Avoid fixed buttons covering the passage.

**Desktop.** Centre the writing page within a 680–760 px column. In Diary, pair a narrow date list with the open entry when space allows. Keep reading lines near 60–70 characters and the illustration aligned with the page. Navigation stays in the same order at every width.

**Transition.** The date rule can fade into the horizon of the illustration in about 200 ms. Return focus to the originating control. Respect reduced motion with an immediate transition. Show the passage as soon as it is ready, independent of artwork or narration.

## 4 · Conditions the mockup cannot show

| State | What the writer sees | What remains possible |
|---|---|---|
| Mic denied | “The microphone is unavailable. You can still write here.” | Type and save |
| Local save failed | “This entry hasn’t been saved. Your words are still here.” | Keep the editor open, copy or retry |
| Generating | “Writing your scene…” with Cancel | Keep the original and last good scene |
| AI unavailable | “Your entry is saved. You can try the story again later.” | Read saved content or return to Diary |
| Context changed | “Your book has a newer chapter. Review the details before adding this one.” | Read or refresh the preview |
| Audio loading or failed | Follow the listening states above | Read the text and access approved history |
| Language switched | Show the selected language and provide **Show original story** | Keep chapter number and story identity unchanged |
| Destructive edit | “This edit will remove chapters 2 and 3. Your later diary entries will stay.” | Cancel or confirm the specific change |

**Review standard.** Test keyboard and screen-reader labels, text at 200% zoom, Hindi vowel marks, long names, double taps, reduced motion, safe areas, back navigation, shared-browser disclosure and the transition from a labelled sample to a fresh diary. A visual concept does not establish that these checks pass.

[Sarvam Bulbul v4 Pro beta guide](https://sarvam-preview-01a2a6dd-b898-7320-b77f-85dbd2eaa570.docs.buildwithfern.com/api/api-guides-tutorials/text-to-speech/bulbul-v4-pro) · Preview reviewed 24 December 2026. Recheck access, speaker availability and billing at kickoff.


## Writer sign-in extension · owner authorised 29 December 2026

Add warm-paper `/login` and `/register` pages using the existing Days Retold masthead, typography, controls and responsive spacing. Sign-in offers username/password and Continue with Google. Registration offers username, display name, password and confirmation. Show password-manager autocomplete, visible field labels, accessible errors and busy states. Keep the Google option honestly unavailable until configured. Never ask for a provider API key in this UI.

The owner-authorised public Google setup adds `/privacy`, accessible from sign-in, registration and the public landing page. Reuse the warm-paper account layout and disclose account identity, local diary storage, chosen provider processing, essential sessions, hosting and account-removal contact. The page stays public during an authentication outage and must not create or open a personal diary.

Personal Home/Today/Diary/All files/My Book/Settings require writer sign-in. Preserve a safe relative return route; keep the fictional sample public and labelled. The account menu identifies the writer and offers sign-out; operator processing access is a separately labelled action. Signing in never starts a waiting AI operation.

Owner clarification after live Google testing: ordinary writer sign-in must not show a second operator sign-in in the account menu or guide. Show **Manage processing access** only when the server already confirms an operator session. Keep `/operator` as the owner's direct setup route and retain all server spending/access controls; writer registration or Google sign-in never grants that role.

Retain earlier local diaries. Any transfer to a new account needs explicit confirmation and an empty target; never merge or overwrite another account's book. Explain that accounts identify the writer while writing remains on this browser/device, without claiming sync or an encrypted vault. Verify sign-in, validation, unavailable Google, loading/failure, account switch and sign-out at 320, 390, 430, 768 and 1440 CSS pixels and 200% zoom using fictional accounts only.

## Supplied illustration and account-page polish · owner authorised 30 December 2026

Use the owner's supplied botanical, lakeside-tree and misty-hill artwork as faint, bundled background accents in the open areas of Home, Today, Diary, All files, My Book and Settings. Keep fields, original writing and reading surfaces clear. Backgrounds carry no controls or meaningful labels, do not intercept input, and disappear in forced-colour mode. Keep accepted-chapter artwork independent. Sign-in and registration share one warm-paper card, a clear Google action, labelled username/password fields, visible status/error feedback and the public privacy link. Preserve their existing account, return-route, validation and session behaviour. Check the actual layouts at the writer-account widths above, including keyboard completion and text zoom.
