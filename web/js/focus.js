/* ---------- focus ---------- */
const POMO=25*60000,BRK=5*60000;
const F=()=>S.focus;
const findItem=(sid,iid)=>{const s=S.subjects.find(x=>x.id===sid);return[s,s?.items.find(i=>i.id===iid)]};
const runEl=()=>{const r=F().run;return r&&r.phase!=='break'?Date.now()-r.seg:0};
function logSeg(end){const r=F().run;if(!r||r.phase==='break')return;const[s,it]=findItem(r.sid,r.iid);const ms=end-r.seg;if(ms<5000)return;
  S.logs.push({id:nid(),sid:r.sid,iid:r.iid,title:it?.title||s?.name||'',subj:s?.name||'',color:s?.color||'#3b74f0',start:r.seg,end,day:ymd(new Date(r.seg))});if(it)it.spent=(it.spent||0)+ms;
  const cut=Date.now()-60*864e5;S.logs=S.logs.filter(l=>l.end>cut)}
function startItem(sid,iid){const r=F().run;if(r&&r.sid===sid&&r.iid===iid&&r.phase!=='break'){stopFocus();return}
  if(r)stopFocus(true);const[,it]=findItem(sid,iid);if(iid&&!it)return;if(it&&(it.state==='done'||it.state==='todo'))it.state='prog';
  F().run={sid,iid,seg:Date.now(),phase:F().mode==='pomo'?'focus':'free',phaseAt:Date.now()};chime(660);save();render()}
function stopFocus(quiet){const r=F().run;if(!r)return;logSeg(Date.now());F().run=null;if(!quiet)chime(520);save();render()}
function focusTick(){const r=F().run;if(!r||F().mode!=='pomo')return;const el=Date.now()-r.phaseAt;
  if(r.phase==='focus'&&el>=POMO){logSeg(r.phaseAt+POMO);r.phase='break';r.phaseAt=r.phaseAt+POMO;chime(880);say('Time for a five minute break');save();render()}
  else if(r.phase==='break'&&el>=BRK){r.phase='focus';r.phaseAt=r.phaseAt+BRK;r.seg=r.phaseAt;chime(660);say('Break is over. Back to it');save();render()}}
const dayTotal=day=>S.logs.filter(l=>l.day===day).reduce((a,l)=>a+l.end-l.start,0)+(day===today()?runEl():0);
const subjTotal=sid=>S.logs.filter(l=>l.day===today()&&l.sid===sid).reduce((a,l)=>a+l.end-l.start,0)+(F().run?.sid===sid?runEl():0);
function focusItemLi(s,i,r,inToday){const run=r&&r.sid===s.id&&r.iid===i.id&&r.phase!=='break';const cls=run?'run':i.state==='done'?'dn':i.state==='half'?'half':i.state==='prog'||i.spent?'prog':'';
    return `<li data-id="${i.id}" class="${run?'running':''} ${i.state==='done'?'dn':''}"><button class="sq ${cls}" data-go="${s.id}|${i.id}" aria-label="${run?'Stop':'Start'} ${esc(i.title)}"></button><button class="it" data-dragok data-go="${s.id}|${i.id}"><span class="nm">${esc(i.title)}</span>${(()=>{const sp=i.spent||run?`<span class="sp" ${run?'data-live="1"':''}>${short((i.spent||0)+(run?runEl():0))}</span>`:'';const es=i.est?`<span class="es">${sp?'/ ':'Est '}${short(i.est*60000)}</span>`:'';const tt=today();const du=i.due&&!(inToday&&i.due===tt)?`<span class="du ${i.due<tt&&i.state!=='done'?'late':i.due===tt?'tod':''}">${dLabel(i.due)}</span>`:'';return sp||es||du?`<span class="im">${sp}${es}${du}</span>`:''})()}</button><button class="more" data-imore="${s.id}|${i.id}" aria-label="Status">${IC.more}</button></li>`}
