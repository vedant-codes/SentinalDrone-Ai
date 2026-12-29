import {Frame} from './parser';
export interface Alert{rule:string;severity:'Critical'|'High'|'Medium'|'Info';title:string;frameId:string;timestamp:string;zone:string;action:string}
export const RULES:[string,string,Alert['severity'],string][]=[
['R1','After-hours loitering','Critical','Dispatch night guard, lock turnstile, retain clip'],
['R2','Repeat vehicle','Medium','Verify plate against the visitor register'],
['R3','Fence breach','Critical','Send guard to East Fence, sound deterrent'],
['R4','Unattended object','High','Cordon the area and inspect the object'],
['R6','Possible intruder or theft','Critical','Alert security, preserve footage and verify identity'],
['R5','Low battery','Info','Return drone to dock and charge']];
export function evaluate(frames:Frame[],off:string[]=[],keyword=''):Alert[]{
 const out:Alert[]=[];const seen:Record<string,number>={};let low=false;
 frames.forEach((f,i)=>{
  const t=f.timestamp,night=t>='22:00'||t<'05:00';
  const has=(k:string)=>f.objects.some(o=>o.type===k);
  const fire=(id:string)=>{const r=RULES.find(x=>x[0]===id)!;if(!off.includes(id))out.push({rule:id,title:r[1],severity:r[2],action:`${r[3]} (${f.frameId}, ${f.zone})`,frameId:f.frameId,timestamp:t,zone:f.zone})};
  const gate=['Main Gate','East Fence'].includes(f.zone);
  const prev=frames[i-1];
  if(has('person')&&gate&&(night||(prev?.zone===f.zone&&prev.objects.some(o=>o.type==='person'))))fire('R1');
  f.objects.filter(o=>o.type==='vehicle'&&!frames[i-1]?.objects.some(p=>p.label===o.label&&p.color===o.color)).forEach(o=>{const k=`${o.color} ${o.label}`;seen[k]=(seen[k]??0)+1;if(seen[k]===2)fire('R2')});
  if(f.zone==='East Fence'&&night&&(has('person')||has('vehicle')))fire('R3');
  if(has('package')&&/unattended|stationary/i.test(f.description))fire('R4');
  if(has('person')&&/\bmask|balaclava|steal|theft|intruder|break-?in/i.test(f.description))fire('R6');
  if(f.telemetry.battery_pct<25&&!low){low=true;fire('R5')}
  if(keyword&&f.description.toLowerCase().includes(keyword.toLowerCase()))out.push({rule:'USER',title:`Keyword "${keyword}"`,severity:'Medium',action:`Review ${f.frameId}`,frameId:f.frameId,timestamp:t,zone:f.zone});
 });
 return out;
}
