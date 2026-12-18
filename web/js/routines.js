/* ---------- routines list ---------- */
const rTotal=r=>r.steps.reduce((a,s)=>a+(+s.sec||0),0);
let RV='all',RC='';
const rcat=id=>S.rcats.find(c=>c.id===id);
const catOk=x=>!RC||x.cat===RC;
$('#rView').onclick=e=>{const b=e.target.closest('[data-v]');if(b){RV=b.dataset.v;renderRoutines()}};
function routineCard(r,o={}){const col=S.rcol?.[r.id],dn=o.plain?new Set():rDone(r),c=rcat(r.cat),nd=r.steps.filter(s=>dn.has(s.id)).length;return `<div class="rcard" data-ropen="${r.id}"><div class="rhead"><button class="tg ${col?'shut':''}" data-rcol="${r.id}" aria-label="${col?'Show steps':'Hide steps'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><div class="rtt"><h3>${esc(r.name)}</h3><div class="rmeta">${c?`<span class="rct" style="--c:${esc(c.color)}">${esc(c.name)}</span>`:''}${r.time&&!o.noTime?esc(r.time)+' · ':''}${daysLabel(r)&&daysLabel(r)!=='Daily'?esc(daysLabel(r))+' · ':''}<b class="rdur">${hm(Math.round(rTotal(r)/60))}</b>${nd?(nd===r.steps.length?'<b class="alld">All done today</b>':`${nd}/${r.steps.length} done`):`${r.steps.length} step${r.steps.length===1?"":"s"}`}</div></div><div class="racts"><button class="edb" data-short="${r.id}">${r.short?.length?'<svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:currentColor"><path d="M7 5v14l12-7z"/></svg>Short · '+hm(Math.round(shortTotal(r)/60)):'+ Short'}</button><button class="play" data-play="${r.id}" aria-label="Start ${esc(r.name)}">${IC.play}</button></div></div>
  ${col?'':`<ul class="steps">${r.steps.map(s=>stepRow(r,s,dn,o.plain)).join('')}</ul>`}</div>`}
const rCols=()=>!isDesk()?1:matchMedia('(min-width:1440px)').matches?3:2;
function renderRoutines(){
  const L=$('#routineList'),viewOk=r=>RV==='all'||(RV==='sched'?!!r.time:!r.time),act=S.routines.filter(r=>!r.archived&&viewOk(r)&&catOk(r)),arc=S.routines.filter(r=>r.archived);
  if(RC&&!rcat(RC))RC='';renderRcats();document.querySelectorAll('#rView button').forEach(b=>b.classList.toggle('on',b.dataset.v===RV));$('#rSub').textContent=`${act.length} routine${act.length===1?'':'s'} · tap one to open`;
  /* on a computer: two or three height-balanced columns */
  const cards=act.map(r=>routineCard(r)),n=isDesk()&&act.length?Math.max(2,Math.min(act.length,rCols())):1;/* fill the width: 2 or 3 routines spread to the right edge; a single one keeps half width, not the whole page */
  let listHtml='';
  if(n>1){const cols=Array.from({length:n},()=>({h:0,html:''}));
    act.forEach((r,i)=>{const c=cols.reduce((a,b)=>b.h<a.h?b:a);c.h+=2+(S.rcol?.[r.id]?0:r.steps.length);c.html+=cards[i]});
    listHtml=`<div class="rcols" style="--rcols:${n}">${cols.map(c=>`<div class="rcol">${c.html}</div>`).join('')}</div>`}
  else listHtml=cards.join('');
  let out=listHtml||`<div class="empty">${RV==='sched'?'No scheduled routines. Give a routine a start time to see it here.':RV==='flex'?'No flexible routines. Routines without a start time show here.':'No routines yet. Add one, or <button class="lk" data-tplopen>start from a template</button>.'}</div>`;
  if(arc.length)out+=`<details class="donebox"><summary>Archived (${arc.length})</summary>${arc.map(r=>`<div class="task"><div class="tb"><div class="tt">${esc(r.name)}</div><div class="tm">${r.steps.length} step${r.steps.length===1?"":"s"}</div></div><button class="edb" data-unarc="${r.id}">Unarchive</button></div>`).join('')}</details>`;
  const acts=S.acts.filter(a=>viewOk(a)&&catOk(a));
  const shut=!S.actsOpen;/* hidden by default */
  out+=`<div class="grp"><button class="tg ${shut?'shut':''}" data-actcol aria-label="${shut?'Show activities':'Hide activities'}" aria-expanded="${!shut}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><h2>Activities</h2><span class="c">${acts.length||''}</span><span class="sp"></span><button class="tg" data-newact aria-label="Add activity" title="Add activity"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M12 5v14M5 12h14"/></svg></button></div>`+(shut?'':`<div class="actl" style="--rcols:${isDesk()?Math.max(2,n):1}">${acts.map(actRow).join('')||`<div class="empty">One timed step, like laundry or a walk. Play it on its own, schedule it, or add it to a routine.</div>`}</div>`);
  L.innerHTML=out;
}
/* category chips above the list (only when categories exist) */
function renderRcats(){const el=$('#rCats');if(!el)return;if(!S.rcats.length){el.innerHTML='';el.hidden=true;return}el.hidden=false;
  el.innerHTML=`<button class="pill ${RC?'':'on'}" data-rc="">All</button>${S.rcats.map(c=>`<button class="pill ${RC===c.id?'on':''}" data-rc="${c.id}"><span class="cdot" style="background:${esc(c.color)}"></span>${esc(c.name)}</button>`).join('')}<button class="pill ghostp" data-rcedit>Edit</button>`}
$('#rCats').onclick=e=>{if(e.target.closest('[data-rcedit]')){manageCats();return}const b=e.target.closest('[data-rc]');if(!b)return;RC=b.dataset.rc;renderRoutines()};
const rDone=r=>{const x=S.rdone?.[r.id];return new Set(x&&x.d===today()?x.ids:[])};
const setDone=(rid,sid,on)=>{S.rdone=S.rdone||{};const t=today();let x=S.rdone[rid];if(!x||x.d!==t)x=S.rdone[rid]={d:t,ids:[]};const had=x.ids.includes(sid),before=x.ids.length;x.ids=x.ids.filter(i=>i!==sid);if(on)x.ids.push(sid);if(had!==on)logActivity('step',on?1:-1);
  /* a routine (or activity) counts once a day as soon as any step is done, so skipping some steps still counts */
  if(!before&&x.ids.length)logActivity('routine',1);else if(before&&!x.ids.length)logActivity('routine',-1);save()};