function renderFocus(){const t=today(),r=F().run;$('#fSub').textContent=r?`${S.subjects.length} subjects · ${short(dayTotal(t))} today`:`${short(dayTotal(t))} today · Tap a subject or subtask to start`;
  document.querySelectorAll('.modes button').forEach(b=>b.classList.toggle('on',b.dataset.mode===F().mode));
  S.subjects.forEach(s=>s.items.forEach(i=>{if(i.state==='done'&&i.doneDay&&i.doneDay<t)i.hidden=true}));
  $('#subjList').innerHTML=S.subjects.map(s=>{const items=s.items.filter(i=>!i.hidden);return `<div class="subj ${r&&r.sid===s.id&&!r.iid&&r.phase!=='break'?'srun':''}" data-sid="${s.id}"><div class="shead"><button class="sbtn" data-dragok data-go="${s.id}|" aria-label="Start ${esc(s.name)}"><span class="sicon" style="background:${esc(s.color)}"></span><h3>${esc(s.name)}</h3></button><span class="st" data-st="${s.id}">${hms(subjTotal(s.id))}</span><button class="tg ${S.fcol?.[s.id]?'shut':''}" data-fcol="${s.id}" aria-label="${S.fcol?.[s.id]?'Show subtasks':'Hide subtasks'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><button class="more" data-smore="${s.id}" aria-label="Subject options">${IC.more}</button></div>
  ${S.fcol?.[s.id]?(items.some(i=>r&&r.iid===i.id)?`<p class="sub" style="padding:0 0 8px 22px;margin:0">Running: ${esc(items.find(i=>r&&r.iid===i.id).title)}</p>`:''):`<ul class="items">${items.map(i=>focusItemLi(s,i,r)).join('')}</ul>
  <div class="additem"><input placeholder="+ New subtask" data-add="${s.id}" aria-label="New subtask for ${esc(s.name)}" autocomplete="off"><div class="qchips" data-qc="${s.id}"></div></div>`}</div>`}).join('')||'<div class="empty">Add a subject, like Skripsi or Magang.</div>';
  const logs=S.logs.filter(l=>l.day===t).sort((a,b)=>b.start-a.start);
  $('#logList').innerHTML=logs.map(l=>`<li><span class="h">${hhmm(l.start)}–${hhmm(l.end)}</span><span><span class="cdot" style="background:${esc(l.color)}"></span>${esc(l.subj)} · ${esc(l.title)}</span><span class="d">${short(l.end-l.start)}</span></li>`).join('')||'<li><span></span><span class="sub">No sessions yet today.</span><span></span></li>';
  $('#logSum').textContent=logs.length?`${logs.length} sessions`:'';
  $('#fNow').dataset.k='';renderMusic();tickFocus()}
function tickFocus(){const r=F().run,tot=hms(dayTotal(today())),showT=F().show==='timer',pomo=F().mode==='pomo';
  let big=tot;if(showT){if(pomo){big=r?(r.phase==='break'?clock(BRK-(Date.now()-r.phaseAt)):clock(POMO-(Date.now()-r.phaseAt))):clock(POMO)}else big=r?clock(runEl()):'00:00'}
  $('#fTotal').textContent=big;$('#fLbl').textContent=showT?`${pomo?(r?.phase==='break'?'Break':'Pomodoro'):'Stopwatch'} · total today ${tot}`:'Total focus today';
  $('#fShow').textContent=showT?'Show total':pomo?'Show pomodoro':'Show stopwatch';
  document.querySelectorAll('[data-st]').forEach(e=>e.textContent=hms(subjTotal(e.dataset.st)));
  const live=document.querySelector('[data-live]');if(live&&r){const[,it]=findItem(r.sid,r.iid);live.textContent=short((it?.spent||0)+runEl())}
  let now='',bar=null,tv='';
  if(r){const[s,it]=findItem(r.sid,r.iid);const nm=esc(it?.title||'');const lab=it?`${esc(s?.name)} · ${nm}`:esc(s?.name);
    if(r.phase==='break'){tv=clock(BRK-(Date.now()-r.phaseAt));now=`<span class="dot"></span><span class="what">Break</span><span class="t">${tv}</span>`;bar=['Break',tv]}
    else if(r.phase==='focus'){tv=clock(POMO-(Date.now()-r.phaseAt))+' left';now=`<span class="dot"></span><span class="what">${lab}</span><span class="t">${tv}</span>`;bar=[it?.title||s?.name||'Focus',tv]}
    else{tv=clock(runEl());now=`<span class="dot"></span><span class="what">${lab}</span><span class="t">${tv}</span>`;bar=[it?.title||s?.name||'Focus',tv]}}
  const fn=$('#fNow'),k=r?`${r.sid}|${r.iid}|${r.phase}`:'none';
  if(showT&&now)now=now.replace(/<span class="t">.*?<\/span>/,'');
  $('#fStop').classList.toggle('show',!!r);const kk=k+(showT?'T':'');if(fn.dataset.k!==kk){fn.innerHTML=now;fn.dataset.k=kk}else{const tt=fn.querySelector('.t');if(tt)tt.textContent=tv}
  $('#runbar').classList.toggle('show',!!r&&S.tab!=='focus');if(document.body.classList.contains('rb')!==(!!r&&S.tab!=='focus')){document.body.classList.toggle('rb',!!r&&S.tab!=='focus');stickyTops()}if(bar){$('#rbTitle').textContent=bar[0];$('#rbTime').textContent=bar[1]}}
