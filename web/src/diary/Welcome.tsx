import { Link } from 'react-router-dom';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { writingPath } from '../app/writing-path';
import { Calendar } from '../home/Calendar';

export function Welcome() {
  const { path, diary } = useWorkspace(); const { t } = useInterfaceLanguage();
  return <div className="page-content welcome landing-page">
    <JourneyArtwork kind="door" className="welcome-landscape"/>
    <p className="eyebrow welcome-label">{t('Your days, another way.')}</p>
    <h1>{t('What stayed with you today?')}</h1>
    <p className="intro">{t('A small moment can open a whole new world.')}</p>
    <div className="welcome-action"><Link className="button" to={writingPath(path('/today'), Boolean(diary?.setupComplete))}>{t('Start my diary')}</Link><Link className="text-link" to={path('/home')}>{t('Open my diary')}</Link></div>
    <div className="landing-calendar"><Calendar entries={[]}/><div className="landing-calendar-copy"><p className="eyebrow">{t('THE FIRST PAGE')}</p><h2>{t('A place for the days you want to keep.')}</h2><p>{t('Write or record a few words from your day.')}</p><Link className="button" to={writingPath(path('/today'), Boolean(diary?.setupComplete))}>{t('Open today’s diary')}</Link></div></div>
    <section id="how-it-works" className="landing-steps" aria-label={t('How it works')}>{[['01','Keep a moment','Write or record a few words from your day.'],['02','Retell it your way','Choose fantasy or dry comedy when you want another telling.'],['03','Build your book','Only the chapters you confirm become part of your book.']].map(([number,title,description]) => <article key={number}><span>{number}</span><h2>{t(title)}</h2><p>{t(description)}</p></article>)}</section>
    <aside className="privacy-note"><p>{t('Saved in this browser. Anyone sharing this profile can see your diary; clearing site data removes it. Cloud processing starts only when you choose to share.')}</p><div className="feedback-links"><Link className="text-link" to="/privacy">Privacy and account data</Link><Link className="text-link" to="/feedback">{t('Share feedback')}</Link></div></aside>
  </div>;
}