const stepRow=(r,s,dn,plain)=>`<li class="${dn.has(s.id)?'sdone':''}">${plain?'<span class="sck ghostck" aria-hidden="true"></span>':`<button class="sck ${dn.has(s.id)?'on':''}" data-sck="${r.id}|${s.id}" aria-label="Mark ${esc(s.name)} done">${dn.has(s.id)?IC.check:''}</button>`}<span class="sn">${esc(s.name)}</span>${s.auto&&s.sec?`<span class="ai" title="Auto-next: goes to the next step by itself">${IC.auto}</span>`:''}<span class="m">${fm(s.sec)}</span></li>`;
const shortSteps=r=>(r.short||[]).map(x=>{const s=r.steps.find(y=>y.id===x.id);return s?{...s,sec:x.sec}:null}).filter(Boolean);
const shortTotal=r=>shortSteps(r).reduce((a,s)=>a+s.sec,0);
$('#routineList').addEventListener('click',e=>{const rc=e.target.closest('[data-rcol]');if(rc){const id=rc.dataset.rcol;S.rcol=S.rcol||{};toggleBlock(()=>document.querySelectorAll(`.rcard[data-ropen="${id}"] .steps`),!S.rcol[id],()=>{S.rcol[id]=!S.rcol[id];save();render()});return}
  const p=e.target.closest('[data-play]');if(p){startRoutine(p.dataset.play);return}
  const sc=e.target.closest('[data-sck]');if(sc){toggleStep(sc);return}
  const sh=e.target.closest('[data-short]');if(sh){const r=S.routines.find(x=>x.id===sh.dataset.short);if(r.short?.length)startRoutine(r.id,true);else editShort(r.id);return}
  if(e.target.closest('[data-actcol]')){toggleBlock(()=>document.querySelectorAll('#routineList .actl'),!!S.actsOpen,()=>{S.actsOpen=!S.actsOpen;save();renderRoutines()});return}
  if(e.target.closest('[data-newact]')){editActivity(null);return}
  if(e.target.closest('[data-tplopen]')){pickTemplate();return}
  const ap=e.target.closest('[data-aplay]');if(ap){startRoutine(ap.dataset.aplay);return}
  const ao=e.target.closest('[data-aopen]');if(ao){editActivity(ao.dataset.aopen);return}
  const ua=e.target.closest('[data-unarc]');if(ua){S.routines.find(x=>x.id===ua.dataset.unarc).archived=false;save();renderRoutines();return}
  const o=e.target.closest('[data-ropen]');if(o)routineDetail(o.dataset.ropen)});
dragSort($('#routineList'),{rowSel:'.rcard',skip:'.arow',findList:()=>$('#routineList'),before:row=>{if(rmPtr!=='mouse')routineMenu(row.dataset.ropen,row,true)},onDrop:()=>{if(rmMoved===false&&document.querySelector('.rmenu'))return;/* held without moving: keep the menu, no reorder */const cols=[...document.querySelectorAll('#routineList .rcol')].map(c=>[...c.querySelectorAll(':scope>.rcard')]);
  const ids=(cols.length?Array.from({length:Math.max(0,...cols.map(c=>c.length))},(_,i)=>cols.map(c=>c[i])).flat().filter(Boolean):[...document.querySelectorAll('#routineList .rcard')]).map(e=>e.dataset.ropen);const vis=S.routines.filter(r=>ids.includes(r.id));const slots=S.routines.map((r,i)=>ids.includes(r.id)?i:-1).filter(i=>i>=0);const sorted=ids.map(id=>vis.find(r=>r.id===id));const out=S.routines.slice();slots.forEach((s,k)=>out[s]=sorted[k]);S.routines=out;save();renderRoutines()}});
function toggleStep(b){const[rid,sid]=b.dataset.sck.split('|');const on=!b.classList.contains('on');setDone(rid,sid,on);b.classList.toggle('on',on);b.innerHTML=on?IC.check:'';b.closest('li').classList.toggle('sdone',on);renderRoutines();if(S.tab==='today')renderToday()}
function routineDetail(id){const r=S.routines.find(x=>x.id===id);if(!r)return;const tot=rTotal(r),st=r.time?toMin(r.time):null;
  openSheet(`<div class="dhead"><h3>${esc(r.name)}</h3><button class="ib" id="rdMore" aria-label="More">${IC.more}</button><div class="menu" id="rdMenu" hidden><button data-m="edit">Edit routine</button><button data-m="share">Share</button><button data-m="dup">Duplicate</button><button data-m="arc">Archive</button><button data-m="del" class="danger">Delete</button></div></div>
  <p class="sub shint">${st!==null?`${fromMin(st)} – ${fromMin((st+Math.round(tot/60))%1440)} · `:''}${hm(Math.round(tot/60))} · ${r.steps.length} step${r.steps.length===1?"":"s"}</p>
  <button class="shortbtn" id="rdShort">${r.short?.length?`Short · ${shortSteps(r).length} steps · ${hm(Math.round(shortTotal(r)/60))}`:'+ Short version'}</button>
  <ul class="steps" id="rdSteps" style="margin-top:8px">${(()=>{const dn=rDone(r);return r.steps.map(s=>stepRow(r,s,dn)).join('')})()}</ul>
  <div class="act" style="margin-top:16px">${r.short?.length?`<button class="ghost" id="rdGoShort">${IC.resume}Start short</button>`:''}<button class="yb grow" id="rdGo" style="justify-content:center;min-height:52px">${IC.resume}Start timer · ends ${hhmm(Date.now()+tot*1000)}</button></div>`);
  const menu=$('#rdMenu');$('#rdMore').onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden};sheet.addEventListener('click',e=>{if(!e.target.closest('#rdMenu,#rdMore'))menu.hidden=true});
  menu.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
    if(m==='edit')editRoutine(r.id);
    if(m==='share'){shareRoutine(r);return}
    if(m==='dup'){dupRoutine(r);closeSheet();render()}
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
function addChooser(){openSheet(`<h3>Add</h3><div class="opt optsplit"><button class="optmain" id="nRt">Routine<br><span class="sub">A group of steps that play one after another</span></button><button class="edb" id="nTpl">+ Add from template</button></div><button class="opt" id="nAct">Activity<br><span class="sub">Just one timed step, like laundry or a walk</span></button>`);
  $('#nRt').onclick=()=>editRoutine(null);$('#nTpl').onclick=pickTemplate;$('#nAct').onclick=()=>editActivity(null)}

/* ---------- routine templates ---------- */
const MIN=60;
const ROUTINE_TEMPLATES=[
  {name:'Morning routine',time:'06:00',steps:[['Drink a glass of water',1],['Stretching',5],['Make the bed',2],['Shower',10],['Plan the day',5]]},
  {name:'Night wind-down',time:'21:30',steps:[['Tidy up',5],['Skincare',5],['Journal',5],['Read',15]]},
  {name:'Deep work',time:'',gap:5,steps:[['Clear the desk',2],['Focus block',45],['Short walk',5]]},
  {name:'Study session',time:'',gap:5,steps:[['Review notes',10],['Practice questions',25],['Break',5],['Summarise what you learned',10]]},
  {name:'Workout',time:'',gap:10,steps:[['Warm-up',5],['Workout',25],['Cool down',5],['Drink water',1]]}];
const tplMin=t=>t.steps.reduce((a,[,m])=>a+m,0);
function pickTemplate(){openSheet(`<h3>Templates</h3><p class="sub shint">Pick one, then change the steps and times to fit you.</p>${ROUTINE_TEMPLATES.map((t,i)=>`<button class="opt tpl" data-tpl="${i}"><span class="tpln">${esc(t.name)}<small>${t.steps.length} steps · ${tplMin(t)} min${t.time?' · '+t.time:''}</small></span><span class="sub">${esc(t.steps.map(([n])=>n).join(', '))}</span></button>`).join('')}`);
  sheet.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{const t=ROUTINE_TEMPLATES[+b.dataset.tpl];
    editRoutine(null,{name:t.name,time:t.time,days:t.time?[0,1,2,3,4,5,6]:[],gap:t.gap||0,steps:t.steps.map(([name,m])=>({id:nid(),name,sec:m*MIN,auto:true}))})})}