$('#rbStop').onclick=()=>stopFocus();$('#fShow').onclick=()=>{F().show=F().show==='timer'?'total':'timer';save();tickFocus()};$('#fStop').onclick=()=>stopFocus();
document.querySelector('.modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;if(F().run)stopFocus(true);F().mode=b.dataset.mode;save();render()};
$('#subjList').addEventListener('click',e=>{const fc=e.target.closest('[data-fcol]');if(fc){S.fcol=S.fcol||{};S.fcol[fc.dataset.fcol]=!S.fcol[fc.dataset.fcol];save();renderFocus();return}const g=e.target.closest('[data-go]'),im=e.target.closest('[data-imore]'),sm=e.target.closest('[data-smore]');
  if(g){const[s,i]=g.dataset.go.split('|');startItem(s,i)}
  if(im){const[sid,iid]=im.dataset.imore.split('|');itemMenu(sid,iid)}
  if(sm)subjMenu(sm.dataset.smore)});
const QD={};const qd=sid=>QD[sid]||(QD[sid]={due:today(),est:0});
function drawQc(sid){const el=document.querySelector(`[data-qc="${sid}"]`);if(!el)return;const s=S.subjects.find(x=>x.id===sid),q=qd(sid);
  el.innerHTML=`<button class="qc" data-qk="subj"><span class="sdot" style="background:${esc(s.color)}"></span>${esc(s.name)}</button><button class="qc ${q.due?'set':''}" data-qk="due"><svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>${q.due?dLabel(q.due):'No date'}</button><button class="qc ${q.est?'set':''}" data-qk="est"><svg class="ico" viewBox="0 0 24 24"><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/></svg>${q.est?short(q.est*60000):'Est. time'}</button>`}
const addSub=inp=>{const v=inp.value.trim();if(!v)return;const sid=inp.dataset.add,s=S.subjects.find(x=>x.id===sid),q=qd(sid);s.items.push({id:nid(),title:v,state:'todo',spent:0,due:q.due,est:q.est});QD[sid]={due:q.due,est:0};save();renderFocus();const n=document.querySelector(`[data-add="${sid}"]`);if(n){n.focus()}};
$('#subjList').addEventListener('keydown',e=>{const inp=e.target.closest('[data-add]');if(!inp||e.key!=='Enter')return;addSub(inp)});
$('#subjList').addEventListener('focusin',e=>{const inp=e.target.closest('[data-add]');if(!inp)return;inp.parentNode.classList.add('open');drawQc(inp.dataset.add)});
$('#subjList').addEventListener('focusout',e=>{const inp=e.target.closest('[data-add]');if(!inp)return;setTimeout(()=>{if(document.activeElement!==inp&&!scrim2.classList.contains('show')&&!inp.value)inp.parentNode.classList.remove('open')},150)});
$('#subjList').addEventListener('mousedown',e=>{if(e.target.closest('.qc'))e.preventDefault()});
$('#subjList').addEventListener('click',e=>{const b=e.target.closest('.qc');if(!b)return;e.stopPropagation();const sid=b.parentNode.dataset.qc,q=qd(sid),k=b.dataset.qk,inp=document.querySelector(`[data-add="${sid}"]`);
  const back=()=>{drawQc(sid);setTimeout(()=>inp&&inp.focus(),30)};
  if(k==='due'){const t=today();SH2.open(`<h3>Deadline</h3><button class="opt" data-v="${t}">Today</button><button class="opt" data-v="${addDays(t,1)}">Tomorrow</button><label class="fld">Pick a date<input type="date" id="qdD" value="${esc(q.due)}"></label><button class="opt" data-v="">No date</button>`);
    sheet2.querySelectorAll('[data-v]').forEach(x=>x.onclick=()=>{q.due=x.dataset.v;SH2.close();back()});$('#qdD').onchange=ev=>{q.due=ev.target.value;SH2.close();back()}}
  if(k==='est'){const E=[[15,'15m'],[25,'25m'],[30,'30m'],[45,'45m'],[60,'1h'],[90,'1.5h'],[120,'2h']];SH2.open(`<h3>Estimated time</h3><div class="mmss" style="justify-content:flex-start;margin-bottom:12px"><label><input type="number" id="qdE" min="0" step="5" value="${q.est||''}" placeholder="0" data-focus aria-label="Minutes"><span>minutes</span></label><button class="yb" id="qdOk">Set</button></div><div class="presets">${E.map(([m,l])=>`<button data-v="${m}" class="${q.est===m?'on':''}">${l}</button>`).join('')}<button data-v="0">None</button></div>`);
    sheet2.querySelectorAll('[data-v]').forEach(x=>x.onclick=()=>{q.est=+x.dataset.v;SH2.close();back()});const ok=()=>{q.est=Math.max(0,Math.round(+$('#qdE').value||0));SH2.close();back()};$('#qdOk').onclick=ok;$('#qdE').onkeydown=ev=>{if(ev.key==='Enter')ok()}}
  if(k==='subj'){SH2.open(`<h3>Subject</h3>${S.subjects.map(x=>`<button class="opt" data-v="${x.id}"><span class="sdot" style="background:${esc(x.color)};display:inline-block;margin-right:8px"></span>${esc(x.name)}</button>`).join('')}`);
    sheet2.querySelectorAll('[data-v]').forEach(x=>x.onclick=()=>{const v=inp.value;SH2.close();if(x.dataset.v===sid){back();return}QD[x.dataset.v]={...q};const ni=document.querySelector(`[data-add="${x.dataset.v}"]`);if(ni){ni.value=v;inp.value='';inp.parentNode.classList.remove('open');ni.focus();ni.scrollIntoView({block:'center'})}})}},true);
dragSort($('#subjList'),{rowSel:'.items li',findList:y=>{const ss=[...document.querySelectorAll('#subjList .subj')].filter(s=>s.querySelector('ul.items'));if(!ss.length)return null;let s=ss.find(x=>{const b=x.getBoundingClientRect();return y>=b.top&&y<=b.bottom});if(!s)s=y<ss[0].getBoundingClientRect().top?ss[0]:ss[ss.length-1];return s.querySelector('ul.items')},
  onDrop:()=>{const all={};S.subjects.forEach(s=>s.items.forEach(i=>all[i.id]=i));const r=F().run;
    document.querySelectorAll('#subjList .subj').forEach(el=>{const s=S.subjects.find(x=>x.id===el.dataset.sid);const ul=el.querySelector('ul.items');if(!s||!ul)return;const ids=[...ul.querySelectorAll('li')].map(li=>li.dataset.id);
      const keep=s.items.filter(i=>!ids.includes(i.id)&&(i.hidden||!document.querySelector(`#subjList li[data-id="${i.id}"]`)));s.items=[...ids.map(id=>all[id]).filter(Boolean),...keep];if(r&&ids.includes(r.iid))r.sid=s.id});
    save();renderFocus()}});
dragSort($('#subjList'),{rowSel:'.subj',skip:'.items li,.additem',findList:()=>$('#subjList'),onDrop:()=>{const ids=[...document.querySelectorAll('#subjList .subj')].map(e=>e.dataset.sid);S.subjects.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));save();renderFocus()}});
function itemMenu(sid,iid){const[s,it]=findItem(sid,iid);if(!it)return;
  const t0=today(),EST=[[0,'None'],[15,'15m'],[25,'25m'],[30,'30m'],[45,'45m'],[60,'1h'],[90,'1.5h'],[120,'2h']];let est=it.est||0,due=it.due||'';
  openSheet(`<h3>${esc(it.title)}</h3><p class="sub" style="margin:-6px 0 12px">Total ${short(it.spent||0)} in ${esc(s.name)}</p>
  <div class="tog" id="iState" style="margin-bottom:12px">${[['todo','Not done'],['half','Half-done'],['done','Done']].map(([k,l])=>`<button data-s="${k}" class="${(it.state==='prog'?'todo':it.state)===k?'on':''}">${l}</button>`).join('')}</div>
  <label class="fld">Name<input id="iName" value="${esc(it.title)}"></label>
  <div class="fld">Estimated time<div class="tog" id="iEst">${EST.map(([m,l])=>`<button data-m="${m}" class="${est===m?'on':''}">${l}</button>`).join('')}<input id="iEstC" type="number" min="0" step="5" placeholder="Type min" value="${EST.some(x=>x[0]===est)?'':est}" style="width:84px;min-height:34px;padding:4px 10px;font-size:14px" aria-label="Custom minutes"></div></div>
  <div class="fld">Deadline<div class="tog" id="iDue"><button data-d="" class="${!due?'on':''}">None</button><button data-d="${t0}" class="${due===t0?'on':''}">Today</button><button data-d="${addDays(t0,1)}" class="${due===addDays(t0,1)?'on':''}">Tomorrow</button><input id="iDueC" type="date" value="${esc(due)}" style="width:auto;min-height:34px;padding:4px 10px;font-size:14px" aria-label="Pick a date"></div></div>
  <div class="act"><button class="ghost danger" id="iDel">Delete subtask</button><span class="grow"></span><button class="ghost" id="iNo">Cancel</button><button class="yb" id="iOk">Save</button></div>`);
  const tg=(id,attr,f)=>$('#'+id).onclick=e=>{const b=e.target.closest(`[${attr}]`);if(!b)return;f(b.getAttribute(attr));$('#'+id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
  let st=it.state;tg('iState','data-s',v=>st=v);
  tg('iEst','data-m',v=>{est=+v;$('#iEstC').value=''});$('#iEstC').oninput=e=>{est=+e.target.value||0;$('#iEst').querySelectorAll('button').forEach(x=>x.classList.remove('on'))};
  tg('iDue','data-d',v=>{due=v;$('#iDueC').value=v});$('#iDueC').onchange=e=>{due=e.target.value;$('#iDue').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.d===due))};
  $('#iNo').onclick=closeSheet;
  $('#iOk').onclick=()=>{it.title=$('#iName').value.trim()||it.title;it.est=est;it.due=due;
    const was=it.state==='prog'?'todo':it.state;if(st!==was){const r=F().run;if(r&&r.iid===iid)stopFocus(true);it.state=st==='todo'&&it.spent?'prog':st;it.doneDay=st==='done'?today():'';it.hidden=false;if(st==='done')chime(990)}
    save();closeSheet();render()};
  $('#iDel').onclick=()=>{const r=F().run;if(r&&r.iid===iid)stopFocus(true);s.items=s.items.filter(x=>x.id!==iid);save();closeSheet();render()}}
