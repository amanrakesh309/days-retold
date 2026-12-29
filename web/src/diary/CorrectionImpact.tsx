import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import type {CorrectionGuard} from '../storage';

function entryDate(value: string): string {
 const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : null;
 return date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(date) : value;
}

export function CorrectionImpact({impact,localDate,deleting=false}:{impact:CorrectionGuard;localDate:string;deleting?:boolean}) {
  const { t } = useInterfaceLanguage();
 const first=impact.firstRemovedNumber ?? 0;
 return <div className="correction-impact"><p className="confirmation-summary">{t("The original from ")}<time dateTime={localDate}>{entryDate(localDate)}</time>{t(" will be ")}{deleting?t("deleted"):t("replaced with your edited words")}.</p>
  {impact.count>0 && <p className="chapter-removal">{impact.count===1?`Chapter ${first} will be removed.`:`Chapters ${first}–${first+impact.count-1} will be removed.`}</p>}
  <ul className="confirmation-effects">
   {impact.count>0 && <li>{impact.count===1 ? t("Its fantasy scene, translations, audio and memory update will be removed.") : t("Their fantasy scenes, translations, audio and memory updates will be removed.")} {first>1 ? `The book returns to chapter ${first-1}.` : t("Your book will be empty.")}</li>}
   <li>{t("Any saved retellings, translations and audio for this entry will be removed.")}</li>
  </ul>
  <div className="confirmation-kept"><h3>{t("What stays")}</h3><p>{t("Your later diary originals, their unrelated comedy retellings and your world setting stay.")}</p></div>
  <p className="confirmation-note">{deleting ? t("This cannot be undone here.") : t("Removed stories and audio cannot be restored here.")}</p>
 </div>;
}
