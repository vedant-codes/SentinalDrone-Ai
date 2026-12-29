import {useEffect,useRef,useState} from 'react';
import {Play,Pause,StepForward} from 'lucide-react';
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer} from 'recharts';
import {Frame,logLine} from '../engine/parser';
import {Alert} from '../engine/ruleEngine';
import {vehicles} from '../engine/indexer';
export const C={Critical:'#ef4444',High:'#f59e0b',Medium:'#3b82f6',Info:'#6b7280'};
interface P{frames:Frame[];all:Frame[];active:number;go:(i:number)=>void;alerts:Alert[];video?:string;sim:boolean}
export default function Dashboard({frames,all,active,go,alerts,video,sim}:P){
 const ref=useRef<HTMLVideoElement>(null),[play,setPlay]=useState(false),[speed,setSpeed]=useState(1),[tab,setTab]=useState('Alerts'),[sev,setSev]=useState('All');
 const f=all[active];
 useEffect(()=>{if(ref.current)ref.current.playbackRate=speed},[speed,video,play]);
 useEffect(()=>{if(!sim||!play)return;if(active>=all.length-1){setPlay(false);return}const t=setTimeout(()=>go(active+1),1200/speed);return()=>clearTimeout(t)},[sim,play,active,speed,all.length]);
 const jump=(i:number)=>{if(i<0||i>=all.length)return;go(i);if(ref.current)ref.current.currentTime=all[i].offset??0};
 const toggle=()=>{const v=ref.current;if(sim)setPlay(!play);else if(v)v.paused?void v.play().catch(()=>{}):v.pause()};
 const byId=(id:string)=>all.findIndex(x=>x.frameId===id);
 const Jump=({id}:{id:string})=><button className="btn !py-0 text-xs" onClick={()=>jump(byId(id))}>Jump to frame</button>;
 return <div className="grid lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] gap-4">
  <section className="space-y-2 min-w-0">
   <div className="relative aspect-video rounded-xl overflow-hidden border border-[#26262a] bg-black">
    {video?<video ref={ref} src={video} muted playsInline className="w-full h-full object-contain" onPlay={()=>setPlay(true)} onPause={()=>setPlay(false)}
      onLoadedMetadata={e=>{e.currentTarget.currentTime=f?.offset??0}}
      onTimeUpdate={e=>{const t=e.currentTarget.currentTime;let i=0;all.forEach((x,k)=>{if((x.offset??0)<=t+0.1)i=k});if(all.length&&i!==active)go(i)}}/>
     :<div className="h-full grid place-items-center text-zinc-500 font-mono text-center p-8">{f?`${f.zone}: ${f.description}`:'Load a clip to begin'}</div>}
    {['top-2 left-2 border-t-2 border-l-2','top-2 right-2 border-t-2 border-r-2','bottom-2 left-2 border-b-2 border-l-2','bottom-2 right-2 border-b-2 border-r-2'].map(c=><i key={c} className={`absolute w-5 h-5 border-[#17c97c] pointer-events-none ${c}`}/>)}
    {f&&<><div className="hud left-4 top-4">CAM-01 // DOCK-ALPHA<br/>{play?'REC ●':'PAUSED'} {f.timestamp}</div>
     <div className="hud right-4 top-4">{sim?`ALT ${f.telemetry.altitude_m}m / SPD ${f.telemetry.speed_mps} / BAT ${f.telemetry.battery_pct}%`:`+${Math.floor(f.offset??0)}s, ${f.zone}`}</div>
     <div className="hud left-4 bottom-4">{f.objects.map(o=>`${o.color??''} ${o.label} ×${o.count}`).join(' | ')||'No detections'}</div></>}
   </div>
   <div className="card !p-2 flex gap-2 items-center">
    <button aria-label="Play or pause" className="btn" onClick={toggle}>{play?<Pause size={16}/>:<Play size={16}/>}</button>
    <button aria-label="Step" className="btn" onClick={()=>jump(active+1)}><StepForward size={16}/></button>
    {[1,2,5].map(x=><button key={x} className={`btn ${x===speed?'text-[#17c97c]':''}`} onClick={()=>setSpeed(x)}>{x}x</button>)}
    <input aria-label="Timeline" type="range" className="flex-1 min-w-0 accent-[#17c97c]" min={0} max={Math.max(0,all.length-1)} value={active} onChange={e=>jump(+e.target.value)}/>
    <span className="font-mono text-xs">{all.length?active+1:0}/{all.length}</span></div>
   {!sim&&<div className="flex gap-2 overflow-x-auto">{all.map((x,i)=><button key={x.frameId} onClick={()=>jump(i)} className={`shrink-0 w-28 rounded-lg overflow-hidden border ${i===active?'border-[#17c97c]':'border-[#26262a]'}`}><img src={x.thumb} alt={x.description}/><span className="font-mono text-xs" style={{color:x.riskScore>=60?C.Critical:x.riskScore>=30?C.High:'#17c97c'}}>● +{Math.floor(x.offset??0)}s</span></button>)}</div>}
  </section>
  <aside className="card min-w-0 max-h-[36rem] overflow-auto space-y-2 text-sm">
   <div className="flex gap-2">{['Alerts','Event Log','Context'].map(t=><button key={t} className={`btn transition-colors ${t===tab?'text-[#17c97c] border-[#17c97c]':''}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
   {tab==='Alerts'&&<><div className="flex gap-1 flex-wrap">{['All','Critical','High','Medium'].map(x=><button key={x} className={`btn !rounded-full text-xs ${x===sev?'bg-[#26262a]':''}`} onClick={()=>setSev(x)}>{x}</button>)}</div>
    {alerts.filter(a=>sev==='All'||a.severity===sev).reverse().map((a,i)=><div key={i} className="border-l-2 pl-2" style={{borderColor:C[a.severity]}}><b style={{color:C[a.severity]}}>{a.severity}</b> {a.title} <span className="font-mono text-xs">{a.timestamp}</span>{!sim&&<img className="w-28 rounded my-1" alt="" src={all[byId(a.frameId)]?.thumb}/>}<p className="text-zinc-400">{a.action}</p><Jump id={a.frameId}/></div>)}</>}
   {tab==='Event Log'&&[...frames].reverse().map(x=><div key={x.frameId} className="font-mono text-xs flex justify-between gap-2"><span>{logLine(x)}</span><Jump id={x.frameId}/></div>)}
   {tab==='Context'&&<>{!sim&&frames.filter((x,i)=>x.description!==frames[i-1]?.description).map(x=><p key={x.frameId}><span className="font-mono text-xs">{x.timestamp}</span> {x.description}</p>)}{vehicles(frames).map(v=><p key={v}>{v}</p>)}<ResponsiveContainer width="100%" height={180}><BarChart data={[...new Set(frames.map(x=>x.zone))].map(z=>({z,events:frames.filter(x=>x.zone===z&&x.objects.length).length}))}><XAxis dataKey="z" fontSize={10}/><YAxis allowDecimals={false} width={24} fontSize={10}/><Tooltip contentStyle={{background:'#141416'}}/><Bar dataKey="events" fill="#17c97c"/></BarChart></ResponsiveContainer></>}
  </aside></div>;
}