function subjMenu(sid){const s=S.subjects.find(x=>x.id===sid);const isNew=!s;const d=s?{...s}:{id:nid(),name:'',color:PAL[S.subjects.length%PAL.length],items:[]};
  openSheet(`<h3>${isNew?'New subject':'Edit subject'}</h3><label class="fld">Name<input id="sName" value="${esc(d.name)}" placeholder="e.g. Reading" data-focus></label><div class="fld">Colour<div style="display:flex;gap:8px;flex-wrap:wrap">${PAL.map(c=>`<button data-c="${c}" aria-label="Colour ${c}" style="width:40px;height:40px;border-radius:12px;background:${c};outline:${c===d.color?'3px solid var(--ink)':'0'};outline-offset:2px"></button>`).join('')}</div></div>
  ${!isNew&&s.items.some(i=>i.hidden)?`<button class="opt" id="sShow">Show finished subtasks again</button>`:''}
  <div class="act">${isNew?'':'<button class="ghost danger" id="sDel">Delete subject</button>'}<span class="grow"></span><button class="yb" id="sOk">Save</button></div>`);
  sheet.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{d.color=b.dataset.c;sheet.querySelectorAll('[data-c]').forEach(x=>x.style.outline=x===b?'3px solid var(--ink)':'0')});
  const sh=$('#sShow');if(sh)sh.onclick=()=>{s.items.forEach(i=>{i.hidden=false;if(i.state==='done')i.doneDay=today()});save();closeSheet();render()};
  if(!isNew)$('#sDel').onclick=e=>{if(e.currentTarget.dataset.sure){if(F().run?.sid===sid)stopFocus(true);S.subjects=S.subjects.filter(x=>x.id!==sid);save();closeSheet();render()}else{e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete'}};
  $('#sOk').onclick=()=>{d.name=$('#sName').value.trim();if(!d.name){$('#sName').focus();return}if(isNew)S.subjects.push(d);else Object.assign(s,{name:d.name,color:d.color});save();closeSheet();render()}}
$('#addSubj').onclick=()=>subjMenu(null);


/* ---------- focus background ---------- */
const FBG=[['Ocean','#2456c9','#5b8ff5'],['Sunset','#ff7a59','#ffb347'],['Berry','#c2255c','#7048e8'],['Forest','#1b5e3a','#3fae6a'],['Night','#141a33','#3b4a8a'],['Peach','#f783ac','#ffc078'],['Teal','#0b7285','#38d9a9'],['Graphite','#212529','#495057']];
let fbgDim=null;
function applyFbg(){const f=S.fbg||{type:'preset',i:0},el=$('#fhero');if(!el)return;
  if(f.type==='photo'&&f.img){const d=(f.dim??30)/100,z=(f.zoom??100)/100;
    el.style.backgroundImage=`linear-gradient(rgba(0,0,0,${(d*.8).toFixed(3)}),rgba(0,0,0,${Math.min(.95,d*1.2).toFixed(3)})),url("${f.img}")`;
    el.style.backgroundPosition=`center, ${f.px??50}% ${f.py??50}%`;
    const size=()=>{const w=el.offsetWidth,h=el.offsetHeight;if(!w||!fbgDim||fbgDim.src!==f.img){el.style.backgroundSize='cover';return}const k=Math.max(w/fbgDim.w,h/fbgDim.h)*z;el.style.backgroundSize=`cover, ${Math.round(fbgDim.w*k)}px ${Math.round(fbgDim.h*k)}px`};
    if(!fbgDim||fbgDim.src!==f.img){const im=new Image();im.onload=()=>{fbgDim={src:f.img,w:im.naturalWidth,h:im.naturalHeight};size()};im.onerror=()=>{el.style.backgroundImage='';el.style.backgroundSize='';el.style.backgroundPosition=''};im.src=f.img}size();return}
  el.style.backgroundPosition='';el.style.backgroundSize='';
  {const c=f.type==='custom'?[f.c1,f.c2]:FBG[f.i||0].slice(1);el.style.backgroundImage=`linear-gradient(${f.type==='custom'?(f.a??160):160}deg,${c[0]},${c[1]})`}}
function heroDrag(on){const el=$('#fhero');el.classList.toggle('bgedit',on);if(!on||el.dataset.dragOk)return;el.dataset.dragOk=1;
  const pts=new Map();let start=null;
  const geo=()=>{const f=S.fbg,w=el.offsetWidth,h=el.offsetHeight;if(!fbgDim)return{ex:0,ey:0};const k=Math.max(w/fbgDim.w,h/fbgDim.h)*((f.zoom??100)/100);return{ex:fbgDim.w*k-w,ey:fbgDim.h*k-h}};
  el.addEventListener('pointerdown',e=>{if(!el.classList.contains('bgedit'))return;e.preventDefault();el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const f=S.fbg;
    const p=[...pts.values()];start={px:f.px??50,py:f.py??50,zoom:f.zoom??100,x:p[0].x,y:p[0].y,dist:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0}});
  el.addEventListener('pointermove',e=>{if(!el.classList.contains('bgedit')||!pts.has(e.pointerId)||!start)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const f=S.fbg,p=[...pts.values()];
    if(p.length>1&&start.dist){f.zoom=Math.round(Math.min(250,Math.max(100,start.zoom*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/start.dist)))}
    else{const g=geo(),z=+(S.ui?.size||0.9);const dx=(p[0].x-start.x)/z,dy=(p[0].y-start.y)/z;if(g.ex>0)f.px=Math.round(Math.min(100,Math.max(0,start.px-dx/g.ex*100)));if(g.ey>0)f.py=Math.round(Math.min(100,Math.max(0,start.py-dy/g.ey*100)))}
    applyFbg();[['bgPy','py'],['bgPx','px'],['bgZ','zoom']].forEach(([id,k])=>{const r=document.getElementById(id);if(r)r.value=f[k]??(k==='zoom'?100:50)})});
  const up=e=>{pts.delete(e.pointerId);if(!pts.size){start=null;save()}else{const f=S.fbg,p=[...pts.values()];start={px:f.px??50,py:f.py??50,zoom:f.zoom??100,x:p[0].x,y:p[0].y,dist:0}}};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{if(!el.classList.contains('bgedit'))return;e.preventDefault();const f=S.fbg;f.zoom=Math.min(250,Math.max(100,(f.zoom??100)-Math.sign(e.deltaY)*8));applyFbg();const r=document.getElementById('bgZ');if(r)r.value=f.zoom;clearTimeout(el._wt);el._wt=setTimeout(save,400)},{passive:false})}
