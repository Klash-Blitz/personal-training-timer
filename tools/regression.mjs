import {readFileSync} from 'node:fs';
function run(html){
 const checks=[];const ok=(c,l)=>{if(!c)throw Error(l);checks.push(l);};
 const cut=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('Missing '+a);return html.slice(i,j);};
 for(const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(m[1]);ok(true,'Inline scripts parse');
 const d=JSON.parse(cut('const DEFAULTS=',';</script>').slice(15));
 const E=new Function(cut('const Engine=','if(typeof module')+';return Engine;')();
 const f=JSON.parse(JSON.stringify(d));f.app='0.1.6';f.presets=Array.from({length:33},(_,i)=>({...d.presets[0],id:'test-'+i,name:'Synthetic '+i,work:10+i,notes:'test',rpe:'8'}));f.lastSelected=f.presets[0].id;f.settings.sounds.work='arenaBuzzer';f.settings.continuousAudio=true;
 const storage=new Function('DEFAULTS','initial','scenario',`const KEY='personal-training-timer-v1',clone=x=>JSON.parse(JSON.stringify(x)), $=()=>null;const map=new Map(initial),localStorage={getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,v)};`+cut('const SNAP=','let settings=data.settings')+`let settings=data.settings;return scenario({map,get data(){return data},get blocked(){return storageBlocked},persist,recoveryList,explicitRecovery,validStored});`);
 const key='personal-training-timer-v1',original=JSON.stringify(f);
 let normal=storage(d,[[key,original]],x=>{let loaded=x.data.presets.length===33&&x.data.settings.sounds.work==='arenaBuzzer'&&x.data.settings.continuousAudio;x.data.presets.pop();let saved=x.persist();return {loaded,saved,stored:JSON.parse(x.map.get(key)).presets.length,history:x.recoveryList().some(y=>y.data.presets.length===33),latest:x.recoveryList().some(y=>y.data.presets.length===32),snapshots:[...x.map].filter(([k])=>k!==key)}});
 ok(normal.loaded,'33 existing workouts and preferences loaded');ok(normal.saved&&normal.stored===32&&normal.history&&normal.latest,'Previous and latest snapshots retained');
 const bad=storage(d,[[key,'{bad'],...normal.snapshots],x=>{let before=x.data.presets.length,blocked=x.blocked,written=x.persist(),untouched=x.map.get(key)==='{bad';x.explicitRecovery(JSON.parse(original));return {before,blocked,written,untouched,after:x.data.presets.length,archived:[...x.map].some(([k,v])=>k.includes(':unreadable:')&&v==='{bad')}});
 ok(bad.before===32&&bad.blocked&&!bad.written&&bad.untouched,'Corrupt primary blocked; last-good loaded');ok(bad.after===33&&bad.archived,'Explicit recovery archives corrupt bytes');
 ok(storage(d,[[key,original]],x=>!x.validStored({...f,presets:[{id:'bad'}]})),'Invalid records rejected');
 const rounds=E.build({...d.presets[0],prepare:3,work:60,rest:20,rounds:2,cooldown:5});
 ok(rounds.total===148000&&E.at(rounds,3000).phase.kind==='work'&&E.at(rounds,63000).phase.kind==='rest'&&!E.at(rounds,148000).phase,'Rounds boundaries');
 const tabata=E.build({...d.presets[0],mode:'tabata',prepare:0,work:10,rest:5,rounds:2,cycles:2,cycleRest:20,cooldown:0});ok(tabata.total===70000&&tabata.phases.filter(p=>p.kind==='cycle').length===1,'Tabata cycles');
 const count=E.build({...d.presets[0],mode:'countdown',prepare:0,work:42,cooldown:0});ok(count.total===42000&&count.phases.length===1,'Countdown');
 let now=0,clock=new E.Clock(()=>now);clock.start();now=1000;clock.pause();now=8000;ok(clock.elapsed()===1000,'Clock pause');clock.start();now=9000;ok(clock.elapsed()===2000,'Clock resume');clock.seek(9000);ok(clock.elapsed()===9000,'Clock seek');
 const pct=t=>{let x=E.at(rounds,t);return x.phase?100*x.left/x.phase.duration:0;};ok(pct(3000)===100&&pct(33000)===50&&Math.abs(pct(62000)-100/60)<.001&&pct(63000)===100&&pct(148000)===0,'Ring full, half, near empty, reset');
 const audioTest=new Function('cfg','workout',`const names={prepare:'Prepare',work:'Work',rest:'Rest',cycle:'Cycle rest',cooldown:'Cooldown',complete:'Complete'};const settings=cfg,plan=workout,voiceClips=new Map(),voiceComposed=new Map();const keys=[...Array.from({length:21},(_,i)=>String(i)),...Array.from({length:7},(_,i)=>String(30+i*10)),'hundred','thousand','seconds','second','minute','minutes','prepare','work','rest','round','final round','cycle complete','cycle rest','recovery','cooldown','workout complete','one minute','10 seconds','30 seconds'];for(const k of keys)voiceClips.set(k,new Int16Array(4800).fill(1000));const audio={clips:new Map(Object.values(cfg.sounds).filter(k=>k!=='silent').map(k=>[k,{ms:100,pcm:new Int16Array(2205).fill(1000)}]))};const Blob=class{constructor(parts){this.buffer=parts[0];}};`+cut('function transitionCue(','function phaseCue(')+cut('function numberTokens(','const diagnostics=')+cut('function collectTrackEvents(','function disposeTrack(')+`let events=collectTrackEvents(workout,cfg),blob=makeTrackBlob(events,workout.total);return {events,view:new DataView(blob.buffer),number:numberTokens(86400).join(' '),custom:!!voicePCM('47 seconds'),round:!!voicePCM('Round 12')};`);
 const cfg=JSON.parse(JSON.stringify(d.settings));cfg.audioProfile='both';cfg.voice=true;cfg.phaseVoice=true;cfg.warningMode='both';cfg.sounds.work='arenaBuzzer';cfg.sounds.workEnd='longBuzzer';cfg.sounds.warning='beep';cfg.warnings.work=[30,10,3,2,1,47];
 const m=audioTest(cfg,rounds);ok([60000,61000,62000].every((ms,i)=>m.events.some(e=>e.ms===ms&&e.phrase===String(3-i))),'3/2/1 exact scheduled offsets');ok(m.events.some(e=>e.ms===63000&&e.key==='longBuzzer')&&m.events.some(e=>e.ms===3000&&e.key==='arenaBuzzer'),'Configured start/end effects');ok(m.events.some(e=>e.ms===16000&&e.phrase==='47 seconds')&&m.custom&&m.round&&m.number==='80 6 thousand 4 hundred','Custom numbers and round phrases');ok(m.view.getUint32(24,true)===16000&&m.view.getInt16(44+60000*16*2,true)!==0,'Combined WAV samples');ok(audioTest({...cfg,audioProfile:'off'},rounds).events.length===0,'Silent profile');ok(audioTest({...cfg,audioProfile:'voice'},rounds).events.every(e=>e.phrase),'Voice-only profile');ok(audioTest({...cfg,audioProfile:'sound'},rounds).events.every(e=>e.key),'Effects-only profile');
 const modeCode=cut('function musicFirst()','function play()');
 const unlockCode=cut('unlock(){','cancel(){');
 const musicTest=new Function('settings',modeCode+`
 let requests=[],type='playback',prepares=0,contexts=0,order=[];
 const navigator={audioSession:{get type(){return type},set type(v){type=v;requests.push(v);order.push(v)}}};
 class C{constructor(){contexts++;order.push('context');this.state='running';this.destination={};}createDynamicsCompressor(){return {threshold:{},ratio:{},connect(){}};}}
 const window={AudioContext:C};
 const audio={ctx:null,prepareMedia(){prepares++},`+unlockCode+`};
 audio.unlock();audio.session('playback');audio.session('transient');
 return {requests,prepares,contexts,order,music:musicFirst(),background:backgroundCues(),unified:unifiedEnabled()};
 `);
 const legacy=musicTest({continuousAudio:true,backgroundAudio:true,duck:true});
 ok(legacy.music&&!legacy.background&&!legacy.unified,'Older preferences default to music-first; background and continuous bypassed');
 ok(legacy.prepares===0&&legacy.contexts===1&&legacy.requests.join(',')==='ambient'&&legacy.order.join(',')==='ambient,context','Music-first sets ambient before audio context, never prepares media or requests exclusive playback');
 const experiment=musicTest({musicFirst:false,continuousAudio:true,backgroundAudio:true,duck:true});
 ok(experiment.prepares===1&&experiment.unified&&experiment.background&&experiment.requests.includes('playback'),'Experimental mode remains explicitly available');
 return checks;
}
const checks=run(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
for(const name of checks)console.log('PASS '+name);
