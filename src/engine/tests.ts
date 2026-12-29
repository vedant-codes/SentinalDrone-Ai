import {load,parse,logLine} from './parser';
import {evaluate} from './ruleEngine';
import {search,vehicles} from './indexer';
import {summary} from './qaEngine';
import {scenarios} from '../data/scenarios';
const f=load(Object.values(scenarios)[0]),a=evaluate(f);
export const TESTS:[string,()=>boolean][]=[
['Truck logged correctly',()=>logLine(parse('Red truck','12:00','Garage',0))==='Red Truck spotted at garage, 12:00.'],
['F-150 repeat entry tracked',()=>vehicles(f).some(v=>v.startsWith('blue Ford F-150 seen 4'))],
['Midnight loitering alert',()=>a.some(x=>x.rule==='R1'&&x.timestamp==='00:01:00')],
['Time-range query',()=>search(f,a,'','00:00','05:00').length===5],
['Search returns all trucks',()=>search(f,a,'truck').length===1],
['Injected frame fires alert',()=>evaluate([parse('Person at east fence','02:30','East Fence',0)]).some(x=>x.rule==='R3')],
['Low battery alert',()=>evaluate([parse('clear','10:00','Garage',0,20)]).some(x=>x.rule==='R5')],
['Summary is grounded',()=>summary(f,a).includes('24 frames')]];
export const run=()=>TESTS.map(([name,fn])=>{const t=performance.now();let pass=false;try{pass=fn()}catch{}return{name,pass,ms:performance.now()-t}});