function bgAdjust(){const f=S.fbg;if(!f||f.type!=='photo')return;scrim2.classList.add('clear');heroDrag(true);
  SH2.open(`<h3 style="margin-bottom:2px">Adjust photo</h3><p class="sub" style="margin:0 0 8px">Drag the photo to move it, pinch to zoom.</p><div class="bgadj"><label>Darkness<input type="range" id="bgDim" min="0" max="85" value="${f.dim??30}"></label><label>Up / down<input type="range" id="bgPy" min="0" max="100" value="${f.py??50}"></label><label>Left / right<input type="range" id="bgPx" min="0" max="100" value="${f.px??50}"></label><label>Zoom<input type="range" id="bgZ" min="100" max="250" value="${f.zoom??100}"></label></div><div class="act" style="margin-top:8px"><button class="ghost" id="bgReset">Reset</button><span class="grow"></span><button class="yb" id="bgAdjOk">Done</button></div>`);
  const ids=[['bgDim','dim',30],['bgPy','py',50],['bgPx','px',50],['bgZ','zoom',100]];
  ids.forEach(([id,k])=>{const r=$('#'+id);r.oninput=()=>{S.fbg[k]=+r.value;applyFbg()};r.onchange=()=>save()});
  $('#bgReset').onclick=()=>{ids.forEach(([id,k,v])=>{S.fbg[k]=v;$('#'+id).value=v});save();applyFbg()};
  $('#bgAdjOk').onclick=()=>{save();heroDrag(false);SH2.close();setTimeout(()=>scrim2.classList.remove('clear'),250)}}
