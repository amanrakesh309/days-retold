import type {CorrectionGuard} from '../storage';

export function CorrectionImpact({impact,localDate,deleting=false}:{impact:CorrectionGuard;localDate:string;deleting?:boolean}) {
 const first=impact.firstRemovedNumber ?? 0;
 return <><p>The original from <time dateTime={localDate}>{localDate}</time> will be {deleting?'deleted':'replaced with your edited words'}.</p>
  {impact.count>0 && <p>{impact.count===1?`Chapter ${first} will be removed.`:`Chapters ${first}–${first+impact.count-1} will be removed.`} Their fantasy scenes, translations, audio and memory updates will be removed. The book returns to the previous approved chapter.</p>}
  <p>This source entry loses its own retellings and audio. Your later diary originals, their unrelated comedy retellings and your world setting stay.</p></>;
}
