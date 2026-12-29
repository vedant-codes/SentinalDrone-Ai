import {useEffect,useRef,useState} from 'react';
import Dashboard from './Dashboard';
import {analyze,SAMPLES,Sample} from '../engine/videoAnalyzer';
import {RotateCcw} from 'lucide-react';
import {scenarios} from '../data/scenarios';
import {Frame,ZONES,load,parse,logLine} from '../engine/parser';
import {evaluate,RULES} from '../engine/ruleEngine';
import {search,buildIndex} from '../engine/indexer';
import {answer,summary} from '../engine/qaEngine';
import {run} from '../engine/tests';
const C={Critical:'#ef4444',High:'#f59e0b',Medium:'#3b82f6',Info:'#6b7280'};
const TABS=['Command Dashboard','Frame Index & Search','Agent Q&A','Rules & Tests','Spec & Architecture'];
const NAMES=Object.keys(scenarios);
const fresh=()=>({name:NAMES[0],frames:load(scenarios[NAMES[0]]),n:1,off:[] as string[],kw:''});
const init=()=>{try{const s=JSON.parse(localStorage.getItem('sentinel')!);return s?.frames?.length?s as ReturnType<typeof fresh>:fresh()}catch{return fresh()}};
export default function App(){
 const[s,set]=useState(init),[tab,setTab]=useState(0);
 const[q,setQ]=useState(''),[from,setFrom]=useState('00:00'),[to,setTo]=useState('23:59'),[zone,setZone]=useState(''),[sev,setSev]=useState(''),[sel,setSel]=useState<Frame>();
 const[ask,setAsk]=useState(''),[chat,setChat]=useState<string[]>([]),[res,setRes]=useState<ReturnType<typeof run>>([]);
 const[custom,setCustom]=useState({d:'Blue truck at east fence',t:'02:30',z:'East Fence'}),[paste,setPaste]=useState('');
 const[video,setVideo]=useState(false),[vframes,setVf]=useState<Frame[]>([]),[vi,setVi]=useState(0),[live,setLive]=useState(0),[prog,setProg]=useState(''),[src,setSrc]=useState<{url:string;sample?:Sample}>(),[every,setEvery]=useState(5),[vz,setVz]=useState('Main Gate'),[start,setStart]=useState('23:00');
 const job=useRef(0);
 const run1=async(url:string,sample?:Sample)=>{const id=++job.current,zone=sample?.zone??vz,at=sample?.start??start;setVz(zone);setStart(at);setSrc({url,sample});setVf([]);setVi(0);setLive(0);setChat([]);setSel(undefined);setProg('Loading video...');
  try{await analyze(url,every,zone,at,m=>{if(id===job.current)setProg(m)},(f,l,n,total)=>{if(id!==job.current)return;setVf(p=>[...p,f]);if(l)setLive(x=>x+1);setProg(n<total?`Analyzing frame ${n+1} of ${total}...`:'')},()=>id===job.current)}catch(e){if(id===job.current)setProg((e as Error).message)}};
 const upload=(file?:File)=>{if(file&&/video\/(mp4|webm)/.test(file.type))run1(URL.createObjectURL(file))};
 const frames=video?vframes:s.frames.slice(0,s.n),alerts=evaluate(frames,s.off,s.kw);
 useEffect(()=>{try{localStorage.setItem('sentinel',JSON.stringify({...s,alerts,logs:frames.map(logLine),index:[...buildIndex(frames,alerts)].map(([k,v])=>[k,[...v]])}))}catch{}},[s]);
 const use=(name:string,fs:Frame[])=>{setSel(undefined);setChat([]);set({...s,name,frames:fs,n:1})};
 const send=async(text:string)=>{if(!text.trim())return;setAsk('');let out=answer(text,frames,alerts),src='local engine';
  try{const r=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text,context:JSON.stringify({frames:frames.map(f=>({...f,thumb:undefined})),alerts})})});const j=await r.json();if(r.ok&&j.text){out=j.text;src='LLM'}}catch{}
  setChat(c=>[...c,`Q: ${text}\n${out}\n(${src})`])};
 const t0=performance.now(),hits=search(frames,alerts,q,from,to,zone,sev),ms=performance.now()-t0;
 const mark=(text:string)=>q.trim()?text.split(new RegExp(`(${q.trim().split(/\s+/).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')})`,'gi')).map((p,i)=>i%2?<mark key={i}>{p}</mark>:p):text;
 return <div className="max-w-[1400px] mx-auto p-4 space-y-4">
  <header className="flex flex-wrap gap-3 items-center justify-between"><h1 className="text-xl font-semibold">SentinelDrone AI</h1>
   <span className="font-mono text-xs text-[#17c97c] flex items-center gap-2"><i className="w-2 h-2 rounded-full bg-[#17c97c] animate-pulse"/>DOCK: ARMED</span>
   <div className="flex">{['SIMULATION','CCTV VIDEO'].map((m,i)=><button key={m} className={`btn ${video===!!i?'bg-[#17c97c] text-black':''}`} onClick={()=>{setVideo(!!i);setSel(undefined);setChat([])}}>{m}</button>)}</div>
   <span className="font-mono text-xs">FRAMES {frames.length} | EVENTS {frames.filter(f=>f.objects.length).length} | CRITICAL {alerts.filter(a=>a.severity==='Critical').length} | BATTERY {video?'n/a':`${frames[frames.length-1]?.telemetry.battery_pct}%`}</span>
   <button className="btn flex gap-2 items-center" onClick={()=>{setChat([]);setSel(undefined);set(fresh());job.current++;setVideo(false);setVf([]);setSrc(undefined);setProg('')}}><RotateCcw size={14}/>Reset to Default Demo Scenario</button></header>
  <nav className="flex flex-wrap gap-2">{TABS.map((t,i)=><button key={t} className={`btn ${i===tab?'border-[#17c97c] text-[#17c97c]':''}`} onClick={()=>setTab(i)}>{t}</button>)}</nav>
  <div className="card flex flex-wrap gap-2 items-center" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(video)upload(e.dataTransfer.files[0])}}>
   {!video?<select className="in" value={s.name} onChange={e=>use(e.target.value,load(scenarios[e.target.value]))}>{[...NAMES,...(NAMES.includes(s.name)?[]:[s.name])].map(n=><option key={n}>{n}</option>)}</select>:<>
    {SAMPLES.map(x=><button key={x.url} className="btn" onClick={()=>run1(x.url,x)}>Load Sample CCTV Clip: {x.name}</button>)}
    <label className="btn">Upload or drop .mp4 / .webm<input type="file" accept="video/mp4,video/webm" className="hidden" onChange={e=>upload(e.target.files?.[0])}/></label>
    <label className="text-xs">Every <select className="in" value={every} onChange={e=>setEvery(+e.target.value)}>{[2,3,5].map(n=><option key={n} value={n}>{n}s</option>)}</select></label>
    <label className="text-xs">Zone <select className="in" value={vz} onChange={e=>setVz(e.target.value)}>{ZONES.map(z=><option key={z}>{z}</option>)}</select></label>
    <label className="text-xs">Recorded at <input type="time" className="in" value={start} onChange={e=>setStart(e.target.value)}/></label>
    {src&&<button className="btn" onClick={()=>run1(src.url,src.sample)}>Re-analyze</button>}
    <span className="font-mono text-xs text-[#f59e0b]">{vframes.length?(live?`VISION: LIVE GEMINI (${live}/${vframes.length} frames)`:'VISION: GEMINI UNAVAILABLE'):''}</span>
    {prog&&<div className="w-full shimmer rounded p-2 font-mono text-xs">{prog}</div>}</>}
  </div>
  <p className="rounded-xl border border-[#17c97c] bg-[#17c97c]/10 px-4 py-2 text-sm">{summary(frames,alerts)}</p>
  {tab===0&&<><Dashboard frames={frames} all={video?vframes:s.frames} active={video?vi:s.n-1} go={i=>video?setVi(i):set(p=>({...p,n:i+1}))} alerts={alerts} video={video?src?.url:undefined} sim={!video}/>
   {!video&&<section className="card md:col-span-2 flex flex-wrap gap-2"><h2 className="w-full">Process custom frame</h2>
    <input aria-label="Description" className="in flex-1" value={custom.d} onChange={e=>setCustom({...custom,d:e.target.value})}/><input aria-label="Time" type="time" className="in" value={custom.t} onChange={e=>setCustom({...custom,t:e.target.value})}/>
    <select aria-label="Zone" className="in" value={custom.z} onChange={e=>setCustom({...custom,z:e.target.value})}>{ZONES.map(z=><option key={z}>{z}</option>)}</select>
    <button className="btn" onClick={()=>{if(custom.d&&custom.t){const fs=[...frames,parse(custom.d,custom.t,custom.z,frames.length)];set({...s,frames:fs,n:fs.length})}}}>Process frame</button>
    <textarea className="in w-full font-mono" placeholder="Or paste a sequence, one per line: 02:30|East Fence|Blue truck" value={paste} onChange={e=>setPaste(e.target.value)}/>
    <button className="btn" onClick={()=>{const ok=paste.trim().split('\n').every(l=>/^\d\d:\d\d\|[^|]+\|.+/.test(l));if(ok)use('Custom sequence',load(paste))}}>Load sequence</button></section>}</>}
  {tab===1&&<section className="card space-y-2"><div className="flex flex-wrap gap-2"><input className="in flex-1" placeholder="truck, blue ford f150, loitering" value={q} onChange={e=>setQ(e.target.value)}/><input aria-label="From" type="time" className="in" value={from} onChange={e=>setFrom(e.target.value)}/><input aria-label="To" type="time" className="in" value={to} onChange={e=>setTo(e.target.value)}/>
    <select aria-label="Zone" className="in" value={zone} onChange={e=>setZone(e.target.value)}><option value="">All zones</option>{ZONES.map(z=><option key={z}>{z}</option>)}</select>
    <select aria-label="Severity" className="in" value={sev} onChange={e=>setSev(e.target.value)}><option value="">All severities</option>{Object.keys(C).map(z=><option key={z}>{z}</option>)}</select></div>
   <p className="font-mono text-xs">{hits.length} frames in {ms.toFixed(2)} ms (processed frames only)</p>
   {hits.map(f=><button key={f.frameId} className="btn block w-full text-left font-mono" onClick={()=>setSel(f)}>{f.thumb&&<img src={f.thumb} alt="" className="w-24 inline mr-2 rounded"/>}{f.frameId} {f.timestamp} {mark(f.zone)}: {mark(f.description)}</button>)}
   {sel&&<pre className="text-xs overflow-auto">{JSON.stringify({...sel,thumb:undefined},null,2)}</pre>}</section>}
  {tab===2&&<section className="card space-y-3">
   <div className="flex flex-wrap gap-2">{['What objects were in the video?','Show all truck events','What critical alerts fired at midnight?','How many times did the blue Ford F-150 appear?','Give me a recommended security action plan'].map(x=><button key={x} className="btn" onClick={()=>send(x)}>{x}</button>)}</div>
   {chat.map((c,i)=><pre key={i} className="whitespace-pre-wrap text-sm border-t border-[#26262a] pt-2">{c}</pre>)}
   <div className="flex gap-2"><input className="in flex-1" placeholder="Ask about the processed frames" value={ask} onChange={e=>setAsk(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send(ask)}/><button className="btn" onClick={()=>send(ask)}>Ask</button></div></section>}
  {tab===3&&<div className="grid md:grid-cols-2 gap-4"><section className="card space-y-2"><h2>Alert rules</h2>{RULES.map(([id,n,v])=><label key={id} className="flex gap-2"><input type="checkbox" checked={!s.off.includes(id)} onChange={()=>set({...s,off:s.off.includes(id)?s.off.filter(x=>x!==id):[...s.off,id]})}/><span className="font-mono">{id}</span>{n}<span style={{color:C[v]}}>{v}</span></label>)}
    <input className="in w-full" placeholder="Add a keyword rule, e.g. forklift" value={s.kw} onChange={e=>set({...s,kw:e.target.value})}/></section>
   <section className="card"><h2>Test runner</h2><button className="btn" onClick={()=>setRes(run())}>Run all tests</button>{res.map(r=><p key={r.name} className="font-mono text-xs mt-1" style={{color:r.pass?'#17c97c':C.Critical}}>{r.pass?'PASS':'FAIL'} {r.name} {r.ms.toFixed(2)} ms</p>)}</section></div>}
  {tab===4&&<section className="card space-y-3 text-sm"><h2>Feature spec</h2><p>Property owners get round-the-clock patrol review without watching footage. Core requirements: log objects with time and place; raise explainable real-time alerts; make every frame searchable.</p>
   <h2>Pipeline</h2><div className="flex flex-wrap gap-2 font-mono text-xs">{['Frame + telemetry','Parser','Index + context memory','Rule engine','Alerts and logs','Q&A and dashboard'].map((x,i)=><span key={x}>{i>0&&'→ '}<span className="btn">{x}</span></span>)}</div>
   <h2>Scaling</h2><p>Replace the simulator with RTSP or WebRTC ingest, run a VLM (Qwen2.5-VL or Gemini Flash) on sampled keyframes, store embeddings in pgvector on Supabase for multi-camera search, and buffer fleet events through Kafka or Redis Streams.</p></section>}
 </div>;
}