/* decode a picked photo into a small JPEG; checks the result is not blank (some phones fail silently) */
async function photoToJpeg(file){const MAX=1400;
  const toCanvas=(src,w,h)=>{const k=Math.min(1,MAX/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);return c};
  const blank=c=>{try{const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;let same=0,n=0;for(let i=0;i<d.length;i+=4*Math.max(1,Math.floor(d.length/4/400))){n++;if(d[i]===128&&d[i+1]===128&&d[i+2]===128)same++}return same>n*0.98}catch(e){return false}};
  // 1) createImageBitmap (handles rotation and big photos well)
  try{if(window.createImageBitmap){const bm=await createImageBitmap(file,{imageOrientation:'from-image'});const c=toCanvas(bm,bm.width,bm.height);bm.close&&bm.close();if(!blank(c))return c.toDataURL('image/jpeg',0.8)}}catch(e){}
  // 2) classic <img> via FileReader
  try{const url=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
    const im=new Image();im.src=url;await (im.decode?im.decode():new Promise((res,rej)=>{im.onload=res;im.onerror=rej}));
    const c=toCanvas(im,im.naturalWidth,im.naturalHeight);if(!blank(c))return c.toDataURL('image/jpeg',0.8)}catch(e){}
  return null}
function bgSheet(){const f=S.fbg||(S.fbg={type:'preset',i:0});const cu={c1:f.c1||'#7048e8',c2:f.c2||'#f06595',a:f.a??160};
  openSheet(`<h3>Timer background</h3>
  <div class="k2" style="margin-top:0">Gradients</div><div class="bgp" id="bgPre">${FBG.map(([n,a,b],i)=>`<button data-i="${i}" class="${f.type==='preset'&&(f.i||0)===i?'on':''}" style="background-image:linear-gradient(160deg,${a},${b})">${n}</button>`).join('')}</div>
  <div class="k2">Your own gradient</div><div class="cg2"><input type="color" id="bgC1" value="${cu.c1}" aria-label="First colour"><input type="color" id="bgC2" value="${cu.c2}" aria-label="Second colour"><input type="range" id="bgA" min="0" max="360" value="${cu.a}" aria-label="Angle"><button class="ghost" id="bgUse">Use</button></div>
  <div class="k2">Photo</div><div class="act" style="margin-top:0"><label class="ghost" style="cursor:pointer">Upload photo<input type="file" id="bgFile" accept="image/*" hidden></label>${f.type==='photo'?'<button class="ghost" id="bgAdj">Adjust photo</button><button class="ghost danger" id="bgRm">Remove</button>':''}</div><p class="sub danger" id="bgErr"></p>

  <div class="act"><span class="grow"></span><button class="yb" id="bgOk">Done</button></div>`);
  const prev=()=>{const el=$('#fhero');el.style.backgroundImage=`linear-gradient(${$('#bgA').value}deg,${$('#bgC1').value},${$('#bgC2').value})`};
  ['bgC1','bgC2','bgA'].forEach(id=>$('#'+id).oninput=prev);
  $('#bgUse').onclick=()=>{S.fbg={type:'custom',c1:$('#bgC1').value,c2:$('#bgC2').value,a:+$('#bgA').value};save();applyFbg();sheet.querySelectorAll('#bgPre button').forEach(b=>b.classList.remove('on'))};
  $('#bgPre').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;S.fbg={type:'preset',i:+b.dataset.i};save();applyFbg();sheet.querySelectorAll('#bgPre button').forEach(x=>x.classList.toggle('on',x===b))};
  $('#bgFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;$('#bgErr').textContent='Loading photo…';
    const data=await photoToJpeg(file);
    if(!data){$('#bgErr').textContent='Could not read that photo. Try another one, or a screenshot of it.';return}
    const old=S.fbg;S.fbg={type:'photo',img:data,dim:30,px:50,py:50,zoom:100};fbgDim=null;
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(x){S.fbg=old;$('#bgErr').textContent='That photo is too big to save. Try a smaller one.';return}
    save();applyFbg();bgSheet()};
  const adj=$('#bgAdj');if(adj)adj.onclick=()=>{closeSheet();setTimeout(bgAdjust,220)};
  const rm=$('#bgRm');if(rm)rm.onclick=()=>{S.fbg={type:'preset',i:0};save();applyFbg();bgSheet()};
  $('#bgOk').onclick=()=>{applyFbg();closeSheet()}}
