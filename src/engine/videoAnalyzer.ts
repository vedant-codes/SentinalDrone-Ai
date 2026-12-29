import {Frame,parse,Obj} from './parser';
const clip=(name:string,url:string,start:string)=>({name,url,zone:'Loading Bay',start});
export const SAMPLES=[clip('Van parcel delivery','/delivery.mp4','10:00'),clip('Depot yard and motorway','/yard.mp4','11:00'),clip('Warehouse flatbed loading','/loading.mp4','12:00'),clip('Storeroom masked person','/storeroom.mp4','02:00')];
export type Sample=typeof SAMPLES[number];
const once=(v:HTMLVideoElement,e:string)=>new Promise<void>((ok,no)=>{const t=setTimeout(()=>no(new Error('Video timed out')),10000);v.addEventListener(e,()=>{clearTimeout(t);ok()},{once:true});v.onerror=()=>{clearTimeout(t);no(new Error('Cannot decode this video'))}});
const clock=(start:string,sec:number)=>{const[h,m]=start.split(':').map(Number);return new Date((h*3600+m*60+Math.floor(sec))*1000).toISOString().slice(11,19)};
export async function analyze(url:string,every:number,zone:string,start:string,status:(s:string)=>void,onFrame:(f:Frame,live:boolean,done:number,total:number)=>void,alive:()=>boolean){
 const v=document.createElement('video');v.muted=true;v.preload='auto';const ready=once(v,'loadeddata');v.src=url;await ready;
 if(!isFinite(v.duration))throw new Error('Video has no readable duration');
 const total=Math.min(40,Math.ceil(v.duration/every)),c=document.createElement('canvas');
 c.width=640;c.height=Math.round(640*v.videoHeight/v.videoWidth)||360;
 let blocked='';const history:string[]=[];
 for(let i=0;i<total&&alive();i++){
  const at=i*every+0.05,seeked=once(v,'seeked');v.currentTime=Math.min(at,v.duration-0.05);await seeked;
  c.getContext('2d')!.drawImage(v,0,0,c.width,c.height);const thumb=c.toDataURL('image/jpeg',0.6);
  const time=clock(start,at);let j:any,error=blocked;
  for(let tries=0;!blocked&&tries<5&&alive();tries++){
   try{const r=await fetch('/api/analyze-frame',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:thumb.split(',')[1],timestamp:time,zone,history:history.slice(-3).join(' | ')})});
    const body=await r.json();
    if(r.ok){j=body;error='';break}
    error=body.error??`Error ${r.status}`;
    if([400,401,403,404,503].includes(r.status)&&!/overloaded|demand/i.test(error)){blocked=error;break}
   }catch{error='API unreachable'}
   status(`Gemini busy, retrying frame ${i+1} in 15s...`);await new Promise(ok=>setTimeout(ok,15000));
  }
  const live=typeof j?.description==='string';
  const f=parse(live?j.description:`Not analyzed: ${error.slice(0,120)}`,time,zone,i,100);
  if(live){history.push(`${time} ${j.description}`);f.objects=(Array.isArray(j.objects)?j.objects:[]).filter((o:Obj)=>['person','vehicle','animal','package'].includes(o?.type)&&typeof o.label==='string');f.riskScore=Math.max(0,Math.min(100,Number(j.riskScore)||0))}
  else{f.objects=[];f.riskScore=0}
  onFrame({...f,thumb,offset:at},live,i+1,total);
 }
}
