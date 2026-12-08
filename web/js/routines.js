/* ---------- routines list ---------- */
const rTotal=r=>r.steps.reduce((a,s)=>a+(+s.sec||0),0);
let RV='all';
$('#rView').onclick=e=>{const b=e.target.closest('[data-v]');if(b){RV=b.dataset.v;renderRoutines()}};
function routineCard(r,o={}){const col=S.rcol?.[r.id],dn=rDone(r),nd=r.steps.filter(s=>dn.has(s.id)).length;return `<div class="rcard" data-ropen="${r.id}"><div class="rhead"><button class="tg ${col?'shut':''}" data-rcol="${r.id}" aria-label="${col?'Show steps':'Hide steps'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><div class="rtt"><h3>${esc(r.name)}</h3><div class="rmeta">${r.time&&!o.noTime?esc(r.time)+' · ':''}${daysLabel(r)&&daysLabel(r)!=='Daily'?esc(daysLabel(r))+' · ':''}${Math.round(rTotal(r)/60)}m · ${nd?(nd===r.steps.length?'<b class="alld">All done today</b>':`${nd}/${r.steps.length} done`):`${r.steps.length} steps`}</div></div><div class="racts"><button class="edb" data-short="${r.id}">${r.short?.length?'<svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:currentColor"><path d="M7 5v14l12-7z"/></svg>Short · '+Math.round(shortTotal(r)/60)+'m':'+ Short'}</button><button class="play" data-play="${r.id}" aria-label="Start ${esc(r.name)}">${IC.play}</button></div></div>
  ${col?'':`<ul class="steps">${r.steps.map(s=>stepRow(r,s,dn)).join('')}</ul>`}</div>`}
function renderRoutines(){
  const L=$('#routineList'),act=S.routines.filter(r=>!r.archived&&(RV==='all'||(RV==='sched'?!!r.time:!r.time))),arc=S.routines.filter(r=>r.archived);document.querySelectorAll('#rView button').forEach(b=>b.classList.toggle('on',b.dataset.v===RV));$('#rSub').textContent=`${act.length} routine${act.length===1?'':'s'} · tap one to open`;
  let out=act.map(r=>routineCard(r)).join('')||`<div class="empty">${RV==='sched'?'No scheduled routines. Give a routine a start time to see it here.':RV==='flex'?'No flexible routines. Routines without a start time show here.':'No routines yet. Add one, like a morning routine.'}</div>`;
  if(arc.length)out+=`<details class="donebox"><summary>Archived (${arc.length})</summary>${arc.map(r=>`<div class="task"><div class="tb"><div class="tt">${esc(r.name)}</div><div class="tm">${r.steps.length} steps</div></div><button class="edb" data-unarc="${r.id}">Unarchive</button></div>`).join('')}</details>`;
  L.innerHTML=out;
}
const rDone=r=>{const x=S.rdone?.[r.id];return new Set(x&&x.d===today()?x.ids:[])};
const setDone=(rid,sid,on)=>{S.rdone=S.rdone||{};const t=today();let x=S.rdone[rid];if(!x||x.d!==t)x=S.rdone[rid]={d:t,ids:[]};x.ids=x.ids.filter(i=>i!==sid);if(on)x.ids.push(sid);save()};
const stepRow=(r,s,dn)=>`<li class="${dn.has(s.id)?'sdone':''}"><button class="sck ${dn.has(s.id)?'on':''}" data-sck="${r.id}|${s.id}" aria-label="Mark ${esc(s.name)} done">${dn.has(s.id)?IC.check:''}</button><span class="sn">${esc(s.name)}</span>${s.auto&&s.sec?`<span class="ai" title="Auto-next: goes to the next step by itself">${IC.auto}</span>`:''}<span class="m">${fm(s.sec)}</span></li>`;
const shortSteps=r=>(r.short||[]).map(x=>{const s=r.steps.find(y=>y.id===x.id);return s?{...s,sec:x.sec}:null}).filter(Boolean);
const shortTotal=r=>shortSteps(r).reduce((a,s)=>a+s.sec,0);
$('#routineList').addEventListener('click',e=>{const rc=e.target.closest('[data-rcol]');if(rc){S.rcol=S.rcol||{};S.rcol[rc.dataset.rcol]=!S.rcol[rc.dataset.rcol];save();renderRoutines();return}
  const p=e.target.closest('[data-play]');if(p){startRoutine(p.dataset.play);return}
  const sc=e.target.closest('[data-sck]');if(sc){toggleStep(sc);return}
  const sh=e.target.closest('[data-short]');if(sh){const r=S.routines.find(x=>x.id===sh.dataset.short);if(r.short?.length)startRoutine(r.id,true);else editShort(r.id);return}
  const ua=e.target.closest('[data-unarc]');if(ua){S.routines.find(x=>x.id===ua.dataset.unarc).archived=false;save();renderRoutines();return}
  const o=e.target.closest('[data-ropen]');if(o)routineDetail(o.dataset.ropen)});