$('#addRoutine').onclick=addChooser;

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
function editRoutine(id,preset){
  const r=S.routines.find(x=>x.id===id);
  draft=r?JSON.parse(JSON.stringify(r)):{id:nid(),name:'',time:'',autoAll:true,voiceHalf:false,voice30:true,music:'',steps:[],...(preset||{})};
  draft._exists=!!r;qSec=300;drawRoutineSheet();
}
const libFind=n=>S.stepLib.find(x=>x.name.toLowerCase()===n.trim().toLowerCase());
function drawRoutineSheet(){
  const d=draft;
  openSheet(`<div class="fullhead"><button class="ib" id="rX" aria-label="Close without saving">${IC.x}</button><h3>${d._exists?'Edit routine':'New routine'}</h3><button class="yb" id="rSaveTop">Save</button></div>
  <div class="two"><label class="fld">Name<input id="rName" value="${esc(d.name)}" placeholder="Morning routine" ${d._exists?'':'data-focus'}></label><label class="fld">Start time<input id="rTime" type="time" value="${esc(d.time)}"></label></div>
  <div class="fld" style="margin-top:2px">Repeat on<div class="dayp" id="rDays">${WD.map(([i,l])=>`<button type="button" data-d="${i}" class="${rDays(d).includes(i)?'on':''}" aria-label="${WDN[i]}">${l}</button>`).join('')}</div><small class="sub" id="rDaysHint" style="margin:4px 0 0"></small></div>
  ${catField(d)}
  <div class="grp" style="margin-top:6px"><h2>Steps</h2><span class="c">${d.steps.length} · ${hm(Math.round(rTotal(d)/60))}</span><span class="sp"></span><button class="lk" id="fromSaved" style="font-size:14px;min-height:36px">+ From saved steps</button></div>
  <div class="rsteps" id="rSteps">${d.steps.map(s=>`<div class="srow" data-id="${s.id}"><span class="grip" aria-label="Hold and drag to reorder">${IC.grip}</span><input class="nm" data-k="name" value="${esc(s.name)}" aria-label="Step name"><button class="dchip" data-dur>${fsec(s.sec)}</button><button class="anx ${s.auto?'on':''}" data-anx aria-pressed="${s.auto}" title="Go to the next step automatically">Auto-next</button><button class="xb" data-del aria-label="Remove ${esc(s.name)}">${IC.x}</button></div>`).join('')||'<div class="empty" style="padding:12px">Add your first step below.</div>'}</div>
  <div class="qbar"><input id="qName" placeholder="Add a step…" autocomplete="off" ${d._exists?'':''}><button class="dchip" id="qDur">${fsec(qSec)}</button><button class="yb" id="qAdd" style="min-height:40px;padding:0 14px">Add</button></div>
  <div class="sugg" id="sugg"></div>
  <div class="setc">
   <label class="srx"><span>Auto start all<small>Every step moves on by itself</small></span><input type="checkbox" class="swi" id="rAuto" ${d.steps.length&&d.steps.every(s=>s.auto)?'checked':''}></label>
   <label class="srx"><span>Voice at halftime</span><input type="checkbox" class="swi" id="vHalf" ${d.voiceHalf?'checked':''}></label>
   <label class="srx"><span>Voice at 30 sec left</span><input type="checkbox" class="swi" id="v30" ${d.voice30?'checked':''}></label>
   <div class="srx stack"><span>Pause between steps<small>A short countdown before the next step starts</small></span>${gapTog(d.gap||0)}</div>
   <div class="srx"><span>Music</span><button class="edb" id="rMusic">${d.music?esc(mName(d.music)):'Choose'}</button></div>
  </div>
  <div class="act">${d._exists?'<button class="ghost danger" id="rDel">Delete</button>':''}<span class="grow"></span><button class="ghost" id="rCancel">Cancel</button><button class="yb" id="rSave">Save</button></div>`);
  /* on a phone the routine editor fills the screen, with Close and Save always at the top; on a computer it stays a window */
  sheet.classList.toggle('full',!isDesk());$('#rX').onclick=()=>$('#rCancel').click();$('#rSaveTop').onclick=()=>$('#rSave').click();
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
  bindGap(v=>d.gap=v);bindCat(d,()=>{sync();drawRoutineSheet()});
  $('#v30').onchange=e=>{d.voice30=e.target.checked};
  $('#rCancel').onclick=closeSheet;
  if(d._exists)$('#rDel').onclick=e=>{if(e.currentTarget.dataset.sure){S.routines=S.routines.filter(x=>x.id!==d.id);save();closeSheet();render()}else{e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete'}};
  $('#rSave').onclick=()=>{sync();if(q.value.trim())d.steps.push({id:nid(),name:q.value.trim(),sec:qSec,auto:false});
    d.name=d.name.trim()||'Routine';d.steps=d.steps.filter(s=>s.name.trim());if(!d.steps.length){q.focus();return}
    d.steps.slice().reverse().forEach(s=>{S.stepLib=S.stepLib.filter(x=>x.name.toLowerCase()!==s.name.trim().toLowerCase());S.stepLib.unshift({name:s.name.trim(),sec:s.sec})});S.stepLib=S.stepLib.slice(0,80);
    if(d.music)addMusic(d.music);const out={...d};delete out._exists;delete out._sync;
    const i=S.routines.findIndex(x=>x.id===d.id);if(i<0)S.routines.push(out);else S.routines[i]=out;save();playerRefresh();closeSheet();render()};
}

/* ---------- audio + voice ---------- */
let AC=null;
/* the end of a Pomodoro focus or break: a soft countdown, one gentle beep each second for the last 3 seconds, then a longer, higher note at zero */
const CD={SECS:3,HZ:1047,END_HZ:1319,END_HZ2:1760,BEEP:.22,END:1.1,VOL:.24,END_VOL:.3};/* soft but clear: a bit of upper harmonic so it cuts through music */
const COUNTDOWN_MS=CD.SECS*1000;
let cdNodes=[],cdKey='';
function cdTone(t,hz,dur,vol=CD.VOL){[[hz,1],[hz*2,.28]].forEach(([f,m])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*m,t+.01);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+.05);cdNodes.push(o)})}
/* the note at zero: a two-note chime (ding-ding), easy to notice */
function cdEnd(t){cdTone(t,CD.END_HZ,CD.END,CD.END_VOL);cdTone(t+.22,CD.END_HZ2,CD.END,CD.END_VOL)}
/* schedule once per phase (key), exactly on the seconds left */
function countdownBeeps(remainMs,key){if(cdKey===key)return;stopCountdown();cdKey=key;duckFor(remainMs+CD.END*1000+500);
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume?.();const now=AC.currentTime,end=now+remainMs/1000;
    for(let k=CD.SECS;k>=1;k--){const t=end-k;if(t>=now-.02)cdTone(Math.max(t,now),CD.HZ,CD.BEEP)}cdEnd(end)}catch(e){}}
