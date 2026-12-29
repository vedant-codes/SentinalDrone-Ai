export interface Obj{type:'person'|'vehicle'|'animal'|'package';label:string;color?:string;count:number;confidence:number}
export interface Frame{frameId:string;timestamp:string;zone:string;description:string;objects:Obj[];riskScore:number;thumb?:string;offset?:number;telemetry:{lat:number;lng:number;altitude_m:number;speed_mps:number;battery_pct:number;heading_deg:number;camera_pitch:number}}
export const ZONES=['Main Gate','Garage','Loading Bay','East Fence','Courtyard'];
const KINDS:[RegExp,Obj['type'],string][]=[[/persons?|people/i,'person','Person'],[/ford f-?150/i,'vehicle','Ford F-150'],[/truck/i,'vehicle','Truck'],[/van\b/i,'vehicle','Van'],[/forklift/i,'vehicle','Forklift'],[/dog/i,'animal','Dog'],[/package|bag\b/i,'package','Package']];
export function parse(description:string,time:string,zone:string,i:number,battery=Math.max(12,100-i*4)):Frame{
 const color=description.match(/\b(blue|white|red|black|yellow)\b/i)?.[1].toLowerCase();
 const count=/\btwo\b/i.test(description)?2:1;
 const objects=KINDS.filter(k=>k[0].test(description)).map(([,type,label])=>({type,label,color:type==='vehicle'?color:undefined,count:type==='person'?count:1,confidence:0.92}));
 const night=time>='22:00'||time<'05:00';
 const riskScore=Math.min(100,(objects.length?20:0)+(night&&objects.length?45:0)+(/loiter|climb|unattended/i.test(description)?30:0));
 const z=ZONES.indexOf(zone);
 return{frameId:`F-${String(i+1).padStart(3,'0')}`,timestamp:time.length===5?time+':00':time,zone,description,objects,riskScore,telemetry:{lat:18.5293+z*0.0004,lng:73.8565+z*0.0003,altitude_m:30+z*2,speed_mps:objects.length?1.5:4,battery_pct:battery,heading_deg:z*72,camera_pitch:-45}};
}
export const load=(text:string)=>text.trim().split('\n').map((l,i)=>{const[t,z,d]=l.split('|');return parse(d,t,z,i)});
export const logLine=(f:Frame)=>f.offset!==undefined?`${f.description} (${f.zone.toLowerCase()}), ${f.timestamp}.`:f.objects.length?`${f.objects.map(o=>[o.color,o.label].filter(Boolean).join(' ').replace(/^./,c=>c.toUpperCase())).join(', ')} spotted at ${f.zone.toLowerCase()}, ${f.timestamp.slice(0,5)}.`:`${f.zone} clear, ${f.timestamp.slice(0,5)}.`;