dragSort($('#routineList'),{rowSel:'.rcard',findList:()=>$('#routineList'),onDrop:()=>{const ids=[...document.querySelectorAll('#routineList .rcard')].map(e=>e.dataset.ropen);const vis=S.routines.filter(r=>ids.includes(r.id));const slots=S.routines.map((r,i)=>ids.includes(r.id)?i:-1).filter(i=>i>=0);const sorted=ids.map(id=>vis.find(r=>r.id===id));const out=S.routines.slice();slots.forEach((s,k)=>out[s]=sorted[k]);S.routines=out;save();renderRoutines()}});
function toggleStep(b){const[rid,sid]=b.dataset.sck.split('|');const on=!b.classList.contains('on');setDone(rid,sid,on);b.classList.toggle('on',on);b.innerHTML=on?IC.check:'';b.closest('li').classList.toggle('sdone',on);renderRoutines();if(S.tab==='today')renderToday()}
function routineDetail(id){const r=S.routines.find(x=>x.id===id);if(!r)return;const tot=rTotal(r),st=r.time?toMin(r.time):null;
  openSheet(`<div class="dhead"><h3 style="margin:0">${esc(r.name)}</h3><button class="ib" id="rdMore" aria-label="More">${IC.more}</button><div class="menu" id="rdMenu" hidden><button data-m="edit">Edit routine</button><button data-m="dup">Duplicate</button><button data-m="arc">Archive</button><button data-m="del" class="danger">Delete</button></div></div>
  <p class="sub" style="margin:2px 0 10px">${st!==null?`${fromMin(st)} – ${fromMin((st+Math.round(tot/60))%1440)} · `:''}${Math.round(tot/60)}m · ${r.steps.length} steps</p>
  <button class="shortbtn" id="rdShort">${r.short?.length?`Short · ${shortSteps(r).length} steps · ${Math.round(shortTotal(r)/60)}m`:'+ Short version'}</button>
  <ul class="steps" id="rdSteps" style="margin-top:8px">${(()=>{const dn=rDone(r);return r.steps.map(s=>stepRow(r,s,dn)).join('')})()}</ul>
  <div class="act" style="margin-top:16px">${r.short?.length?`<button class="ghost" id="rdGoShort">${IC.resume}Start short</button>`:''}<button class="yb grow" id="rdGo" style="justify-content:center;min-height:52px">${IC.resume}Start timer · ends ${hhmm(Date.now()+tot*1000)}</button></div>`);
  const menu=$('#rdMenu');$('#rdMore').onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden};sheet.addEventListener('click',e=>{if(!e.target.closest('#rdMenu,#rdMore'))menu.hidden=true});
  menu.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
    if(m==='edit')editRoutine(r.id);
    if(m==='dup'){const c=JSON.parse(JSON.stringify(r));c.id=nid();c.name=r.name+' (copy)';c.steps.forEach(s=>{const old=s.id;s.id=nid();(c.short||[]).forEach(x=>{if(x.id===old)x.id=s.id})});S.routines.splice(S.routines.indexOf(r)+1,0,c);save();closeSheet();render()}
    if(m==='arc'){r.archived=true;save();closeSheet();render()}
    if(m==='del'){if(b.dataset.sure){S.routines=S.routines.filter(x=>x!==r);save();closeSheet();render()}else{b.dataset.sure=1;b.textContent='Tap again to delete'}}};
  $('#rdSteps').onclick=e=>{const sc=e.target.closest('[data-sck]');if(sc)toggleStep(sc)};
  $('#rdShort').onclick=()=>editShort(r.id);
  $('#rdGo').onclick=()=>{closeSheet();startRoutine(r.id)};const gs=$('#rdGoShort');if(gs)gs.onclick=()=>{closeSheet();startRoutine(r.id,true)}}
