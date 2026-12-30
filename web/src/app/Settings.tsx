import { useInterfaceLanguage } from './InterfaceLanguage';
import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { Icon } from '../components/Icon';
import { useWorkspace } from './WorkspaceContext';
import { WorkspaceControls } from './WorkspaceControls';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { HowToUse } from './HowToUse';
import { guidePath, type GuideSection } from './guide-link';
import './settings.css';
import { JournalPreferences } from './JournalPreferences';
import { WorldSettings } from './WorldSettings';
import { LegacyDiaryNotice } from '../accounts/LegacyDiaryNotice';

export function Settings() {
  const { t } = useInterfaceLanguage();
  const { diary, path } = useWorkspace();
  const [parameters] = useSearchParams();
  const { hash } = useLocation();
  const guide = parameters.get('tab') === 'guide';
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted) setCapabilities(value); })
      .catch(() => { if (!controller.signal.aborted) setUnavailable(true); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const sections: GuideSection[] = ['writing', 'recording', 'stories', 'book', 'privacy', 'processing-details'];
    const section = hash.slice(1) as GuideSection;
    if (!guide || !sections.includes(section)) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section);
      if (target instanceof HTMLDetailsElement) target.open = true;
      target?.scrollIntoView?.({ block: 'start' });
      (target instanceof HTMLDetailsElement ? target.querySelector('summary') : target)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [guide, hash]);
  return <section className="page-content settings-page">
    <Link className="text-link" to={path('/today')}><Icon name="arrow"/>{t("Back to writing")}</Link>
    <header className="settings-heading"><div><h1>{guide ? t("How to use Days Retold") : t("Settings")}</h1><p className="intro">{guide ? t("From a moment in your diary to a chapter you choose to keep.") : t("Your story world and the words you keep here.")}</p></div><JourneyArtwork kind="book" className="settings-heading-art"/></header>
    <nav className="settings-sections" aria-label={t("Settings sections")}><Link to={path('/settings')} aria-label={t("Diary settings")} aria-current={!guide ? 'page' : undefined}>{t("Settings")}</Link><Link to={guidePath(path('/settings'))} aria-current={guide ? 'page' : undefined}>{t("How to use")}</Link></nav>
    {guide ? <HowToUse capabilities={capabilities} unavailable={unavailable} accessPath={path('/operator')}/> : <div className="settings-layout"><div className="settings-main">
    <LegacyDiaryNotice/>
    <WorldSettings key={`world:${diary?.diaryId}`}/>
    <JournalPreferences key={`preferences:${diary?.diaryId}`}/>
    <WorkspaceControls placement="settings"/>
    </div><aside className="settings-help"><JourneyArtwork kind="kites" className="settings-help-art"/><h2>{t("Using Days Retold")}</h2><p>{t("A short guide to writing, recording, retelling and keeping a chapter.")}</p><Link className="button button--secondary" to={guidePath(path('/settings'))}>{t("Open the guide")}</Link><section className="settings-feedback" aria-labelledby="settings-feedback-title"><h2 id="settings-feedback-title">{t('Help improve Days Retold.')}</h2><p>{t('Tell us what you liked, what got in the way, or what you’d like to see next.')}</p><Link className="button button--secondary" to="/feedback">{t('Share feedback')}</Link></section></aside></div>}
  </section>;
}
