import { useInterfaceLanguage } from './InterfaceLanguage';
import { languageNames } from '../../../contracts/languages';
import { Link } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';

export function HowToUse({ capabilities, unavailable, accessPath }: { capabilities: Capabilities | null; unavailable: boolean; accessPath: string }) {
  const { t } = useInterfaceLanguage();
  const mode = capabilities?.mode === 'mock' ? 'Example stories and transcripts'
    : capabilities?.mode === 'local' ? 'Stories processed on this Mac'
    : capabilities?.mode === 'sarvam' ? 'Cloud services'
    : capabilities?.mode === 'restricted' ? 'Cloud services unavailable' : null;
  return <div className="usage-guide">
    <nav className="guide-contents" aria-label={t("In this guide")}>
      <a href="#writing">{t("Writing")}</a><a href="#recording">{t("Recording")}</a><a href="#stories">{t("Retelling")}</a><a href="#book">{t("My Book")}</a><a href="#privacy">{t("Privacy")}</a><a href="#processing-details">{t("Services")}</a>
    </nav>
    <section className="guide-section" aria-labelledby="writing"><h2 id="writing" tabIndex={-1}>{t("Write a little. Keep it yours.")}</h2>
      <ol><li>{t("Write in Today. Drafts are kept in this browser as you type.")}</li><li>{t("Choose ")}<strong>{t("Save entry")}</strong>{t(" to keep the original. Diary entries allow up to 2,000 characters.")}</li><li><strong>{t("Done")}</strong>{t(" returns to Diary. Use ")}<strong>{t("New entry")}</strong>{t(" for another moment, or ")}<strong>{t("Twist this")}</strong>{t(" to review a retelling.")}</li></ol>
      <p>{t("Saving an entry makes no AI request. You can choose a story world of up to 500 characters, or begin with The City of Doors.")}</p>
    </section>
    <section className="guide-section" aria-labelledby="recording"><h2 id="recording" tabIndex={-1}>{t("Add words with your voice")}</h2>
      <ol><li>{t("Choose ")}<strong>{t("Record")}</strong>{t(", allow microphone access and speak for up to two minutes. Choose ")}<strong>{t("Stop recording")}</strong>{t(" when you are ready.")}</li><li>{t("Play back the stopped clip, choose a speech language or automatic detection, review the sharing notice, then choose ")}<strong>{t("Transcribe")}</strong>{t(". Recording options keep the language and transcript format separate.")}</li><li>{t("Check the transcript, especially names, numbers and negations. ")}<strong>{t("Insert transcript")}</strong>{t(" adds it after the current draft; ")}<strong>{t("Save entry")}</strong>{t(" remains a separate choice.")}</li></ol>
      <p>{t("Settings holds your recording defaults. If you opt into automatic transcription before starting a new clip, stopping sends it for transcription; live cloud processing may use credits. You still review the result before inserting it. The recording is temporary. Leaving the page or discarding it removes the clip from memory. If transcription is unavailable, you can keep writing.")}</p>
      {capabilities && ['mock', 'local'].includes(capabilities.mode) && <p className="guide-notice">{t("This session returns fictional example transcripts, independent of what you record. Live speech transcription is unavailable here.")}</p>}
    </section>
    <section className="guide-section" aria-labelledby="stories"><h2 id="stories" tabIndex={-1}>{t("Choose another telling")}</h2>
      <ol><li>{t("Open a saved entry and choose ")}<strong>{t("Twist this")}</strong>{t(". Edit the copy you want to share, up to 2,000 characters. Your original stays intact.")}</li><li>{t("Choose Epic fantasy or Dry comedy and a supported story language. Review the sharing notice and any selected story settings.")}</li><li><strong>{t("Create story")}</strong>{t(" starts the request. The story appears before any audio. A replacement needs confirmation and keeps the old version until the new one succeeds.")}</li></ol>
      <p>{t("Fantasy can use the world and approved book memory you select. Dry comedy shares the reviewed words, style and language. It does not join your book.")}</p>
      <p>{t("In the reader, choose a matching saved translation or review the notice before requesting a new one. Titles and scenes switch together. Check translated wording and names before keeping them.")}</p>
      <p>{t("Choose ")}<strong>{t("Listen")}</strong>{t(" for available narration. Changing narrator keeps the same story. Missing matching audio is shown as unavailable.")}</p>
      {capabilities?.mode === 'mock' && <p className="guide-notice">{t("This session returns fictional example stories, independent of your words. They demonstrate the journey without paid credits.")}</p>}
    </section>
    <section className="guide-section" aria-labelledby="book"><h2 id="book" tabIndex={-1}>{t("Keep a chapter in My Book")}</h2>
      <ol><li>{t("After a fantasy scene, choose ")}<strong>{t("Add to my book")}</strong>.</li><li>{t("Review the title and alias for your first chapter, then the proposed detail, recap and unfinished thread. Your book can remember up to three recurring details.")}</li><li>{t("Choose ")}<strong>{t("Confirm chapter")}</strong>{t(" to save the chapter and approved memory together. Cancel leaves the preview available without changing your book.")}</li></ol>
      <p>{t("One confirmed fantasy chapter starts My Book; there is no minimum number of entries. In Diary, choose Make a book chapter for a new retelling, Add to my book for a fantasy preview, or Read chapter for an accepted story. Book illustrations come from the included artwork selected in Settings and use no credits. My Book follows acceptance order. Editing or deleting an original can remove affected chapters and their memory; the confirmation shows which chapters will go and what will stay.")}</p>
    </section>
    <section className="guide-section" aria-labelledby="privacy"><h2 id="privacy" tabIndex={-1}>{t("Your diary in this browser")}</h2>
      <p>{t("Originals, drafts, chapters, translations and saved audio belong to this browser profile. Anyone using the same profile can see them. Clearing browser storage removes the local copy.")}</p>
      <p>{t("The fictional sample has its own workspace. Resetting it preserves your personal diary; clearing your diary preserves the sample. Both actions ask for confirmation.")}</p>
      <p>{t("Before processing, the app shows what will be sent and where. Cloud actions may use paid credits. Local clearing cannot remove material already sent to a provider.")}</p>
    </section>
    <details className="service-details" id="processing-details"><summary>{t("Service details")}</summary>
      {mode ? <><p className="settings-value">{mode ? t(mode) : ""}</p><p className="field-help">{t("These details describe the current session. Opening this guide sends no diary text or recording.")}</p>
        <dl><dt>{t("Story service")}</dt><dd>{capabilities!.story.provider}</dd><dt>{t("Story model")}</dt><dd>{capabilities!.story.model}</dd><dt>{t("Story availability")}</dt><dd>{capabilities!.story.available && capabilities!.allowedOperations.includes('stories') ? t("Available") : t("Unavailable")}</dd><dt>{t("Audio service")}</dt><dd>{capabilities!.narration.provider ?? t("disabled")}</dd><dt>{t("Configured audio model")}</dt><dd>{capabilities!.narration.model}</dd><dt>{t("New audio requests")}</dt><dd>{capabilities!.allowedOperations.includes('narrations') && (capabilities!.narration.paidAvailable || capabilities!.narration.fixtureAvailable) ? t("Available for the listed narrators") : t("Unavailable; matching saved audio may still play")}</dd></dl>
        {capabilities!.languageSupport && <dl><dt>{t("Story languages")}</dt><dd>{capabilities!.languageSupport.stories.map(value => t(languageNames[value])).join(', ')}</dd><dt>{t("Speech languages")}</dt><dd>{capabilities!.languageSupport.transcriptions.map(value => t(languageNames[value])).join(', ')}</dd><dt>{t("Translation languages")}</dt><dd>{capabilities!.languageSupport.translations.map(value => t(languageNames[value])).join(', ')}</dd><dt>{t("Listen languages")}</dt><dd>{capabilities!.narration.voices.length ? [...new Set(capabilities!.narration.voices.map(value => t(languageNames[value.language])))].join(', ') : t("No approved live narrators in this session")}</dd></dl>}
        {capabilities!.serverProfile === 'sarvam' && !capabilities!.access?.authenticated && <p className="settings-access-state">{t("Live services are managed by the app owner. You can keep writing and reading saved pages.")}</p>}</>
        : <p role="status" className="field-help">{unavailable ? t("Service details are unavailable. Your saved writing stays in this browser.") : t("Checking service details…")}</p>}
      {capabilities?.access?.authenticated && <Link className="button button--secondary" to={accessPath}>{t("Manage processing access")}</Link>}
    </details>
  </div>;
}