function stopCountdown(){cdNodes.forEach(o=>{try{o.stop()}catch(e){}});cdNodes=[];cdKey=''}
/* if the countdown never got scheduled (the app was in the background), at least play the final note */
function endTone(){duckFor(CD.END*1000+500);try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();cdEnd(AC.currentTime+.02)}catch(e){}}
const chime=(f=880)=>{duckFor(CHIME_MS);try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;[f,f*1.5].forEach((fr,k)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=fr;o.type='sine';g.gain.setValueAtTime(0,t+k*.18);g.gain.linearRampToValueAtTime(.25,t+k*.18+.02);g.gain.exponentialRampToValueAtTime(.001,t+k*.18+.9);o.connect(g).connect(AC.destination);o.start(t+k*.18);o.stop(t+k*.18+1)})}catch(e){}};
let VOICE=null;const pickVoice=()=>{try{const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));const pref=['Google US English','Samantha','Microsoft Aria','Microsoft Jenny','Microsoft Zira','Karen','Victoria','Susan','Hazel','Google UK English Female','Female'];for(const p of pref){const v=vs.find(x=>x.name.includes(p));if(v){VOICE=v;return}}VOICE=vs[0]||null}catch(e){}};
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
/* the voice and chimes always sit above the music: music is lowered while they play */
const VOICE_MS_PER_CHAR=75,VOICE_MS_MIN=900,CHIME_MS=1200;
const say=txt=>{try{const u=new SpeechSynthesisUtterance(txt);u.lang='en-US';if(VOICE)u.voice=VOICE;u.pitch=1.1;duckFor(VOICE_MS_MIN+txt.length*VOICE_MS_PER_CHAR);speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
let wake=null;
const keepAwake=async on=>{try{if(on&&!wake&&navigator.wakeLock){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}if(!on&&wake){await wake.release();wake=null}}catch(e){}};

/* ---------- player ---------- */
let P=null;const C=2*Math.PI*44;$('#pArc').style.strokeDasharray=C;
const liveR=id=>S.routines.find(x=>x.id===id)||S.acts.find(x=>x.id===id);
/* an activity plays like a one-step routine */
const actAsRoutine=a=>({...a,steps:[{id:a.id,name:a.name,sec:a.sec,auto:false}]});
function startRoutine(id,short){track('routine');const a=S.acts.find(x=>x.id===id);const r=a?actAsRoutine(a):S.routines.find(x=>x.id===id);if(!r||!r.steps.length)return;let list=short&&r.short?.length?shortSteps(r):r.steps;const dn=rDone(r),left=list.filter(s=>!dn.has(s.id));if(left.length)list=left;
  chime(660);$('#pEdit').hidden=!!a;
  P={r,steps:list.map(s=>({...s,ms:s.sec*1000})),i:0,doneN:0,t0:Date.now(),paused:0,pauseAt:0,flags:{},started:Date.now(),log:[],pausedMs:0};
  $('#pFin').style.display='none';$('#pMain').style.display='contents';if(!$('#player').classList.contains('show'))histPush();clearTimeout(pOutT);$('#player').classList.remove('closing');$('#player').classList.add('show');paintPbg();keepAwake(true);beginStep();drawPlayer()}
const stepEl=()=>P.paused?P.pauseAt-P.t0:Date.now()-P.t0;
function beginStep(quiet){P.wait=null;P.t0=Date.now();P.paused=0;P.flags={};const s=P.steps[P.i];$('#pName').textContent=s.name;$('#player').classList.remove('waiting');if(!P.mute&&!quiet)say(s.name)}
/* optional countdown between steps (routine setting "Pause between steps") */
function beginWait(sec){P.wait={ms:sec*1000,t0:Date.now()};P.paused=0;const s=P.steps[P.i];$('#pName').textContent=s.name;$('#player').classList.add('waiting');if(!P.mute)say('Next, '+s.name)}
const waitLeft=()=>P.wait.ms-((P.paused?P.pauseAt:Date.now())-P.wait.t0);
const autoOn=s=>s.auto&&s.ms>0;
/* how long each step really took (pauses not counted) */
const stepTook=()=>(P.paused?P.pauseAt:Date.now())-P.t0;
function nextStep(skipped){const st=P.steps[P.i];if(st)P.log.push({name:st.name,ms:Math.max(0,stepTook()),plan:st.ms,skipped:!!skipped});P.doneN+=skipped?0:1;if(!skipped&&P.steps[P.i])setDone(P.r.id,P.steps[P.i].id,true);P.i++;if(P.i>=P.steps.length){finish();return}chime(880);const gap=+P.r.gap||0;if(gap>0)beginWait(gap);else beginStep();drawPlayer()}
function finish(){P.wait=null;$('#player').classList.remove('waiting');$('#pMain').style.display='none';$('#pFin').style.display='block';drawSummary();if(!P.mute)say('Routine complete. Nice work.');chime(990);keepAwake(false);P.over=true;drawProg()}
function drawProg(){$('#pProg').innerHTML=P.steps.map((s,i)=>`<i class="${i<P.i||P.over?'d':''}"></i>`).join('');$('#pCount').textContent=P.over?'':`${P.i+1}/${P.steps.length}`}
function drawPlayer(){if(!P)return;drawProg();const s=P.steps[P.i];
  $('#pDur').textContent=s.ms?fsec(Math.round(s.ms/1000)):'No limit';{const on=!!s.auto;const b=$('#pAuto');b.textContent=on?'On':'Off';b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=!s.ms;b.title=s.ms?'Tap to switch auto-next for this step':'No time limit on this step'}
  const nx=P.steps[P.i+1];$('#pNext').textContent=P.wait?'Get ready. Tap the check to start now.':nx?`Next: ${nx.name}`:'This is the last step';
  $('#pPause').innerHTML=P.paused?IC.resume:IC.pause;$('#pPause').setAttribute('aria-label',P.paused?'Resume':'Pause');
  $('#pTools').innerHTML=`<div class="tog"><button id="pVoice" class="${P.mute?'':'on'}">Voice</button><button id="pHalf" class="${P.r.voiceHalf?'on':''}">At halftime</button><button id="p30" class="${P.r.voice30?'on':''}">30 sec left</button><button id="pSnd" class="${P.showSnd||sndOn().length?'on':''}">≋ ${sndOn().length===1?SNDL[sndOn()[0]]:sndOn().length?sndOn().length+' sounds':'Sounds'}</button><button id="pMus" class="${P.showMusic?'on':''}" title="${(P.r.music||S.music)?'Show or hide the music player':'Choose music for this routine'}">${(P.r.music||S.music)&&mThumb(P.r.music||S.music)?mthumbHtml(P.r.music||S.music,'mth xs'):'♪ '}${esc((P.r.music||S.music)?mName(P.r.music||S.music):'Add music')}</button></div>`;
  const live=()=>liveR(P.r.id);
  $('#pSnd').onclick=()=>{P.showSnd=!P.showSnd;drawPlayer()};$('#pSound').innerHTML=P.showSnd?soundRow():'';
  $('#pVoice').onclick=()=>{P.mute=!P.mute;if(P.mute)try{speechSynthesis.cancel()}catch(e){}drawPlayer()};
  $('#pHalf').onclick=()=>{P.r.voiceHalf=!P.r.voiceHalf;const r=live();if(r){r.voiceHalf=P.r.voiceHalf;save()}drawPlayer()};
  $('#p30').onclick=()=>{P.r.voice30=!P.r.voice30;const r=live();if(r){r.voice30=P.r.voice30;save()}drawPlayer()};
  $('#pMus').onclick=()=>{if(!/^https:\/\//.test(P.r.music||S.music)){musicPicker('',setPlayerMusic);return}P.showMusic=!P.showMusic;drawPlayer()};
  playerMusic();
  tickPlayer()}
let pDeck=null;
function setPlayerMusic(u){if(!P)return;P.r.music=u;const r=liveR(P.r.id);if(r){r.music=u;save()}P.showMusic=!!u;P.musicAuto=!!u;drawPlayer()}
function playerMusic(){const box=$('#pMusic');box.hidden=!P.showMusic;
  if(!pDeck)pDeck=new MusicDeck({now:$('#pMusicNow'),frame:$('#pMusicFrame'),ctl:$('#pMusicCtl')},{get:()=>P?(P.r.music||S.music):'',set:u=>{if(!P)return;P.r.music=u;const r=liveR(P.r.id);if(r){r.music=u;save()}}});
  pDeck.load(P.showMusic?(P.r.music||S.music||''):'',{autoplay:!!P.musicAuto});P.musicAuto=false}
$('#pmChange').onclick=()=>P&&musicPicker(P.r.music||S.music,setPlayerMusic);
function tickPlayer(){if(!P||P.over)return;
  if(P.wait){const rem=waitLeft();$('#pTime').textContent=clock(Math.max(0,rem)+999);$('#pTime').classList.remove('over');$('#pArc').style.strokeDashoffset=C*(1-Math.max(0,rem)/P.wait.ms);if(!P.paused&&rem<=0){beginStep(true);drawPlayer()}return}
  const s=P.steps[P.i],el=stepEl();
  if(!s.ms){$('#pTime').textContent=clock(el);$('#pTime').classList.remove('over');$('#pArc').style.strokeDashoffset=0;const rest=P.steps.slice(P.i+1).reduce((a,x)=>a+x.ms,0);$('#pEnd').textContent=hhmm(Date.now()+rest);return}
  const rem=s.ms-el,t=$('#pTime');t.textContent=(rem<0?'+':'')+clock(Math.abs(rem));t.classList.toggle('over',rem<0);
  $('#pArc').style.strokeDashoffset=C*(1-Math.max(0,rem)/s.ms);
  const rest=P.steps.slice(P.i+1).reduce((a,x)=>a+x.ms,0);$('#pEnd').textContent=hhmm(Date.now()+Math.max(0,rem)+rest);
  if(P.paused)return;const v=m=>{if(!P.mute)say(m)};
  if(P.r.voiceHalf&&!P.flags.h&&s.ms>=120000&&rem<=s.ms/2){P.flags.h=1;v('Halfway there')}
  if(P.r.voice30&&!P.flags.t&&s.ms>60000&&rem<=30000){P.flags.t=1;v('Thirty seconds left')}
  if(rem<=0&&!P.flags.e){P.flags.e=1;if(autoOn(s))nextStep(false);else{chime(520);v('Time is up. Tap the check when you are done.')}}}
$('#pPause').onclick=()=>{if(!P)return;if(P.paused){const d=Date.now()-P.pauseAt;P.t0+=d;if(P.wait)P.wait.t0+=d;P.paused=0}else{P.paused=1;P.pauseAt=Date.now()}drawPlayer()};
$('#pAuto').onclick=()=>{if(!P||P.over)return;const s=P.steps[P.i];if(!s.ms)return;s.auto=!s.auto;const r=S.routines.find(x=>x.id===P.r.id),rs=r?.steps.find(x=>x.id===s.id);if(rs){rs.auto=s.auto;save()}if(s.auto&&s.ms-stepEl()<=0){P.flags.e=0}drawPlayer()};
$('#pDone').onclick=()=>{if(!P||P.over)return;if(P.wait){beginStep(true);drawPlayer();return}nextStep(false)};
$('#pPlus').onclick=()=>{if(!P)return;const s=P.steps[P.i];if(!s.ms)return;s.ms+=60000;P.flags.e=0;drawPlayer()};
$('#pMinus').onclick=()=>{if(!P)return;const s=P.steps[P.i];if(!s.ms)return;s.ms=Math.max(60000,s.ms-60000);drawPlayer()};
$('#pSkip').onclick=()=>{if(!P||P.over)return;openSheet(`<h3>Skip this step?</h3><button class="opt" id="skEnd">Move it to the end</button><button class="opt" id="skSkip">Skip</button><button class="opt" id="skNo">Cancel</button>`);
  $('#skEnd').onclick=()=>{const s=P.steps.splice(P.i,1)[0];s.ms=s.sec*1000;P.steps.push(s);P.i--;closeSheet();nextStep(true)};
  $('#skSkip').onclick=()=>{closeSheet();nextStep(true)};$('#skNo').onclick=closeSheet};
/* the player fades down instead of vanishing */
let pOutT=0;
function playerOut(){const el=$('#player');if(!el.classList.contains('show'))return;el.classList.add('closing');el.classList.remove('show');clearTimeout(pOutT);pOutT=setTimeout(()=>el.classList.remove('closing'),220)}
const closePlayer=()=>{if($('#player').classList.contains('show')&&!backing)histPop();setTimeout(renderRoutines,0);playerOut();P=null;sndStop();$('#pSound').innerHTML='';if(pDeck)pDeck.load('');$('#pMusic').hidden=true;$('#player').classList.remove('waiting');keepAwake(false);try{speechSynthesis.cancel()}catch(e){}};
$('#pClose').onclick=closePlayer;$('#pFinBtn').onclick=closePlayer;


/* ---------- pause between steps ---------- */
const GAP_OPTIONS=[0,3,5,10,15];
const gapTog=v=>`<div class="tog" id="rGap" role="group" aria-label="Pause between steps">${GAP_OPTIONS.map(g=>`<button type="button" data-gap="${g}" class="${v===g?'on':''}">${g?g+'s':'Off'}</button>`).join('')}</div>`;
function bindGap(set){const el=$('#rGap');if(!el)return;el.onclick=e=>{const b=e.target.closest('[data-gap]');if(!b)return;set(+b.dataset.gap);el.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))}}

/* ---------- categories (routines and activities) ---------- */
const CAT_SUGGEST=['Self-care','Exercise','Study','Chores','Work'];
const catField=d=>`<div class="fld">Category<div class="tog" id="rCat"><button type="button" data-cat="" class="${d.cat?'':'on'}">None</button>${S.rcats.map(c=>`<button type="button" data-cat="${c.id}" class="${d.cat===c.id?'on':''}"><span class="cdot" style="background:${esc(c.color)}"></span>${esc(c.name)}</button>`).join('')}<button type="button" data-newcat>+ New</button></div></div>`;
function bindCat(d,redraw){const el=$('#rCat');if(!el)return;el.onclick=e=>{if(e.target.closest('[data-newcat]')){newCat(c=>{d.cat=c.id;redraw()});return}const b=e.target.closest('[data-cat]');if(!b)return;d.cat=b.dataset.cat;el.querySelectorAll('[data-cat]').forEach(x=>x.classList.toggle('on',x===b))}}
function newCat(cb){const unused=CAT_SUGGEST.filter(n=>!S.rcats.some(c=>c.name.toLowerCase()===n.toLowerCase()));
  SH3.open(`<h3>New category</h3><input id="ncName" placeholder="e.g. Self-care" data-focus maxlength="30">${unused.length?`<div class="presets" style="margin:10px 0 0">${unused.map(n=>`<button data-sug="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}<div class="act"><span class="grow"></span><button class="ghost" id="ncNo">Cancel</button><button class="yb" id="ncOk">Add</button></div>`);
  const ok=name=>{name=(name||'').trim();if(!name){$('#ncName').focus();return}const c={id:nid(),name,color:PAL[S.rcats.length%PAL.length]};S.rcats.push(c);save();SH3.close();cb&&cb(c);renderRoutines()};
  sheet3.querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>ok(b.dataset.sug));$('#ncNo').onclick=()=>SH3.close();$('#ncOk').onclick=()=>ok($('#ncName').value);$('#ncName').onkeydown=e=>{if(e.key==='Enter')ok(e.target.value)}}
function manageCats(){const draw=()=>{openSheet(`<h3>Categories</h3><p class="sub shint">Group routines and activities, like self-care or exercise.</p>
  <div class="pick catl">${S.rcats.map(c=>`<div class="catr" data-id="${c.id}"><button class="cdotb" data-color style="background:${esc(c.color)}" aria-label="Change colour of ${esc(c.name)}"></button><input value="${esc(c.name)}" data-name aria-label="Category name" maxlength="30"><button class="xb" data-del aria-label="Delete ${esc(c.name)}">${IC.x}</button></div>`).join('')||'<p class="note mempty">No categories yet.</p>'}</div>
  <div class="act"><button class="ghost" id="mcAdd">+ New category</button><span class="grow"></span><button class="yb" id="mcOk">Done</button></div>`);
    const list=sheet.querySelector('.catl');
    list.oninput=e=>{const r=e.target.closest('.catr');if(!r||!e.target.matches('[data-name]'))return;const c=S.rcats.find(x=>x.id===r.dataset.id);if(c)c.name=e.target.value};
    list.onclick=e=>{const r=e.target.closest('.catr');if(!r)return;const c=S.rcats.find(x=>x.id===r.dataset.id);
      if(e.target.closest('[data-color]')){c.color=PAL[(PAL.indexOf(c.color)+1)%PAL.length];e.target.closest('[data-color]').style.background=c.color;save()}
      if(e.target.closest('[data-del]')){S.rcats=S.rcats.filter(x=>x!==c);[...S.routines,...S.acts].forEach(x=>{if(x.cat===c.id)x.cat=''});save();draw()}};
    $('#mcAdd').onclick=()=>newCat(()=>draw());$('#mcOk').onclick=()=>{S.rcats.forEach(c=>c.name=c.name.trim()||'Untitled');save();closeSheet();renderRoutines()}};
  draw()}

/* ---------- activities: one timed step ---------- */
function actMeta(a){const parts=[fm(a.sec)];const dl=daysLabel(a);if(a.time)parts.push(a.time);if(dl)parts.push(dl);return parts.join(' · ')}
function actRow(a,o={}){const c=rcat(a.cat),done=!o.plain&&rDone(actAsRoutine(a)).has(a.id);
  return `<div class="arow ${done?'adone':''}" data-aopen="${a.id}" role="button" tabindex="0"><div class="tb2"><b>${esc(a.name)}</b><small>${c?`<span class="rct" style="--c:${esc(c.color)}">${esc(c.name)}</span>`:''}${esc(actMeta(a))}${done?' · <span class="okt">Done today</span>':''}</small></div><button class="play" data-aplay="${a.id}" aria-label="Start ${esc(a.name)}">${IC.play}</button></div>`}
function editActivity(id){const a=S.acts.find(x=>x.id===id);const d=a?JSON.parse(JSON.stringify(a)):{id:nid(),name:'',sec:1800,time:'',days:[],cat:RC||'',voiceHalf:false,voice30:true,music:''};
  const draw=()=>{openSheet(`<h3>${a?'Edit activity':'New activity'}</h3>
  <label class="fld">Name<input id="aName" value="${esc(d.name)}" placeholder="e.g. Laundry" ${a?'':'data-focus'}></label>
  <div class="two"><div class="fld">Duration<button class="dchip" id="aDur" type="button" style="justify-self:start">${fsec(d.sec)}</button></div><label class="fld">Start time<input id="aTime" type="time" value="${esc(d.time)}"></label></div>
  <div class="fld">Repeat on<div class="dayp" id="aDays">${WD.map(([i,l])=>`<button type="button" data-d="${i}" class="${rDays(d).includes(i)?'on':''}" aria-label="${WDN[i]}">${l}</button>`).join('')}</div><small class="sub" id="aDaysHint" style="margin:4px 0 0"></small></div>
  ${catField(d)}
  <div class="setc"><label class="srx"><span>Voice at 30 sec left</span><input type="checkbox" class="swi" id="aV30" ${d.voice30?'checked':''}></label></div>
  ${a?`<button class="opt" id="aToR" style="margin-top:12px">Add to a routine<br><span class="sub">Copies it as a step into a routine</span></button>`:''}
  <div class="act">${a?'<button class="ghost danger" id="aDel">Delete</button>':''}<span class="grow"></span><button class="ghost" id="aNo">Cancel</button><button class="yb" id="aOk">Save</button></div>`);
    const grab=()=>{d.name=$('#aName').value;d.time=$('#aTime').value};
    const hint=()=>{const n=rDays(d);$('#aDaysHint').textContent=!n.length?'Not shown in Today or Calendar':n.length===7?'Shows in Today every day':'Shows in Today on '+daysLabel(d)};hint();
    $('#aDays').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;const k=+b.dataset.d,set=new Set(rDays(d));set.has(k)?set.delete(k):set.add(k);d.days=[...set];b.classList.toggle('on',set.has(k));hint()};
    $('#aTime').onchange=()=>{const had=d.time;d.time=$('#aTime').value;if(!had&&!d.days.length&&d.time){d.days=[0,1,2,3,4,5,6];draw()}};
    $('#aDur').onclick=()=>{grab();pickDuration(d.sec,v=>{d.sec=Math.max(60,v||60);draw()})};
    $('#aV30').onchange=e=>d.voice30=e.target.checked;
    bindCat(d,()=>{grab();draw()});
    $('#aNo').onclick=closeSheet;
    const del=$('#aDel');if(del)del.onclick=e=>{if(e.currentTarget.dataset.sure){S.acts=S.acts.filter(x=>x.id!==d.id);save();closeSheet();render()}else{e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete'}};
    const tr=$('#aToR');if(tr)tr.onclick=()=>{grab();addActToRoutine(d)};
    $('#aOk').onclick=()=>{grab();d.name=d.name.trim();if(!d.name){$('#aName').focus();return}
      S.stepLib=S.stepLib.filter(x=>x.name.toLowerCase()!==d.name.toLowerCase());S.stepLib.unshift({name:d.name,sec:d.sec});
      const i=S.acts.findIndex(x=>x.id===d.id);if(i<0)S.acts.push(d);else S.acts[i]=d;save();closeSheet();render()}};
  draw()}
/* "Select routine": copy an activity into a routine as its last step */
function addActToRoutine(a){const list=S.routines.filter(r=>!r.archived);let pick='';
  SH2.open(`<h3>Select routine</h3>${list.length?`<div class="pick" id="arList">${list.map(r=>`<label><input type="radio" name="ar" value="${r.id}">${esc(r.name)}<span>${r.steps.length} step${r.steps.length===1?"":"s"}</span></label>`).join('')}</div>`:'<p class="note">No routines yet. Make one first.</p>'}<div class="act"><span class="grow"></span><button class="ghost" id="arNo">Cancel</button><button class="yb" id="arOk" disabled>Select</button></div>`);
  const L=$('#arList');if(L)L.onchange=e=>{pick=e.target.value;$('#arOk').disabled=!pick};
  $('#arNo').onclick=()=>SH2.close();
  $('#arOk').onclick=()=>{const r=S.routines.find(x=>x.id===pick);if(!r)return;r.steps.push({id:nid(),name:a.name.trim()||'Activity',sec:a.sec,auto:false});save();SH2.close();render();toast(`Added to <b>${esc(r.name)}</b>`,{icon:IC.check})}}

/* ---------- routine summary (after the last step) ---------- */
const mmss=ms=>{const t=Math.round(ms/1000),m=Math.floor(t/60),s=t%60;return m?`${m}m ${String(s).padStart(2,'0')}s`:`${s}s`};
function drawSummary(){const L=P.log,done=L.filter(x=>!x.skipped),tot=L.reduce((a,x)=>a+x.ms,0),plan=L.filter(x=>!x.skipped&&x.plan).reduce((a,x)=>a+x.plan,0),diff=plan?tot-plan:0;
  $('#pFinTxt').innerHTML=`<span class="fname">${esc(P.r.name)}</span>
  <div class="fstat"><div><b>${mmss(tot)}</b><small>total time</small></div><div><b>${done.length}/${P.steps.length}</b><small>steps done</small></div>${plan?`<div><b class="${diff>0?'over':'under'}">${diff>0?'+':'−'}${mmss(Math.abs(diff))}</b><small>${diff>0?'over':'under'} plan</small></div>`:''}</div>
  <ul class="flog">${L.map(x=>`<li class="${x.skipped?'skip':''}"><span class="fn">${esc(x.name)}</span><span class="ft">${x.skipped?'Skipped':mmss(x.ms)}${!x.skipped&&x.plan?`<small>/ ${mmss(x.plan)}</small>`:''}</span></li>`).join('')}</ul>`}

matchMedia('(min-width:1024px)').addEventListener?.('change',()=>{if(S.tab==='routines')renderRoutines()});
matchMedia('(min-width:1440px)').addEventListener?.('change',()=>{if(S.tab==='routines')renderRoutines()});

$('#pBgBtn').onclick=()=>bgSheet(false,'pbg');
/* edit the routine while it plays: the player pauses, and after Save it picks up the changes.
   Steps you've done stay done, the current step keeps its time if it's still there, new steps join the rest */
$('#pEdit').onclick=()=>{if(!P||!S.routines.some(x=>x.id===P.r.id))return;const was=!!P.paused;if(!was)$('#pPause').click();
  P.edit={was,ids:new Set(S.routines.find(x=>x.id===P.r.id).steps.map(s=>s.id))};editRoutine(P.r.id);
  const ob=new MutationObserver(()=>{if(scrim.classList.contains('show'))return;ob.disconnect();if(!P||!P.edit)return;const w=P.edit.was;P.edit=null;if(!w&&P.paused&&!P.over)$('#pPause').click()});ob.observe(scrim,{attributes:true,attributeFilter:['class']})};
function playerRefresh(){if(!P||!P.edit)return;const r=S.routines.find(x=>x.id===P.r.id);if(!r)return;
  const cur=P.steps[P.i],left=new Set(P.steps.slice(P.i).map(s=>s.id)),old=P.edit.ids;
  const next=r.steps.filter(s=>left.has(s.id)||!old.has(s.id)).map(s=>({...s,ms:s.sec*1000}));
  const ci=cur?next.findIndex(s=>s.id===cur.id):-1;if(ci>0)next.unshift(next.splice(ci,1)[0]);
  P.r={...P.r,...r};P.steps=P.steps.slice(0,P.i).concat(next);
  if(!next.length){finish();return}
  if(ci<0){const was=P.paused;beginStep(true);if(was){P.paused=1;P.pauseAt=Date.now()}}else $('#pName').textContent=P.steps[P.i].name;
  drawPlayer()}

/* ---------- share a routine ----------
   The link carries a copy of the routine (name, time, days, steps, Short version and settings) packed into the address,
   so it needs no account and nothing is stored on a server. Whoever opens it gets their own copy to add. */
const SHARE_KEY='share';
const b64u={enc:u8=>{let s='';u8.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec:t=>{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(s,c=>c.charCodeAt(0))}};
async function zip(u8,dir){if(typeof CompressionStream==='undefined')return null;const st=new Blob([u8]).stream().pipeThrough(dir?new CompressionStream('deflate-raw'):new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(st).arrayBuffer())}
function routinePack(r){const ix=new Map(r.steps.map((x,i)=>[x.id,i]));
  return{v:1,name:r.name,time:r.time||'',days:r.days||[],autoAll:!!r.autoAll,voiceHalf:!!r.voiceHalf,voice30:!!r.voice30,
    music:/^https?:\/\//.test(r.music||'')?r.music:'',/* links only, never a file from this device */
    steps:r.steps.map(x=>({name:x.name,sec:x.sec||0,auto:!!x.auto})),
    short:(r.short||[]).filter(x=>ix.has(x.id)).map(({id,...rest})=>({...rest,i:ix.get(id)}))}}
function routineUnpack(d){if(!d||d.v!==1||!Array.isArray(d.steps))throw new Error('bad');
  const steps=d.steps.slice(0,200).map(x=>({id:nid(),name:String(x.name||'Step').slice(0,200),sec:Math.max(0,+x.sec||0),auto:!!x.auto}));
  return{id:nid(),name:String(d.name||'Shared routine').slice(0,120),time:/^\d\d:\d\d$/.test(d.time||'')?d.time:'',days:(d.days||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7),
    autoAll:!!d.autoAll,voiceHalf:!!d.voiceHalf,voice30:!!d.voice30,music:/^https?:\/\//.test(d.music||'')?d.music:'',steps,
    short:(d.short||[]).filter(x=>steps[x.i]).map(({i,...rest})=>({...rest,id:steps[i].id}))}}
async function shareLink(r){const raw=new TextEncoder().encode(JSON.stringify(routinePack(r)));const z=await zip(raw,true).catch(()=>null);
  return`${location.origin}${location.pathname}#${SHARE_KEY}=${z?'z'+b64u.enc(z):'p'+b64u.enc(raw)}`}
/* short links: the copy is saved in Supabase (table shared_routines, see supabase-shared-routines.sql) and the link only carries its code.
   Signed in → short link. Signed out, offline, or the table isn't set up yet → the long link above, which always works. */
const SHARE_SHORT='r';
const shareSig=r=>{const t=JSON.stringify(routinePack(r));let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h.toString(36)+t.length.toString(36)};
const shareCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789',b=crypto.getRandomValues(new Uint8Array(8));return [...b].map(x=>A[x%A.length]).join('')};
async function shortLink(r){if(!sb||!sbUser)return null;const sig=shareSig(r);
  if(r.share&&r.share.sig===sig)return r.share.id;/* nothing changed since the last share: same link */
  for(let k=0;k<3;k++){const id=shareCode();const {error}=await sb.from('shared_routines').insert({id,data:routinePack(r)});
    if(!error){r.share={id,sig};save();return id}if(error.code!=='23505')throw error}/* 23505: code already taken, try another */
  return null}
const urlFor=(kind,v)=>`${location.origin}${location.pathname}#${kind}=${v}`;
async function shareRoutine(r){let id=null;try{id=await shortLink(r)}catch(e){id=null}
  const url=id?urlFor(SHARE_SHORT,id):await shareLink(r);const canShare=!!navigator.share;
  SH2.open(`<h3>Share “${esc(r.name)}”</h3>
  <p class="sub" style="margin:-4px 0 12px">Anyone with this link can add a copy of this routine to their own Kickease. Your progress and history aren't included, and changes you make later don't reach the link or their copy. To share a newer version, tap Share again.${id?'':(sbUser?'':' Sign in to get a short link.')}</p>
  <label class="fld">Link<input id="shUrl" readonly value="${esc(url)}"></label>
  <div class="act">${id?'<button class="ghost danger" id="shStop">Stop sharing</button>':''}<span class="grow"></span>${canShare?'<button class="ghost" id="shMore">Share…</button>':''}<button class="yb" id="shCopy">Copy link</button></div>`);
  const inp=$('#shUrl');inp.onfocus=()=>inp.select();
  $('#shCopy').onclick=async()=>{try{await navigator.clipboard.writeText(url);SH2.close();toast('Link copied',{icon:IC.check})}catch(e){inp.focus();inp.select();toast('Press Ctrl+C or Copy to copy the link')}};
  const m=$('#shMore');if(m)m.onclick=async()=>{try{await navigator.share({title:r.name,text:`My routine “${r.name}” on Kickease`,url});SH2.close()}catch(e){}};
  const st=$('#shStop');if(st)st.onclick=async()=>{const {error}=await sb.from('shared_routines').delete().eq('id',id);if(error){toast('Could not stop sharing. Check your internet.');return}
    delete r.share;save();SH2.close();toast('This link no longer works')}}
/* opening a shared link: show what's in it first, then add it only if they want */
async function openSharedRoutine(){const h=location.hash,k='#'+SHARE_KEY+'=',ks='#'+SHARE_SHORT+'=';if(!h.startsWith(k)&&!h.startsWith(ks))return;
  history.replaceState(history.state,'',location.pathname+location.search);/* clean the address, so a refresh doesn't ask again */
  let r;
  if(h.startsWith(ks)){const code=h.slice(ks.length).replace(/[^A-Za-z0-9]/g,'');
    for(let i=0;i<40&&!sb;i++)await new Promise(res=>setTimeout(res,200));/* wait for the cloud to load (up to 8 s) */
    if(!sb){toast("Couldn't open the shared routine. Check your internet and open the link again.");return}
    const {data,error}=await sb.rpc('get_shared_routine',{code});
    if(error){toast("Couldn't open the shared routine. Check your internet and open the link again.");return}
    if(!data){toast('This shared routine was removed by its owner.');return}
    try{r=routineUnpack(data)}catch(e){toast('This share link is broken or incomplete.');return}}
  else{try{const t=h.slice(k.length),body=t.slice(1);let u8=b64u.dec(body);if(t[0]==='z'){u8=await zip(u8,false);if(!u8)throw 0}else if(t[0]!=='p')throw 0;r=routineUnpack(JSON.parse(new TextDecoder().decode(u8)))}
  catch(e){toast('This share link is broken or incomplete.');return}}
  const tot=r.steps.reduce((a,x)=>a+x.sec,0),when=[r.time,r.days.length===7?'Every day':r.days.length?r.days.map(d=>DAYS[d]).join(', '):''].filter(Boolean).join(' · ');
  if(S.tab!=='routines')setTab('routines');
  openSheet(`<h3>Add “${esc(r.name)}”?</h3>
  <p class="sub" style="margin:-4px 0 12px">Someone shared this routine with you.${when?' '+esc(when)+' ·':''} ${r.steps.length} step${r.steps.length===1?"":"s"}${tot?' · '+fm(tot):''}</p>
  <ol class="shlist">${r.steps.map(x=>`<li><span>${esc(x.name)}</span><span class="sub">${x.sec?fm(x.sec):''}</span></li>`).join('')}</ol>
  <div class="act"><span class="grow"></span><button class="ghost" id="shNo">Not now</button><button class="yb" id="shAdd">Add to my routines</button></div>`);
  $('#shNo').onclick=closeSheet;
  $('#shAdd').onclick=()=>{S.routines.push(r);save();closeSheet();render();toast(`Added <b>${esc(r.name)}</b> to your routines`,{icon:IC.check})}}
addEventListener('load',()=>setTimeout(openSharedRoutine,300));
addEventListener('hashchange',openSharedRoutine);

/* ---------- press and hold a routine (or right-click on a computer): a small menu next to it.
   Moving the finger turns it into a drag instead, and the menu goes away. ---------- */
function dupRoutine(r){const c=JSON.parse(JSON.stringify(r));c.id=nid();delete c.share;c.name=r.name+' (copy)';c.steps.forEach(s=>{const old=s.id;s.id=nid();(c.short||[]).forEach(x=>{if(x.id===old)x.id=s.id})});S.routines.splice(S.routines.indexOf(r)+1,0,c);save();return c}
let rmPtr='mouse',rmMoved=null,rmStart=null;
$('#routineList').addEventListener('pointerdown',e=>{rmPtr=e.pointerType;rmMoved=null;rmStart={x:e.clientX,y:e.clientY}},true);
addEventListener('pointermove',e=>{if(!rmStart||rmMoved)return;if(Math.hypot(e.clientX-rmStart.x,e.clientY-rmStart.y)>10){if(document.querySelector('.rmenu')){rmMoved=true;closeRoutineMenu()}}},{passive:true});
addEventListener('pointerup',()=>{if(rmMoved===null&&document.querySelector('.rmenu'))rmMoved=false;rmStart=null},true);
$('#routineList').addEventListener('contextmenu',e=>{const c=e.target.closest('.rcard');if(!c)return;e.preventDefault();if(e.pointerType==='touch'||rmPtr!=='mouse')return;routineMenu(c.dataset.ropen,c,false,e.clientX,e.clientY)});
function closeRoutineMenu(){const m=document.querySelector('.rmenu');if(!m)return;m.classList.add('out');setTimeout(()=>m.remove(),150)}
function routineMenu(id,card,held,mx,my){closeRoutineMenu();const r=S.routines.find(x=>x.id===id);if(!r)return;
  const m=document.createElement('div');m.className='menu rmenu';m.setAttribute('role','menu');
  m.innerHTML=`<button data-rm="go"><svg class="ico" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>Start</button><button data-rm="edit"><svg class="ico" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Edit routine</button><button data-rm="share"><svg class="ico" viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>Share</button><button data-rm="dup"><svg class="ico" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>Duplicate</button><button data-rm="arc"><svg class="ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>Archive</button><hr><button data-rm="del" class="danger"><svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>Delete</button>`;
  document.body.appendChild(m);
  /* next to the card: below it if there's room, otherwise above; on a computer, where you right-clicked */
  const b=card.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight,pad=10;
  let x=mx!=null?mx:b.right-w,y=my!=null?my:b.bottom+6;if(y+h>innerHeight-pad)y=(my!=null?my:b.top-6)-h;if(y<pad)y=pad;x=Math.max(pad,Math.min(x,innerWidth-w-pad));
  m.style.left=x+'px';m.style.top=y+'px';
  m.onclick=e=>{const a=e.target.closest('[data-rm]')?.dataset.rm;if(!a)return;closeRoutineMenu();
    if(a==='go')startRoutine(r.id);
    if(a==='edit')editRoutine(r.id);
    if(a==='share')shareRoutine(r);
    if(a==='dup'){dupRoutine(r);render();toast(`Duplicated <b>${esc(r.name)}</b>`,{icon:IC.check})}
    if(a==='arc'){r.archived=true;save();render();toast(`Archived <b>${esc(r.name)}</b>`,{action:'Undo',onAction:()=>{r.archived=false;save();render()}})}
    if(a==='del'){const at=S.routines.indexOf(r);S.routines=S.routines.filter(x=>x!==r);save();render();toast(`Deleted <b>${esc(r.name)}</b>`,{action:'Undo',onAction:()=>{S.routines.splice(Math.min(at,S.routines.length),0,r);save();render()}})}};
  setTimeout(()=>{const off=e=>{if(e.target.closest('.rmenu'))return;closeRoutineMenu();removeEventListener('pointerdown',off,true)};addEventListener('pointerdown',off,true)},0)}
addEventListener('keydown',e=>{if(e.key==='Escape')closeRoutineMenu()});
addEventListener('scroll',()=>closeRoutineMenu(),{passive:true,capture:true});