function editShort(id){const r=S.routines.find(x=>x.id===id);const cur=new Map((r.short||[]).map(x=>[x.id,x.sec]));const has=cur.size>0;
  const st=r.steps.map(s=>({id:s.id,name:s.name,on:has?cur.has(s.id):true,sec:cur.get(s.id)??s.sec}));
  const draw=()=>{const on=st.filter(s=>s.on);SH2.open(`<h3 style="margin-bottom:4px">Short version</h3><p class="sub" style="margin:0 0 10px">On busy days, go short instead of skipping.</p>
    <div class="pick">${st.map((s,i)=>`<label class="${s.on?'':'off'}"><input type="checkbox" data-i="${i}" ${s.on?'checked':''}>${esc(s.name)}<button class="dchip" data-d="${i}" style="margin-left:auto">${fsec(s.sec)}</button></label>`).join('')}</div>
    <p class="sub" style="text-align:center;margin:12px 0 0">${on.length} steps · ${Math.round(on.reduce((a,s)=>a+s.sec,0)/60)} min</p>
    <div class="act">${has?'<button class="ghost danger" id="shRm">Remove</button>':''}<span class="grow"></span><button class="ghost" id="shNo">Cancel</button><button class="yb" id="shOk">Done</button></div>`);
    sheet2.querySelector('.pick').onclick=e=>{const d=e.target.closest('[data-d]');if(d){e.preventDefault();const s=st[+d.dataset.d];pickDuration(s.sec,v=>{s.sec=v;draw()})}};
    sheet2.querySelector('.pick').onchange=e=>{const i=e.target.dataset.i;if(i===undefined)return;st[+i].on=e.target.checked;draw()};
    $('#shNo').onclick=()=>SH2.close();const rm=$('#shRm');if(rm)rm.onclick=()=>{r.short=[];save();SH2.close();refresh()};
    $('#shOk').onclick=()=>{r.short=st.filter(s=>s.on).map(s=>({id:s.id,sec:s.sec}));save();SH2.close();refresh()}};
  const refresh=()=>{render();if(scrim.classList.contains('show')&&$('#rdShort'))routineDetail(id)};
  draw()}
$('#addRoutine').onclick=()=>editRoutine(null);

/* ---------- duration picker ---------- */
function pickDuration(sec,cb){
  const P=[180,300,600,900,1800,3600];
  const draw=v=>{SH3.open(`<h3>Duration</h3><div class="presets">${P.map(p=>`<button data-p="${p}" class="${p===v?'on':''}">${p?fsec(p):'No limit'}</button>`).join('')}</div>
    <div class="mmss"><label><input id="dm" type="number" min="0" max="600" value="${Math.floor(v/60)}" aria-label="Minutes"><span>min</span></label><b style="font-size:28px">:</b><label><input id="ds" type="number" min="0" max="59" step="5" value="${v%60}" aria-label="Seconds"><span>sec</span></label></div>
    <div class="act"><span class="grow"></span><button class="ghost" id="dNo">Cancel</button><button class="yb" id="dOk">Done</button></div>`);
    sheet3.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{cb(+b.dataset.p);SH3.close()});
    $('#dNo').onclick=()=>SH3.close();
    $('#dOk').onclick=()=>{const v2=Math.max(0,(+$('#dm').value||0)*60+Math.min(59,+$('#ds').value||0));cb(v2);SH3.close()}};
  draw(sec);
}

