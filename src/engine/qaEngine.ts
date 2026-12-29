import {Frame,logLine} from './parser';
import {Alert} from './ruleEngine';
import {vehicles} from './indexer';
const cite=(f:{frameId:string;timestamp:string})=>`[${f.frameId} @ ${f.timestamp.slice(0,5)}]`;
export function summary(frames:Frame[],alerts:Alert[]){
 const ev=frames.filter(f=>f.objects.length),crit=alerts.filter(a=>a.severity==='Critical');
 return `Across ${frames.length} frames, the drone logged ${ev.length} object events in ${new Set(ev.map(f=>f.zone)).size} zones and raised ${alerts.length} alerts, ${crit.length} of them critical${crit[0]?` (first: ${crit[0].title} at ${crit[0].zone}, ${crit[0].timestamp.slice(0,5)})`:''}.`;
}
export function answer(q:string,frames:Frame[],alerts:Alert[]):string{
 const s=q.toLowerCase();
 const list=(fs:Frame[])=>fs.map(f=>`${logLine(f)} ${cite(f)}`).join('\n')||'No matching frames.';
 const al=(a:Alert[])=>a.map(x=>`${x.severity}: ${x.title} ${cite(x)}. ${x.action}`).join('\n')||'No matching alerts.';
 if(/action|recommend/.test(s))return al(alerts.filter(a=>a.severity!=='Info'));
 if(/alert|critical/.test(s))return al(alerts.filter(a=>(!s.includes('critical')||a.severity==='Critical')&&(!s.includes('midnight')||a.timestamp<'01:00')));
 if(/truck|f-?150/.test(s)){const re=/truck/.test(s)?/truck|f-150/i:/f-150/i;const hit=frames.filter(f=>f.objects.some(o=>re.test(o.label)));return `${hit.length} matching sightings.\n${list(hit)}`}
 if(/object|what|video/.test(s))return `${list(frames.filter(f=>f.objects.length))}\n${vehicles(frames).join('\n')}`;
 const words=s.split(/\W+/).filter(w=>w.length>3);
 return list(frames.filter(f=>words.some(w=>`${f.description} ${f.zone}`.toLowerCase().includes(w))));
}