$('#fBg').onclick=bgSheet;

/* ---------- music ---------- */
function embedUrl(u){try{const x=new URL(u);
  if(/spotify\.com$/.test(x.hostname)){const m=x.pathname.match(/\/(playlist|album|track|show|episode)\/([A-Za-z0-9]+)/);if(m)return{src:`https://open.spotify.com/embed/${m[1]}/${m[2]}`,h:152}}
  if(/youtube\.com$|youtu\.be$/.test(x.hostname)){const list=x.searchParams.get('list');const v=x.hostname.includes('youtu.be')?x.pathname.slice(1):x.searchParams.get('v');
    const sh=x.pathname.match(/^\/(shorts|live|embed)\/([\w-]+)/),vid=v||(sh&&sh[2]),q='playsinline=1&rel=0';
    if(vid)return{src:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?${q}${list&&!/^RD/.test(list)?'&list='+encodeURIComponent(list):''}`,h:220};
    if(list&&!/^RD/.test(list))return{src:`https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&${q}`,h:220}}}catch(e){}return null}
const isMix=u=>{try{return /^RD/.test(new URL(u).searchParams.get('list')||'')}catch(e){return false}};
const mixNote='<p class="note" style="text-align:center;margin:8px 0 0">This is a YouTube Mix, which can\'t play inside the app. Tap <b>Open in new tab</b> to play the full mix, or use your own playlist.</p>';
const mKind=u=>{try{const x=new URL(u);if(/spotify/.test(x.hostname)){const m=x.pathname.match(/\/(playlist|album|track|show|episode)\//);return 'Spotify '+(m?m[1]:'link')}if(/youtu/.test(x.hostname))return x.searchParams.get('list')?'YouTube playlist':'YouTube video'}catch(e){}return 'Link'};
const mItem=u=>(S.musicLib||[]).find(x=>x.url===u);
const mThumb=u=>mItem(u)?.thumb||'';
const ytId=u=>{try{const x=new URL(u);if(x.hostname.includes('youtu.be'))return x.pathname.slice(1);return x.searchParams.get('v')||(x.pathname.match(/^\/(shorts|live|embed)\/([\w-]+)/)||[])[2]||''}catch(e){return''}};
async function musicMeta(u){const tries=[/spotify\.com/.test(u)?'https://open.spotify.com/oembed?url='+encodeURIComponent(u):'https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(u),'https://noembed.com/embed?url='+encodeURIComponent(u)];
  for(const t of tries){try{const r=await fetch(t);if(!r.ok)continue;const j=await r.json();if(j.error)continue;if(j.title||j.thumbnail_url)return{title:j.title||'',thumb:j.thumbnail_url||''}}catch(e){}}
  const id=ytId(u);return id?{title:'',thumb:`https://i.ytimg.com/vi/${id}/mqdefault.jpg`}:null}
async function fillMeta(m,force){if(!m||(m.metaTried&&!force))return;m.metaTried=true;const r=await musicMeta(m.url);if(!r)return;
  if(r.thumb)m.thumb=r.thumb;if(r.title&&(m.auto!==false&&(m.auto||!m.name||m.name===mKind(m.url))))m.name=r.title;save();
  document.querySelectorAll('.mrow[data-u]').forEach(row=>{if(row.dataset.u!==m.url)return;const th=row.querySelector('.mth');if(th&&m.thumb)th.innerHTML=`<img src="${esc(m.thumb)}" alt="" loading="lazy">`;const b=row.querySelector('.mn b');if(b)b.textContent=m.name||mKind(m.url)});
  try{renderMusic(true)}catch(e){}if(typeof P!=='undefined'&&P){try{drawPlayer()}catch(e){}}}
const mthumbHtml=(u,cls='mth')=>{const t=mThumb(u);return `<span class="${cls}">${t?`<img src="${esc(t)}" alt="" loading="lazy">`:'♪'}</span>`};
const mName=u=>(S.musicLib||[]).find(x=>x.url===u)?.name||mKind(u);
function addMusic(url,name){url=url.trim();if(!/^https:\/\//.test(url))return false;const old=(S.musicLib||[]).find(x=>x.url===url);S.musicLib=(S.musicLib||[]).filter(x=>x.url!==url);const typed=(name||'').trim();const m={url,name:typed||old?.name||mKind(url),auto:typed?false:(old?old.auto!==false:true),thumb:old?.thumb||''};S.musicLib.unshift(m);S.musicLib=S.musicLib.slice(0,30);save();if(!m.thumb||m.auto)fillMeta(m,true);return true}
function musicPicker(cur,cb){(S.musicLib||[]).forEach(m=>fillMeta(m));const draw=()=>{const L=S.musicLib||[];SH2.open(`<h3>Music</h3>${L.length?`<div class="pick">${L.map((m,i)=>`<label class="mrow" data-u="${esc(m.url)}"><input type="radio" name="mp" data-i="${i}" ${m.url===cur?'checked':''}>${mthumbHtml(m.url)}<span class="mn"><b>${esc(m.name||mKind(m.url))}</b>${m.name&&m.name!==mKind(m.url)?`<small>${esc(mKind(m.url))}</small>`:''}</span><button class="xb" data-del="${i}" aria-label="Remove">×</button></label>`).join('')}</div>`:'<p class="sub">No saved music yet.</p>'}
    <div class="k2">Add a link</div><input id="mpUrl" placeholder="Spotify or YouTube link" ${L.length?'':'data-focus'}><p class="note" id="mpHint" style="margin:6px 2px 0">Songs and your own YouTube playlists play here. YouTube Mix playlists can't, so open those in YouTube instead.</p><input id="mpName" placeholder="Name (optional, uses the title if empty)" style="margin-top:8px">
    <div class="act">${cur?'<button class="ghost danger" id="mpOff">No music</button>':''}<span class="grow"></span><button class="ghost" id="mpNo">Cancel</button><button class="yb" id="mpAdd">Add and play</button></div>`);
    const pk=sheet2.querySelector('.pick');if(pk){pk.onchange=e=>{const i=e.target.dataset.i;if(i===undefined)return;cb(L[+i].url);SH2.close()};pk.onclick=e=>{const d=e.target.closest('[data-del]');if(d){e.preventDefault();L.splice(+d.dataset.del,1);save();draw()}}}
    $('#mpNo').onclick=()=>SH2.close();const off=$('#mpOff');if(off)off.onclick=()=>{cb('');SH2.close()};
    $('#mpAdd').onclick=()=>{const u=$('#mpUrl').value.trim();if(!addMusic(u,$('#mpName').value)){$('#mpUrl').focus();return}cb(u);SH2.close()}};draw()}
function renderMusic(metaOnly){const u=S.music||'';const box=$('#musicBox');$('#musicName').innerHTML=u?`${mthumbHtml(u,'mth sm')}<span>${esc(mName(u))}</span>`:'';if(metaOnly)return;$('#musicPick').textContent=u?'Change':'Choose';if(box.dataset.u===u&&box.dataset.done)return;box.dataset.u=u;box.dataset.done=1;
  if(!/^https:\/\//.test(u)){box.innerHTML='<p class="note" style="margin-top:4px">Pick a saved playlist or add a new link.</p>';return}
  const em=embedUrl(u);box.innerHTML=(em?`<iframe src="${esc(em.src)}" height="${em.h}" allow="autoplay; encrypted-media; clipboard-write" referrerpolicy="strict-origin-when-cross-origin" loading="lazy" title="Music player"></iframe>`:'')+(isMix(u)?mixNote.replace('Open in new tab','Open in a new tab'):'')+`<p class="note"><a href="${esc(u)}" target="_blank" rel="noopener">Open in a new tab</a> if the player doesn't show up.</p>`}
$('#musicPick').onclick=()=>musicPicker(S.music,u=>{S.music=u;save();renderMusic()});