/* ---------- routine editor ---------- */
let draft=null,qSec=300;
const WD=[[1,'M'],[2,'T'],[3,'W'],[4,'T'],[5,'F'],[6,'S'],[0,'S']],WDN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const rDays=r=>Array.isArray(r.days)?r.days:(r.time?[0,1,2,3,4,5,6]:[]);
const routineOn=(r,day)=>!r.archived&&rDays(r).includes(pd(day).getDay());
function daysLabel(r){const a=[...rDays(r)].sort();if(!a.length)return'';if(a.length===7)return'Daily';if(a.join()==='1,2,3,4,5')return'Weekdays';if(a.join()==='0,6')return'Weekends';return WD.filter(([d])=>a.includes(d)).map(([d])=>WDN[d]).join(', ')}
function editRoutine(id){
  const r=S.routines.find(x=>x.id===id);
  draft=r?JSON.parse(JSON.stringify(r)):{id:nid(),name:'',time:'',autoAll:true,voiceHalf:false,voice30:true,music:'',steps:[]};
  draft._exists=!!r;qSec=300;drawRoutineSheet();
}
const libFind=n=>S.stepLib.find(x=>x.name.toLowerCase()===n.trim().toLowerCase());
function drawRoutineSheet(){
  const d=draft;
  openSheet(`<h3>${d._exists?'Edit routine':'New routine'}</h3>
  <div class="two"><label class="fld">Name<input id="rName" value="${esc(d.name)}" placeholder="Morning routine" ${d._exists?'':'data-focus'}></label><label class="fld">Start time<input id="rTime" type="time" value="${esc(d.time)}"></label></div>
  <div class="fld" style="margin-top:2px">Repeat on<div class="dayp" id="rDays">${WD.map(([i,l])=>`<button type="button" data-d="${i}" class="${rDays(d).includes(i)?'on':''}" aria-label="${WDN[i]}">${l}</button>`).join('')}</div><small class="sub" id="rDaysHint" style="margin:4px 0 0"></small></div>
  <div class="grp" style="margin-top:6px"><h2>Steps</h2><span class="c">${d.steps.length} · ${Math.round(rTotal(d)/60)} min</span><span class="sp"></span><button class="lk" id="fromSaved" style="font-size:14px;min-height:36px">+ From saved steps</button></div>
  <div class="rsteps" id="rSteps">${d.steps.map(s=>`<div class="srow" data-id="${s.id}"><span class="grip" aria-label="Hold and drag to reorder">${IC.grip}</span><input class="nm" data-k="name" value="${esc(s.name)}" aria-label="Step name"><button class="dchip" data-dur>${fsec(s.sec)}</button><button class="anx ${s.auto?'on':''}" data-anx aria-pressed="${s.auto}" title="Go to the next step automatically">Auto-next</button><button class="xb" data-del aria-label="Remove step">×</button></div>`).join('')||'<div class="empty" style="padding:12px">Add your first step below.</div>'}</div>
  <div class="qbar"><input id="qName" placeholder="Add a step…" autocomplete="off" ${d._exists?'':''}><button class="dchip" id="qDur">${fsec(qSec)}</button><button class="yb" id="qAdd" style="min-height:40px;padding:0 14px">Add</button></div>
  <div class="sugg" id="sugg"></div>
  <div class="setc">
   <label class="srx"><span>Auto start all<small>Every step moves on by itself</small></span><input type="checkbox" class="swi" id="rAuto" ${d.steps.length&&d.steps.every(s=>s.auto)?'checked':''}></label>
   <label class="srx"><span>Voice at halftime</span><input type="checkbox" class="swi" id="vHalf" ${d.voiceHalf?'checked':''}></label>
   <label class="srx"><span>Voice at 30 sec left</span><input type="checkbox" class="swi" id="v30" ${d.voice30?'checked':''}></label>
   <div class="srx"><span>Music</span><button class="edb" id="rMusic">${d.music?esc(mName(d.music)):'Choose'}</button></div>
  </div>
  <div class="act">${d._exists?'<button class="ghost danger" id="rDel">Delete</button>':''}<span class="grow"></span><button class="ghost" id="rCancel">Cancel</button><button class="yb" id="rSave">Save</button></div>`);
  const dHint=()=>{const a=rDays(d);$('#rDaysHint').textContent=!a.length?'Not shown in Today or Calendar':a.length===7?'Shows in Today every day':'Shows in Today on '+daysLabel(d)};
  const dPaint=()=>{const a=rDays(d);sheet.querySelectorAll('#rDays [data-d]').forEach(b=>b.classList.toggle('on',a.includes(+b.dataset.d)));dHint()};dHint();
  $('#rDays').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;const k=+b.dataset.d,a=new Set(rDays(d));a.has(k)?a.delete(k):a.add(k);d.days=[...a];dPaint()};
  $('#rTime').addEventListener('change',()=>{const had=d.time;d.time=$('#rTime').value;if(!Array.isArray(d.days)&&!had)dPaint();else dHint()});
  const sync=()=>{d.name=$('#rName').value;d.time=$('#rTime').value;
    sheet.querySelectorAll('.srow').forEach(row=>{const s=d.steps.find(x=>x.id===row.dataset.id);if(!s)return;s.name=row.querySelector('[data-k=name]').value})};
  d._sync=sync;
  const cont=$('#rSteps');
  cont.addEventListener('click',e=>{const row=e.target.closest('.srow');if(!row)return;const s=d.steps.find(x=>x.id===row.dataset.id);
    if(e.target.closest('[data-del]')){sync();d.steps=d.steps.filter(x=>x!==s);drawRoutineSheet()}
    if(e.target.closest('[data-anx]')){sync();s.auto=!s.auto;const b=e.target.closest('[data-anx]');b.classList.toggle('on',s.auto);b.setAttribute('aria-pressed',s.auto);$('#rAuto').checked=d.steps.length>0&&d.steps.every(x=>x.auto)}
    if(e.target.closest('[data-dur]')){sync();pickDuration(s.sec,v=>{s.sec=v;drawRoutineSheet()})}});
  dragSort(cont,{rowSel:'.srow',findList:()=>cont,onDrop:()=>{sync();const ids=[...cont.querySelectorAll('.srow')].map(r=>r.dataset.id);d.steps.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));drawRoutineSheet()},before:sync});
  /* quick add + saved steps */
  const q=$('#qName');
  const addStep=(name,sec)=>{name=name.trim();if(!name)return;sync();d.steps.push({id:nid(),name,sec,auto:false});drawRoutineSheet();setTimeout(()=>$('#qName').focus(),30)};
  const drawSugg=()=>{const v=q.value.trim().toLowerCase();const used=new Set(d.steps.map(s=>s.name.toLowerCase()));
    const list=v?S.stepLib.filter(x=>x.name.toLowerCase().includes(v)&&x.name.toLowerCase()!==v&&!used.has(x.name.toLowerCase())).slice(0,5):[];
    $('#sugg').innerHTML=list.map(x=>`<button data-s="${esc(x.name)}" data-sec="${x.sec}"><b>${esc(x.name)}</b><span>${fsec(x.sec)}</span></button>`).join('');$('#sugg').style.display=list.length?'':'none'};
  q.addEventListener('input',()=>{const m=libFind(q.value);if(m){qSec=m.sec;$('#qDur').textContent=fsec(qSec)}drawSugg()});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addStep(q.value,qSec)}});
  $('#sugg').onclick=e=>{const b=e.target.closest('[data-s]');if(b)addStep(b.dataset.s,+b.dataset.sec)};
  $('#qAdd').onclick=()=>addStep(q.value,qSec);
  $('#qDur').onclick=()=>pickDuration(qSec,v=>{qSec=v;$('#qDur').textContent=fsec(v)});
  drawSugg();
  $('#fromSaved').onclick=()=>{sync();pickSaved(new Set(d.steps.map(s=>s.name.toLowerCase())),arr=>{arr.forEach(x=>d.steps.push({id:nid(),name:x.name,sec:x.sec,auto:false}));drawRoutineSheet()})};
  $('#rAuto').onchange=e=>{sync();d.steps.forEach(s=>s.auto=e.target.checked);sheet.querySelectorAll('[data-anx]').forEach(c=>c.classList.toggle('on',e.target.checked))};
  $('#rMusic').onclick=()=>musicPicker(d.music,u=>{d.music=u;$('#rMusic').textContent=u?mName(u):'Choose'});
  $('#vHalf').onchange=e=>{d.voiceHalf=e.target.checked};
  $('#v30').onchange=e=>{d.voice30=e.target.checked};
  $('#rCancel').onclick=closeSheet;
  if(d._exists)$('#rDel').onclick=e=>{if(e.currentTarget.dataset.sure){S.routines=S.routines.filter(x=>x.id!==d.id);save();closeSheet();render()}else{e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete'}};
  $('#rSave').onclick=()=>{sync();if(q.value.trim())d.steps.push({id:nid(),name:q.value.trim(),sec:qSec,auto:false});
    d.name=d.name.trim()||'Routine';d.steps=d.steps.filter(s=>s.name.trim());if(!d.steps.length){q.focus();return}
    d.steps.slice().reverse().forEach(s=>{S.stepLib=S.stepLib.filter(x=>x.name.toLowerCase()!==s.name.trim().toLowerCase());S.stepLib.unshift({name:s.name.trim(),sec:s.sec})});S.stepLib=S.stepLib.slice(0,80);
    if(d.music)addMusic(d.music);const out={...d};delete out._exists;delete out._sync;
    const i=S.routines.findIndex(x=>x.id===d.id);if(i<0)S.routines.push(out);else S.routines[i]=out;save();closeSheet();render()};
}

/* ---------- audio + voice ---------- */
let AC=null;
const chime=(f=880)=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;[f,f*1.5].forEach((fr,k)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=fr;o.type='sine';g.gain.setValueAtTime(0,t+k*.18);g.gain.linearRampToValueAtTime(.25,t+k*.18+.02);g.gain.exponentialRampToValueAtTime(.001,t+k*.18+.9);o.connect(g).connect(AC.destination);o.start(t+k*.18);o.stop(t+k*.18+1)})}catch(e){}};
let VOICE=null;const pickVoice=()=>{try{const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));const pref=['Google US English','Samantha','Microsoft Aria','Microsoft Jenny','Microsoft Zira','Karen','Victoria','Susan','Hazel','Google UK English Female','Female'];for(const p of pref){const v=vs.find(x=>x.name.includes(p));if(v){VOICE=v;return}}VOICE=vs[0]||null}catch(e){}};
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
const say=txt=>{try{const u=new SpeechSynthesisUtterance(txt);u.lang='en-US';if(VOICE)u.voice=VOICE;u.pitch=1.1;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
let wake=null;
const keepAwake=async on=>{try{if(on&&!wake&&navigator.wakeLock){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}if(!on&&wake){await wake.release();wake=null}}catch(e){}};

/* ---------- player ---------- */
let P=null;const C=2*Math.PI*44;$('#pArc').style.strokeDasharray=C;
function startRoutine(id,short){const r=S.routines.find(x=>x.id===id);if(!r||!r.steps.length)return;let list=short&&r.short?.length?shortSteps(r):r.steps;const dn=rDone(r),left=list.filter(s=>!dn.has(s.id));if(left.length)list=left;
  chime(660);
  P={r,steps:list.map(s=>({...s,ms:s.sec*1000})),i:0,doneN:0,t0:Date.now(),paused:0,pauseAt:0,flags:{},started:Date.now()};
  $('#pFin').style.display='none';$('#pMain').style.display='contents';if(!$('#player').classList.contains('show'))histPush();$('#player').classList.add('show');keepAwake(true);beginStep();drawPlayer()}
const stepEl=()=>P.paused?P.pauseAt-P.t0:Date.now()-P.t0;
function beginStep(){P.t0=Date.now();P.paused=0;P.flags={};const s=P.steps[P.i];$('#pName').textContent=s.name;if(!P.mute)say(s.name)}
const autoOn=s=>s.auto&&s.ms>0;
function nextStep(skipped){P.doneN+=skipped?0:1;if(!skipped&&P.steps[P.i])setDone(P.r.id,P.steps[P.i].id,true);P.i++;if(P.i>=P.steps.length){finish();return}chime(880);beginStep();drawPlayer()}
function finish(){const mins=Math.round((Date.now()-P.started)/60000);$('#pMain').style.display='none';$('#pFin').style.display='block';$('#pFinTxt').textContent=`${P.r.name}: ${P.doneN} of ${P.steps.length} steps in ${mins} min.`;if(!P.mute)say('Routine complete. Nice work.');chime(990);keepAwake(false);P.over=true;drawProg()}
function drawProg(){$('#pProg').innerHTML=P.steps.map((s,i)=>`<i class="${i<P.i||P.over?'d':''}"></i>`).join('');$('#pCount').textContent=P.over?'':`${P.i+1}/${P.steps.length}`}
function drawPlayer(){if(!P)return;drawProg();const s=P.steps[P.i];
  $('#pDur').textContent=s.ms?fsec(Math.round(s.ms/1000)):'No limit';{const on=!!s.auto;const b=$('#pAuto');b.textContent=on?'On':'Off';b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=!s.ms;b.title=s.ms?'Tap to switch auto-next for this step':'No time limit on this step'}
  const nx=P.steps[P.i+1];$('#pNext').textContent=nx?`Next: ${nx.name}`:'This is the last step';
  $('#pPause').innerHTML=P.paused?IC.resume:IC.pause;$('#pPause').setAttribute('aria-label',P.paused?'Resume':'Pause');
  $('#pTools').innerHTML=`<div class="tog"><button id="pVoice" class="${P.mute?'':'on'}">Voice</button><button id="pHalf" class="${P.r.voiceHalf?'on':''}">At halftime</button><button id="p30" class="${P.r.voice30?'on':''}">30 sec left</button><button id="pSnd" class="${P.showSnd||SND.cur?'on':''}">≋ ${SND.cur?SNDL[SND.cur]:'Sounds'}</button><button id="pMus" class="${P.showMusic?'on':''}" title="${(P.r.music||S.music)?'Show or hide the music player':'Choose music for this routine'}">${(P.r.music||S.music)&&mThumb(P.r.music||S.music)?mthumbHtml(P.r.music||S.music,'mth xs'):'♪ '}${esc((P.r.music||S.music)?mName(P.r.music||S.music):'Add music')}</button></div>`;
  const live=()=>S.routines.find(x=>x.id===P.r.id);
  $('#pSnd').onclick=()=>{P.showSnd=!P.showSnd;drawPlayer()};$('#pSound').innerHTML=P.showSnd?soundRow():'';
  $('#pVoice').onclick=()=>{P.mute=!P.mute;if(P.mute)try{speechSynthesis.cancel()}catch(e){}drawPlayer()};
  $('#pHalf').onclick=()=>{P.r.voiceHalf=!P.r.voiceHalf;const r=live();if(r){r.voiceHalf=P.r.voiceHalf;save()}drawPlayer()};
  $('#p30').onclick=()=>{P.r.voice30=!P.r.voice30;const r=live();if(r){r.voice30=P.r.voice30;save()}drawPlayer()};
  const live2=()=>S.routines.find(x=>x.id===P.r.id);const setPM=u=>{P.r.music=u;const r=live2();if(r){r.music=u;save()}P.showMusic=!!u;$('#pMusic').dataset.k='x';drawPlayer()};
  $('#pMus').onclick=()=>{const m=P.r.music||S.music;if(!/^https:\/\//.test(m)){musicPicker('',setPM);return}P.showMusic=!P.showMusic;drawPlayer()};
  const mu=P.r.music||S.music,box=$('#pMusic'),key=P.showMusic?mu:'';
  if(box.dataset.k!==key){box.dataset.k=key;const em=P.showMusic&&embedUrl(mu);box.innerHTML=P.showMusic?(em?`<iframe src="${esc(em.src)}" height="${em.h}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" title="Music"></iframe>`:'')+(isMix(mu)?mixNote:'')+`<p class="note" style="text-align:center"><a href="${esc(mu)}" target="_blank" rel="noopener">Open in new tab</a> · <button class="lk" id="pmChange">Change link</button></p>`:'';
    const ch=$('#pmChange');if(ch)ch.onclick=()=>musicPicker(mu,u=>{P.r.music=u;const r=S.routines.find(x=>x.id===P.r.id);if(r){r.music=u;save()}P.showMusic=!!u;box.dataset.k='x';drawPlayer()})}
  tickPlayer()}
function tickPlayer(){if(!P||P.over)return;const s=P.steps[P.i],el=stepEl();
  if(!s.ms){$('#pTime').textContent=clock(el);$('#pTime').classList.remove('over');$('#pArc').style.strokeDashoffset=0;const rest=P.steps.slice(P.i+1).reduce((a,x)=>a+x.ms,0);$('#pEnd').textContent=hhmm(Date.now()+rest);return}
  const rem=s.ms-el,t=$('#pTime');t.textContent=(rem<0?'+':'')+clock(Math.abs(rem));t.classList.toggle('over',rem<0);
  $('#pArc').style.strokeDashoffset=C*(1-Math.max(0,rem)/s.ms);
  const rest=P.steps.slice(P.i+1).reduce((a,x)=>a+x.ms,0);$('#pEnd').textContent=hhmm(Date.now()+Math.max(0,rem)+rest);
  if(P.paused)return;const v=m=>{if(!P.mute)say(m)};
  if(P.r.voiceHalf&&!P.flags.h&&s.ms>=120000&&rem<=s.ms/2){P.flags.h=1;v('Halfway there')}
  if(P.r.voice30&&!P.flags.t&&s.ms>60000&&rem<=30000){P.flags.t=1;v('Thirty seconds left')}
  if(rem<=0&&!P.flags.e){P.flags.e=1;if(autoOn(s))nextStep(false);else{chime(520);v('Time is up. Tap the check when you are done.')}}}
$('#pPause').onclick=()=>{if(!P)return;if(P.paused){P.t0+=Date.now()-P.pauseAt;P.paused=0}else{P.paused=1;P.pauseAt=Date.now()}drawPlayer()};
$('#pAuto').onclick=()=>{if(!P||P.over)return;const s=P.steps[P.i];if(!s.ms)return;s.auto=!s.auto;const r=S.routines.find(x=>x.id===P.r.id),rs=r?.steps.find(x=>x.id===s.id);if(rs){rs.auto=s.auto;save()}if(s.auto&&s.ms-stepEl()<=0){P.flags.e=0}drawPlayer()};
$('#pDone').onclick=()=>P&&!P.over&&nextStep(false);
$('#pPlus').onclick=()=>{if(!P)return;const s=P.steps[P.i];if(!s.ms)return;s.ms+=60000;P.flags.e=0;drawPlayer()};
$('#pMinus').onclick=()=>{if(!P)return;const s=P.steps[P.i];if(!s.ms)return;s.ms=Math.max(60000,s.ms-60000);drawPlayer()};
$('#pSkip').onclick=()=>{if(!P||P.over)return;openSheet(`<h3>Skip this step?</h3><button class="opt" id="skEnd">Move it to the end</button><button class="opt" id="skSkip">Skip</button><button class="opt" id="skNo">Cancel</button>`);
  $('#skEnd').onclick=()=>{const s=P.steps.splice(P.i,1)[0];s.ms=s.sec*1000;P.steps.push(s);P.i--;closeSheet();nextStep(true)};
  $('#skSkip').onclick=()=>{closeSheet();nextStep(true)};$('#skNo').onclick=closeSheet};
const closePlayer=()=>{if($('#player').classList.contains('show')&&!backing)histPop();setTimeout(renderRoutines,0);$('#player').classList.remove('show');P=null;sndStop();$('#pSound').innerHTML='';$('#pMusic').innerHTML='';$('#pMusic').dataset.k='';keepAwake(false);try{speechSynthesis.cancel()}catch(e){}};
$('#pClose').onclick=closePlayer;$('#pFinBtn').onclick=closePlayer;

