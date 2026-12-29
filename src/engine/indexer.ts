import {Frame,logLine} from './parser';
import {Alert} from './ruleEngine';
export function buildIndex(frames:Frame[],alerts:Alert[]){
 const ix=new Map<string,Set<string>>();
 frames.forEach(f=>{
  const text=[f.description,logLine(f),f.zone,f.timestamp,...f.objects.map(o=>`${o.type} ${o.label} ${o.color??''}`),...alerts.filter(a=>a.frameId===f.frameId).map(a=>`${a.rule} ${a.title} ${a.severity}`)].join(' ');
  text.toLowerCase().replace(/f-150/g,'f150').split(/[^a-z0-9:]+/).filter(Boolean).forEach(w=>(ix.get(w)??ix.set(w,new Set()).get(w)!).add(f.frameId));
 });
 return ix;
}
export function search(frames:Frame[],alerts:Alert[],q='',from='00:00',to='23:59',zone='',severity=''){
 const ix=buildIndex(frames,alerts);
 const words=q.toLowerCase().replace(/f-150/g,'f150').split(/\s+/).filter(Boolean);
 return frames.filter(f=>words.every(w=>ix.get(w)?.has(f.frameId))&&f.timestamp.slice(0,5)>=from&&f.timestamp.slice(0,5)<=to&&(!zone||f.zone===zone)&&(!severity||alerts.some(a=>a.frameId===f.frameId&&a.severity===severity)));
}
export function vehicles(frames:Frame[]){
 const m:Record<string,string[]>={};
 frames.forEach(f=>f.objects.filter(o=>o.type==='vehicle').forEach(o=>(m[`${o.color??''} ${o.label}`.trim()]??=[]).push(`${f.zone} (${f.timestamp.slice(0,5)})`)));
 return Object.entries(m).map(([k,v])=>`${k} seen ${v.length} time(s): ${v.join(', ')}`);
}
