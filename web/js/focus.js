/* ---------- focus ---------- */
/* pomodoro lengths, your own (Focus › tap Pomodoro again); minutes */
const POMO_DEFAULT={focus:25,brk:5},POMO_LIMITS={focus:[5,120],brk:[1,60]};
const POMO_PRESETS=[[25,5],[50,10],[90,15]];
const pomoCfg=()=>({...POMO_DEFAULT,...(S.pomo||{})});
const pomoMs=()=>pomoCfg().focus*60000,brkMs=()=>pomoCfg().brk*60000;
/* a paused session ends by itself after this long, so a forgotten pause doesn't hang around */
const PAUSE_LIMIT_MS=60*60000;
const F=()=>S.focus;
const findItem=(sid,iid)=>{const s=S.subjects.find(x=>x.id===sid);return[s,s?.items.find(i=>i.id===iid)]};
const runEl=()=>{const r=F().run;return r&&r.phase!=='break'&&!r.paused?Date.now()-r.seg:0};
const nowRef=r=>r.paused?r.pausedAt:Date.now();
/* time on the current session's clock: stopwatch time (all parts before pauses) or pomodoro time left */
const sessEl=r=>(r.acc||0)+runEl();
const sessClock=r=>F().mode==='pomo'?clock((r.phase==='break'?brkMs():pomoMs())-(nowRef(r)-r.phaseAt)):clock(sessEl(r));
const FOCUS_LOG_DAYS=90;/* single focus sessions are kept this long; totals stay in Progress and the recap */
function logSeg(end){const r=F().run;if(!r||r.phase==='break'||r.paused)return;const[s,it]=findItem(r.sid,r.iid);const ms=end-r.seg;if(ms<5000)return;logActivity('focus',ms);
  const lg={id:nid(),sid:r.sid,iid:r.iid,title:it?.title||s?.name||'',subj:s?.name||'',color:s?.color||'#3b74f0',start:r.seg,end,day:ymd(new Date(r.seg)),mode:F().mode==='pomo'?'pomo':'stop'};S.logs.push(lg);if(typeof recAdd==='function')recAdd(lg);if(it)it.spent=(it.spent||0)+ms;
  const cut=Date.now()-FOCUS_LOG_DAYS*864e5;S.logs=S.logs.filter(l=>l.end>cut)}
function startItem(sid,iid){const r=F().run;if(r&&r.sid===sid&&r.iid===iid&&r.paused){resumeFocus();return}if(r&&r.sid===sid&&r.iid===iid&&r.phase!=='break'){stopFocus();return}
  if(r)stopFocus(true);const[,it]=findItem(sid,iid);if(iid&&!it)return;if(it&&(it.state==='done'||it.state==='todo'))it.state='prog';
  F().run={sid,iid,seg:Date.now(),phase:F().mode==='pomo'?'focus':'free',phaseAt:Date.now()};track('focus');track(F().mode==='pomo'?'pomo':'stop');if(F().mode==='pomo')track('pl'+pomoCfg().focus);/* which Pomodoro length, for the recap */chime(660);save();render()}
/* pause: the time so far is saved, and nothing counts (subject or total) until you resume */
function pauseFocus(){const r=F().run;if(!r||r.paused)return;const now=Date.now();if(r.phase!=='break')r.acc=(r.acc||0)+(now-r.seg);logSeg(now);r.paused=true;r.pausedAt=now;chime(520);save();render()}
function resumeFocus(){const r=F().run;if(!r||!r.paused)return;const now=Date.now();r.phaseAt+=now-r.pausedAt;r.seg=now;r.paused=false;delete r.pausedAt;chime(660);save();render()}
const togglePause=()=>{const r=F().run;if(!r)return;r.paused?resumeFocus():pauseFocus()};
function stopFocus(quiet){const r=F().run;if(!r)return;logSeg(Date.now());F().run=null;if(!quiet)chime(520);save();render()}
function focusTick(){const r=F().run;if(r?.paused&&Date.now()-r.pausedAt>PAUSE_LIMIT_MS){stopFocus(true);toast('Your paused focus session ended after an hour. The time before the pause is saved.');return}
  if(!r||r.paused||F().mode!=='pomo'){if(typeof cdKey!=='undefined'&&cdKey)stopCountdown();return}const el=Date.now()-r.phaseAt;
  const left=(r.phase==='focus'?pomoMs():brkMs())-el,key=r.phase+r.phaseAt;if(left>0&&left<=COUNTDOWN_MS+300)countdownBeeps(left,key);
  if(r.phase==='focus'&&el>=pomoMs()){logSeg(r.phaseAt+pomoMs());r.phase='break';r.phaseAt=r.phaseAt+pomoMs();if(cdKey!==key)endTone();cdKey='';setTimeout(()=>say(`Time for a ${pomoCfg().brk} minute break`),CD.END*1000);save();render()}
  else if(r.phase==='break'&&el>=brkMs()){r.phase='focus';r.phaseAt=r.phaseAt+brkMs();r.seg=r.phaseAt;if(cdKey!==key)endTone();cdKey='';setTimeout(()=>say('Break is over. Back to it'),CD.END*1000);save();render()}}
const dayTotal=day=>S.logs.filter(l=>l.day===day).reduce((a,l)=>a+l.end-l.start,0)+(day===today()?runEl():0);
const stTxt=sid=>hms(subjTotal(sid));
const subjTotal=sid=>S.logs.filter(l=>l.day===today()&&l.sid===sid).reduce((a,l)=>a+l.end-l.start,0)+(F().run?.sid===sid?runEl():0);
function focusItemLi(s,i,r,inToday){const run=r&&r.sid===s.id&&r.iid===i.id&&r.phase!=='break';const cls=run?'run':i.state==='done'?'dn':i.state==='half'?'half':i.state==='prog'||i.spent?'prog':'';
    return `<li data-id="${i.id}" class="${run?'running':''} ${i.state==='done'?'dn':''}"><button class="sq ${cls}" data-idone="${s.id}|${i.id}" aria-label="${i.state==='done'?'Mark not done':'Mark done'}: ${esc(i.title)}">${i.state==='done'?IC.check:''}</button><button class="it" data-dragok data-go="${s.id}|${i.id}"><span class="nm">${esc(i.title)}</span>${(()=>{const sp=i.spent||run?`<span class="sp" ${run?'data-live="1"':''}>${mss((i.spent||0)+(run?runEl():0))}</span>`:'';const es=i.est?`<span class="es">${sp?'/ ':'Est '}${short(i.est*60000)}</span>`:'';const tt=today();const du=i.due&&!(inToday&&i.due===tt)?`<span class="du ${i.due<tt&&i.state!=='done'?'late':i.due===tt?'tod':''}">${dLabel(i.due)}</span>`:'';return sp||es||du?`<span class="im">${sp}${es}${du}</span>`:''})()}</button><button class="more" data-imore="${s.id}|${i.id}" aria-label="Status">${IC.more}</button></li>`}
function renderFocus(){const t=today(),r=F().run;$('#fSub').textContent=r?`${S.subjects.length} subjects · ${short(dayTotal(t))} today`:`${short(dayTotal(t))} today · Tap ▶ or a subtask to start`;
  document.querySelectorAll('.modes button').forEach(b=>b.classList.toggle('on',b.dataset.mode===F().mode));paintPomoBtn();
  S.subjects.forEach(s=>s.items.forEach(i=>{if(i.state==='done'&&i.doneDay&&i.doneDay<t)i.hidden=true}));
  const cards=S.subjects.map(s=>{const items=s.items.filter(i=>!i.hidden);return `<div class="subj ${r&&r.sid===s.id&&!r.iid&&r.phase!=='break'?'srun':''}" data-sid="${s.id}"><div class="shead"><button class="sbtn" data-dragok data-fcol="${s.id}" aria-label="${S.fcol?.[s.id]?'Show':'Hide'} subtasks of ${esc(s.name)}"><span class="sicon" style="background:${esc(s.color)}"></span><h3>${esc(s.name)}</h3></button>${(()=>{const on=r&&r.sid===s.id&&!r.iid&&r.phase!=='break'&&!r.paused;/* the time and ▶ are one button: tapping either starts or stops; tapping the name folds */return `<button class="splay ${on?'on':''}" data-go="${s.id}|" aria-label="${on?'Stop':'Start'} ${esc(s.name)}"><span class="st" data-st="${s.id}">${stTxt(s.id)}</span><span class="pi">${on?'<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 7v10l8-5z" fill="currentColor"/></svg>'}</span></button>`})()}<button class="tg ${S.fcol?.[s.id]?'shut':''}" data-fcol="${s.id}" aria-label="${S.fcol?.[s.id]?'Show subtasks':'Hide subtasks'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><button class="more" data-smore="${s.id}" aria-label="Subject options">${IC.more}</button></div>
  ${S.fcol?.[s.id]?(items.some(i=>r&&r.iid===i.id)?`<p class="sub" style="padding:0 0 8px 22px;margin:0">Running: ${esc(items.find(i=>r&&r.iid===i.id).title)}</p>`:''):`<ul class="items">${items.map(i=>focusItemLi(s,i,r)).join('')}</ul>
  <div class="additem"><input placeholder="+ New subtask" data-add="${s.id}" aria-label="New subtask for ${esc(s.name)}" autocomplete="off"><div class="qchips" data-qc="${s.id}"></div></div>`}</div>`});
  /* on a computer: two columns that stack on their own, so there are no empty gaps and a card only moves its own column */
  /* "+ New subject" under the list, like "+ Add task" in To-do; on a computer it sits in the column the new subject will land in */
  const addB=`<button class="snew" data-snew>${typeof PLUS_C==='string'?PLUS_C:'+'}<span>New subject</span></button>`;
  let html=cards.length?cards.join('')+addB:'';
  if(isDesk()&&cards.length>1){const cols=[{html:''},{html:''}];
    cards.forEach((h,i)=>cols[i%2].html+=h);cols[cards.length%2].html+=addB;/* fixed: left, right, left, right… so opening one only pushes down its own column */
    html=`<div class="scols">${cols.map(c=>`<div class="scol">${c.html}</div>`).join('')}</div>`}
  $('#subjList').innerHTML=html||'<div class="empty">Add a subject, like Skripsi or Magang.</div>';
  renderLog();
  $('#fNow').dataset.k='';renderMusic();tickFocus()}
/* fold or open a subject: the card grows or shrinks smoothly, the cards under it follow, the other column stays still */
function foldSubj(id){S.fcol=S.fcol||{};const q=()=>document.querySelector(`#subjList .subj[data-sid="${id}"]`);const old=q();
  const h0=old?old.offsetHeight:0,rot0=old?getComputedStyle(old.querySelector('[data-fcol] svg')).transform:'none',opening=!!S.fcol[id];
  S.fcol[id]=!S.fcol[id];save();renderFocus();const el=q();if(!el||!old||reduceMotion())return;
  const h1=el.offsetHeight,svg=el.querySelector('[data-fcol] svg'),E='cubic-bezier(.22,1,.36,1)',D=opening?340:280;
  el.style.overflow='hidden';el.animate([{height:h0+'px'},{height:h1+'px'}],{duration:D,easing:E}).finished.then(()=>{el.style.overflow=''}).catch(()=>{});
  if(svg)svg.animate([{transform:rot0},{transform:getComputedStyle(svg).transform}],{duration:D,easing:E});
  if(opening)[...el.children].slice(1).forEach(c=>c.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:D,easing:E}))}
/* focus log: any day, with arrows, swipe, and a history list */
let LD='';const logDay=()=>LD||today();
const logRows=day=>S.logs.filter(l=>l.day===day).sort((a,b)=>b.start-a.start);
function renderLog(){const t=today();if(LD===t)LD='';const day=logDay(),logs=logRows(day),tot=logs.reduce((a,l)=>a+l.end-l.start,0);
  $('#logTitle').textContent=day===t?"Today's log":dLabel(day);
  $('#logPrev').innerHTML=IC.chevL;$('#logNext').innerHTML=IC.chevR;$('#logNext').disabled=day>=t;
  $('#logList').innerHTML=logs.map(l=>`<li><span class="h">${hhmm(l.start)}–${hhmm(l.end)}</span><span class="lt"><span class="cdot" style="background:${esc(l.color)}"></span>${esc(l.subj)}${l.title&&l.title!==l.subj?' · '+esc(l.title):''}</span><span class="d">${short(l.end-l.start)}</span></li>`).join('')||`<li class="lempty">${day===t?'No sessions yet today. Tap a subject to start.':'No focus sessions this day.'}</li>`;
  $('#logSum').textContent=logs.length?`${logs.length} · ${short(tot)}`:'';
  /* folded by default; the title and the day's total still show */
  const shut=!S.ui.logOpen,tg=$('#logTg');tg.classList.toggle('shut',shut);tg.setAttribute('aria-expanded',!shut);tg.setAttribute('aria-label',shut?'Show log':'Hide log');
  $('#logList').hidden=shut;['logPrev','logNext','logHist'].forEach(id=>$('#'+id).hidden=shut)}
$('#logTg').onclick=()=>toggleBlock(()=>[$('#logList')],!!S.ui.logOpen,()=>{S.ui.logOpen=!S.ui.logOpen;save();renderLog()});
const logGo=n=>{const d=addDays(logDay(),n);if(d>today())return;LD=d;renderLog()};
$('#logPrev').onclick=()=>logGo(-1);$('#logNext').onclick=()=>logGo(1);
{const SWIPE_MIN=60,SWIPE_RATIO=1.6;let x0=null,y0=0;const L=$('#logList');
  L.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null;y0=e.touches[0]?.clientY||0},{passive:true});
  L.addEventListener('touchend',e=>{if(x0===null)return;const c=e.changedTouches[0],dx=c.clientX-x0,dy=c.clientY-y0;x0=null;if(Math.abs(dx)>SWIPE_MIN&&Math.abs(dx)>Math.abs(dy)*SWIPE_RATIO)logGo(dx<0?1:-1)},{passive:true})}
function logHistory(){const by=new Map();S.logs.forEach(l=>{const x=by.get(l.day)||{n:0,ms:0};x.n++;x.ms+=l.end-l.start;by.set(l.day,x)});const days=[...by.keys()].sort().reverse();
  openSheet(`<h3>Focus history</h3><p class="sub shint">Logs are kept for 3 months. Tap a day to see its sessions.</p>${days.length?`<ul class="log hist">${days.map(d=>`<li><button class="hrow" data-hday="${d}"><span class="h">${esc(dLabel(d))}</span><span class="sub">${by.get(d).n} session${by.get(d).n>1?'s':''}</span><span class="d">${short(by.get(d).ms)}</span></button></li>`).join('')}</ul>`:'<p class="note">No focus sessions yet.</p>'}<div class="act"><span class="grow"></span><button class="yb" id="lhOk">Done</button></div>`);
  sheet.querySelectorAll('[data-hday]').forEach(b=>b.onclick=()=>{LD=b.dataset.hday;closeSheet();renderLog();$('#logTitle').scrollIntoView({block:'center',behavior:'smooth'})});$('#lhOk').onclick=closeSheet}
$('#logHist').onclick=logHistory;
function tickFocus(){const r=F().run,tot=hms(dayTotal(today())),showT=F().show==='timer',pomo=F().mode==='pomo';
  const big=showT?(r?sessClock(r):pomo?clock(pomoMs()):'00:00'):tot;
  $('#fTotal').textContent=big;
  /* the mode is already shown by the switch below, so the label only says the day's total (and Break during a break) */
  $('#fLbl').innerHTML=showT?`${r?.phase==='break'?'Break<span class="lsep" aria-hidden="true">·</span>':''}Today <b class="ltot">${tot}</b>`:'Total focus today';
  $('#fShow').textContent=showT?'Show total':pomo?'Show pomodoro':'Show stopwatch';
  document.querySelectorAll('[data-st]').forEach(e=>e.textContent=stTxt(e.dataset.st));
  const live=document.querySelector('[data-live]');if(live&&r){const[,it]=findItem(r.sid,r.iid);live.textContent=mss((it?.spent||0)+runEl())}
  let now='',bar=null,tv='';
  if(r){const[s,it]=findItem(r.sid,r.iid);const nm=esc(it?.title||'');const lab=it?`${esc(s?.name)} · ${nm}`:esc(s?.name);
    if(r.paused){const left=sessClock(r)+(pomo&&r.phase!=='break'?' left':'');tv='· paused '+clock(Date.now()-r.pausedAt);now=`<span class="dot paused"></span><span class="what">${lab}${showT?'':' · '+left}</span><span class="t">${tv}</span>`;bar=['Paused · '+(it?.title||s?.name||'Focus'),sessClock(r)+(pomo&&r.phase!=='break'?' left':'')]}
    else if(r.phase==='break'){tv=clock(brkMs()-(Date.now()-r.phaseAt));now=`<span class="dot"></span><span class="what">Break</span><span class="t">${tv}</span>`;bar=['Break',tv]}
    else if(r.phase==='focus'){tv=clock(pomoMs()-(Date.now()-r.phaseAt))+' left';now=`<span class="dot"></span><span class="what">${lab}</span><span class="t">${tv}</span>`;bar=[it?.title||s?.name||'Focus',tv]}
    else{tv=clock(sessEl(r));now=`<span class="dot"></span><span class="what">${lab}</span><span class="t">${tv}</span>`;bar=[it?.title||s?.name||'Focus',tv]}}
  const fn=$('#fNow'),k=r?`${r.sid}|${r.iid}|${r.phase}|${!!r.paused}`:'none';
  if(showT&&now&&!r?.paused)now=now.replace(/<span class="t">.*?<\/span>/,'');
  $('#fStop').classList.toggle('show',!!r);const pb=$('#fPause');pb.classList.toggle('show',!!r&&r.phase!=='break');pb.innerHTML=r?.paused?IC.resume:IC.pause;pb.setAttribute('aria-label',r?.paused?'Resume':'Pause');pb.title=r?.paused?'Resume':'Pause';$('#fStop').innerHTML=IC.stop;pb.setAttribute('aria-pressed',!!r?.paused);
  const rp=$('#rbPause');rp.innerHTML=r?.paused?IC.resume:IC.pause;rp.setAttribute('aria-label',r?.paused?'Resume':'Pause');rp.hidden=!r||r.phase==='break';$('#runbar').classList.toggle('paused',!!r?.paused);$('#fhero').classList.toggle('paused',!!r?.paused);const kk=k+(showT?'T':'');if(fn.dataset.k!==kk){fn.innerHTML=now;fn.dataset.k=kk}else{const tt=fn.querySelector('.t');if(tt)tt.textContent=tv}
  $('#runbar').classList.toggle('show',!!r&&S.tab!=='focus');if(document.body.classList.contains('rb')!==(!!r&&S.tab!=='focus')){document.body.classList.toggle('rb',!!r&&S.tab!=='focus');stickyTops()}if(bar){$('#rbTitle').textContent=bar[0];$('#rbTime').textContent=bar[1]}}
$('#rbStop').onclick=()=>stopFocus();$('#rbPause').onclick=togglePause;$('#fPause').onclick=togglePause;$('#fShow').onclick=()=>{F().show=F().show==='timer'?'total':'timer';save();tickFocus()};$('#fStop').onclick=()=>stopFocus();
document.querySelector('.modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;if(b.dataset.mode==='pomo'&&F().mode==='pomo')return pomoSheet();if(F().run)stopFocus(true);F().mode=b.dataset.mode;save();render()};
const pomoLabel=()=>{const c=pomoCfg();return `Pomodoro ${c.focus}/${c.brk}`};
function paintPomoBtn(){const on=F().mode==='pomo';document.querySelectorAll('.modes [data-mode=pomo],.fm-modes [data-fmm=pomo]').forEach(b=>{b.innerHTML=esc(pomoLabel())+(on?`<svg class="ico pen" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>`:'');b.setAttribute('aria-label',on?pomoLabel()+', tap to change the lengths':pomoLabel())})}
/* your own focus and break lengths */
function pomoSheet(){const c=pomoCfg();const st=(id,lab,v,[lo,hi])=>`<div class="pst"><span>${lab}</span><div class="stp"><button class="ib" data-d="-1" data-for="${id}" aria-label="Less">−</button><label><input id="${id}" type="number" inputmode="numeric" min="${lo}" max="${hi}" value="${v}" aria-label="${lab} in minutes"><small>min</small></label><button class="ib" data-d="1" data-for="${id}" aria-label="More">+</button></div></div>`;
  openSheet(`<h3>Pomodoro lengths</h3><p class="sub" style="margin:0 0 10px">Focus, then a break, and again.</p>
    <div class="tog" id="pPre">${POMO_PRESETS.map(([f,b])=>`<button data-f="${f}" data-b="${b}" class="${f===c.focus&&b===c.brk?'on':''}">${f}/${b}</button>`).join('')}</div>
    ${st('pFoc','Focus',c.focus,POMO_LIMITS.focus)}${st('pBrk','Break',c.brk,POMO_LIMITS.brk)}
    ${F().run?'<p class="note">The new lengths apply to the timer that is running too.</p>':''}
    <div class="act"><button class="lk" id="pReset">Back to 25/5</button><span class="grow"></span><button class="ghost" id="pNo">Cancel</button><button class="yb" id="pOk">Save</button></div>`);
  const clamp=(id,v)=>{const[lo,hi]=POMO_LIMITS[id==='pFoc'?'focus':'brk'];return Math.max(lo,Math.min(hi,Math.round(+v||lo)))};
  const mark=()=>{const f=+$('#pFoc').value,b=+$('#pBrk').value;sheet.querySelectorAll('#pPre button').forEach(x=>x.classList.toggle('on',+x.dataset.f===f&&+x.dataset.b===b))};
  sheet.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{const i=$('#'+x.dataset.for);i.value=clamp(i.id,+i.value+(+x.dataset.d)*(i.id==='pFoc'?5:1));mark()});
  ['pFoc','pBrk'].forEach(id=>{$('#'+id).oninput=mark;$('#'+id).onchange=e=>{e.target.value=clamp(id,e.target.value);mark()}});
  $('#pPre').onclick=e=>{const x=e.target.closest('[data-f]');if(!x)return;$('#pFoc').value=x.dataset.f;$('#pBrk').value=x.dataset.b;mark()};
  $('#pReset').onclick=()=>{$('#pFoc').value=POMO_DEFAULT.focus;$('#pBrk').value=POMO_DEFAULT.brk;mark()};
  $('#pNo').onclick=closeSheet;
  $('#pOk').onclick=()=>{S.pomo={focus:clamp('pFoc',$('#pFoc').value),brk:clamp('pBrk',$('#pBrk').value)};save();closeSheet();render();if(typeof fmPaint==='function'&&fmOpen())fmPaint()}}
$('#subjList').addEventListener('click',e=>{if(e.target.closest('[data-snew]')){subjMenu(null);return}const fc=e.target.closest('[data-fcol]');if(fc){foldSubj(fc.dataset.fcol);return}const g=e.target.closest('[data-go]'),im=e.target.closest('[data-imore]'),sm=e.target.closest('[data-smore]');
  if(g){const[s,i]=g.dataset.go.split('|');startItem(s,i)}
  const dn=e.target.closest('[data-idone]');if(dn){const[sid,iid]=dn.dataset.idone.split('|');toggleDoneItem(sid,iid)}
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
dragSort($('#subjList'),{rowSel:'.items li',findList:(y,row,x)=>{const ss=[...document.querySelectorAll('#subjList .subj')].filter(s=>s.querySelector('ul.items'));if(!ss.length)return null;return nearestEl(ss,x,y).querySelector('ul.items')},
  onDrop:()=>{const all={};S.subjects.forEach(s=>s.items.forEach(i=>all[i.id]=i));const r=F().run;
    document.querySelectorAll('#subjList .subj').forEach(el=>{const s=S.subjects.find(x=>x.id===el.dataset.sid);const ul=el.querySelector('ul.items');if(!s||!ul)return;const ids=[...ul.querySelectorAll('li')].map(li=>li.dataset.id);
      const keep=s.items.filter(i=>!ids.includes(i.id)&&(i.hidden||!document.querySelector(`#subjList li[data-id="${i.id}"]`)));s.items=[...ids.map(id=>all[id]).filter(Boolean),...keep];if(r&&ids.includes(r.iid))r.sid=s.id});
    save();renderFocus()}});
dragSort($('#subjList'),{rowSel:'.subj',skip:'.items li,.additem',findList:()=>$('#subjList'),onDrop:()=>{const cols=[...document.querySelectorAll('#subjList .scol')].map(c=>[...c.querySelectorAll(':scope>.subj')]);/* read the columns row by row, left to right */const ids=(cols.length?Array.from({length:Math.max(0,...cols.map(c=>c.length))},(_,i)=>cols.map(c=>c[i])).flat().filter(Boolean):[...document.querySelectorAll('#subjList .subj')]).map(e=>e.dataset.sid);S.subjects.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));save();renderFocus()}});
function itemMenu(sid,iid){const[s,it]=findItem(sid,iid);if(!it)return;
  const t0=today(),EST=[[0,'None'],[15,'15m'],[25,'25m'],[30,'30m'],[45,'45m'],[60,'1h'],[90,'1.5h'],[120,'2h']];let est=it.est||0,due=it.due||'';
  openSheet(`<h3>${esc(it.title)}</h3><p class="sub shint">Total ${short(it.spent||0)} in ${esc(s.name)}</p>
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
    const was=it.state==='prog'?'todo':it.state;if(st!==was){const r=F().run;if(r&&r.iid===iid)stopFocus(true);it.state=st==='todo'&&it.spent?'prog':st;it.doneDay=st==='done'?today():'';it.hidden=false;if(st==='done')chime(990);if(st==='done'||was==='done')logActivity('task',st==='done'?1:-1)}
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
/* the first one is the default: a calm dusk, quieter than a bright blue */
const FBG=[['Dusk','#2c3250','#86749f'],['Sunset','#ff7a59','#ffb347'],['Berry','#c2255c','#7048e8'],['Forest','#1b5e3a','#3fae6a'],['Night','#141a33','#3b4a8a'],['Peach','#f783ac','#ffc078'],['Teal','#0b7285','#38d9a9'],['Graphite','#212529','#495057'],['Cream','#f7efe0','#ead9bb'],['Ivory','#fffdf6','#efe8d6'],['Sage','#2f4a43','#86a594'],['Lagoon','#1f3b57','#4f8a9a'],['Ocean','#2456c9','#5b8ff5']];
const WALLS=[['rain-window','Rain window'],['forest-light','Forest light'],['night-sky','Night sky'],['aurora','Aurora'],['calm-lake','Calm lake'],['starry-peaks','Starry peaks'],['alpine-lake','Alpine lake'],['fuji-sunrise','Fuji sunrise'],['evening-town','Evening town'],['deep-fluid','Deep fluid'],['cobalt-waves','Cobalt waves'],['misty-forest','Misty forest']];
/* light backgrounds get dark text: pick whichever ink has more contrast (WCAG luminance; the two meet near 0.22) */
const LIGHT_BG_LUM=.22;
const isLightBg=(a,b)=>(lum(a)+lum(b))/2>LIGHT_BG_LUM;
/* two separate backgrounds with the same choices: the Focus timer (S.fbg) and the routine player (S.pbg) */
const BG_T={fbg:{el:()=>$('#fhero'),title:'Timer background',empty:{type:'preset',i:0}},pbg:{el:()=>$('#player'),title:'Routine background',empty:null}};
let BGK='fbg';/* which one the sheet and the photo tools are editing */
const BG_DIM=new Map();/* photo sizes, by image */
function applyFbg(){paintFbg($('#fhero'),'fbg');if(typeof fmOpen==='function'&&fmOpen())fmBgSync();paintPbg()}
/* the routine player: plain (as before) until you pick a background for it */
function paintPbg(){const el=$('#player');if(!el)return;const on=!!S.pbg;el.classList.toggle('hasbg',on);if(!on){el.classList.remove('lightbg');el.style.backgroundImage='';el.style.backgroundSize='';el.style.backgroundPosition='';return}paintFbg(el,'pbg')}
/* paints the chosen background on one element (the Focus card, or focus mode's full screen) */
function paintFbg(el,key='fbg'){const f=S[key]||{type:'preset',i:0};if(!el)return;const shade=key==='pbg'?1.35:1;/* the player has more text, so photos get a bit darker */
  if(f.type==='photo'&&f.img){el.classList.remove('lightbg');const d=(f.dim??30)/100,z=(f.zoom??100)/100;
    el.style.backgroundImage=`linear-gradient(rgba(0,0,0,${Math.min(.9,d*.8*shade).toFixed(3)}),rgba(0,0,0,${Math.min(.95,d*1.2*shade).toFixed(3)})),url("${f.img}")`;
    el.style.backgroundPosition=`center, ${f.px??50}% ${f.py??50}%`;
    const size=()=>{const w=el.offsetWidth,h=el.offsetHeight,dm=BG_DIM.get(f.img);if(!w||!dm){el.style.backgroundSize='cover';return}const k=Math.max(w/dm.w,h/dm.h)*z;el.style.backgroundSize=`cover, ${Math.round(dm.w*k)}px ${Math.round(dm.h*k)}px`};
    if(!BG_DIM.has(f.img)){const im=new Image();im.onload=()=>{BG_DIM.set(f.img,{w:im.naturalWidth,h:im.naturalHeight});size()};im.onerror=()=>{el.style.backgroundImage='';el.style.backgroundSize='';el.style.backgroundPosition=''};im.src=f.img}size();return}
  if(f.type==='wall'){const w=WALLS.find(x=>x[0]===f.id)||WALLS[0];el.classList.remove('lightbg');el.style.backgroundPosition='center';el.style.backgroundSize='cover';el.style.backgroundImage=`linear-gradient(rgba(0,0,0,${(.28*shade).toFixed(2)}),rgba(0,0,0,${(.38*shade).toFixed(2)})),url("wallpapers/${w[0]}.jpg")`;return}
  el.style.backgroundPosition='';el.style.backgroundSize='';
  {const c=f.type==='custom'?[f.c1,f.c2]:(FBG[f.i||0]||FBG[0]).slice(1);el.classList.toggle('lightbg',isLightBg(c[0],c[1]));el.style.backgroundImage=`linear-gradient(${f.type==='custom'?(f.a??160):160}deg,${c[0]},${c[1]})`}}
function heroDrag(on){const el=BG_T[BGK].el();el.classList.toggle('bgedit',on);if(!on||el.dataset.dragOk)return;el.dataset.dragOk=1;
  const pts=new Map();let start=null;
  const geo=()=>{const f=S[BGK],w=el.offsetWidth,h=el.offsetHeight,dm=BG_DIM.get(f.img);if(!dm)return{ex:0,ey:0};const k=Math.max(w/dm.w,h/dm.h)*((f.zoom??100)/100);return{ex:dm.w*k-w,ey:dm.h*k-h}};
  el.addEventListener('pointerdown',e=>{if(!el.classList.contains('bgedit'))return;e.preventDefault();el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const f=S[BGK];
    const p=[...pts.values()];start={px:f.px??50,py:f.py??50,zoom:f.zoom??100,x:p[0].x,y:p[0].y,dist:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0}});
  el.addEventListener('pointermove',e=>{if(!el.classList.contains('bgedit')||!pts.has(e.pointerId)||!start)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const f=S[BGK],p=[...pts.values()];
    if(p.length>1&&start.dist){f.zoom=Math.round(Math.min(250,Math.max(100,start.zoom*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/start.dist)))}
    else{const g=geo(),z=+(S.ui?.size||0.9);const dx=(p[0].x-start.x)/z,dy=(p[0].y-start.y)/z;if(g.ex>0)f.px=Math.round(Math.min(100,Math.max(0,start.px-dx/g.ex*100)));if(g.ey>0)f.py=Math.round(Math.min(100,Math.max(0,start.py-dy/g.ey*100)))}
    applyFbg();[['bgPy','py'],['bgPx','px'],['bgZ','zoom']].forEach(([id,k])=>{const r=document.getElementById(id);if(r)r.value=f[k]??(k==='zoom'?100:50)})});
  const up=e=>{pts.delete(e.pointerId);if(!pts.size){start=null;save()}else{const f=S[BGK],p=[...pts.values()];start={px:f.px??50,py:f.py??50,zoom:f.zoom??100,x:p[0].x,y:p[0].y,dist:0}}};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{if(!el.classList.contains('bgedit'))return;e.preventDefault();const f=S[BGK];f.zoom=Math.min(250,Math.max(100,(f.zoom??100)-Math.sign(e.deltaY)*8));applyFbg();const r=document.getElementById('bgZ');if(r)r.value=f.zoom;clearTimeout(el._wt);el._wt=setTimeout(save,400)},{passive:false})}
function bgAdjust(){const f=S[BGK];if(!f||f.type!=='photo')return;scrim2.classList.add('clear');heroDrag(true);
  SH2.open(`<h3 style="margin-bottom:2px">Adjust photo</h3><p class="sub" style="margin:0 0 8px">Drag the photo to move it, pinch to zoom.</p><div class="bgadj"><label>Darkness<input type="range" id="bgDim" min="0" max="85" value="${f.dim??30}"></label><label>Up / down<input type="range" id="bgPy" min="0" max="100" value="${f.py??50}"></label><label>Left / right<input type="range" id="bgPx" min="0" max="100" value="${f.px??50}"></label><label>Zoom<input type="range" id="bgZ" min="100" max="250" value="${f.zoom??100}"></label></div><div class="act" style="margin-top:8px"><button class="ghost" id="bgReset">Reset</button><span class="grow"></span><button class="yb" id="bgAdjOk">Done</button></div>`);
  const ids=[['bgDim','dim',30],['bgPy','py',50],['bgPx','px',50],['bgZ','zoom',100]];
  ids.forEach(([id,k])=>{const r=$('#'+id);r.oninput=()=>{S[BGK][k]=+r.value;applyFbg()};r.onchange=()=>save()});
  $('#bgReset').onclick=()=>{ids.forEach(([id,k,v])=>{S[BGK][k]=v;$('#'+id).value=v});save();applyFbg()};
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
/* choosing only previews; Save keeps it, Cancel (or closing) goes back to what it was */
let bgOrig=null;
function bgSheet(keep,key){if(key)BGK=key;const T=BG_T[BGK];if(!S[BGK]&&T.empty)S[BGK]={...T.empty};const f=S[BGK]||{type:'none'};if(!keep)bgOrig=JSON.stringify(S[BGK]??null);const cu={c1:f.c1||'#7048e8',c2:f.c2||'#f06595',a:f.a??160};
  openSheet(`<h3>${T.title}</h3>
  <div class="k2" style="margin-top:0">Gradients</div><div class="bgp" id="bgPre">${BGK==='pbg'?`<button data-i="none" class="${f.type==='none'?'on':''} lt plain">Plain</button>`:''}${FBG.map(([n,a,b],i)=>`<button data-i="${i}" class="${f.type==='preset'&&(f.i||0)===i?'on':''} ${isLightBg(a,b)?'lt':''}" style="background-image:linear-gradient(160deg,${a},${b})">${n}</button>`).join('')}</div>
  <div class="k2">Wallpapers</div><div class="bgp" id="bgWal">${WALLS.map(([id,n])=>`<button data-w="${id}" class="${f.type==='wall'&&f.id===id?'on':''}" style="background-image:linear-gradient(rgba(0,0,0,.15),rgba(0,0,0,.35)),url('wallpapers/${id}.jpg')">${n}</button>`).join('')}</div>
  <div class="k2">Your own gradient</div><div class="cg2"><input type="color" id="bgC1" value="${cu.c1}" aria-label="First colour"><input type="color" id="bgC2" value="${cu.c2}" aria-label="Second colour"><input type="range" id="bgA" min="0" max="360" value="${cu.a}" aria-label="Angle"><button class="ghost" id="bgUse">Use</button></div>
  <div class="k2">Photo</div><div class="act" style="margin-top:0"><label class="ghost" style="cursor:pointer">Upload photo<input type="file" id="bgFile" accept="image/*" hidden></label>${f.type==='photo'?'<button class="ghost" id="bgAdj">Adjust photo</button><button class="ghost danger" id="bgRm">Remove</button>':''}</div><p class="sub danger" id="bgErr"></p>

  <div class="act"><span class="grow"></span><button class="ghost" id="bgNo">Cancel</button><button class="yb" id="bgOk">Save</button></div>`);
  const prev=()=>{const el=T.el();if(BGK==='pbg')el.classList.add('hasbg');el.style.backgroundPosition='';el.style.backgroundSize='';el.style.backgroundImage=`linear-gradient(${$('#bgA').value}deg,${$('#bgC1').value},${$('#bgC2').value})`;el.classList.toggle('lightbg',isLightBg($('#bgC1').value,$('#bgC2').value))};
  ['bgC1','bgC2','bgA'].forEach(id=>$('#'+id).oninput=prev);
  $('#bgUse').onclick=()=>{S[BGK]={type:'custom',c1:$('#bgC1').value,c2:$('#bgC2').value,a:+$('#bgA').value};applyFbg();sheet.querySelectorAll('#bgPre button,#bgWal button').forEach(b=>b.classList.remove('on'))};
  $('#bgPre').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;S[BGK]=b.dataset.i==='none'?null:{type:'preset',i:+b.dataset.i};applyFbg();sheet.querySelectorAll('#bgPre button,#bgWal button').forEach(x=>x.classList.toggle('on',x===b))};
  $('#bgWal').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;S[BGK]={type:'wall',id:b.dataset.w};applyFbg();sheet.querySelectorAll('#bgPre button,#bgWal button').forEach(x=>x.classList.toggle('on',x===b))};
  $('#bgFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;$('#bgErr').textContent='Loading photo…';
    const data=await photoToJpeg(file);
    if(!data){$('#bgErr').textContent='Could not read that photo. Try another one, or a screenshot of it.';return}
    const old=S[BGK];S[BGK]={type:'photo',img:data,v:Date.now(),dim:30,px:50,py:50,zoom:100};
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(x){S[BGK]=old;$('#bgErr').textContent='That photo is too big to save. Try a smaller one.';return}
    applyFbg();bgSheet(true)};
  const adj=$('#bgAdj');if(adj)adj.onclick=()=>{bgOrig=null;save();closeSheet();setTimeout(bgAdjust,220)};
  const rm=$('#bgRm');if(rm)rm.onclick=()=>{S[BGK]=T.empty?{...T.empty}:null;applyFbg();bgSheet(true)};
  $('#bgNo').onclick=()=>{bgRevert();closeSheet()};
  $('#bgOk').onclick=()=>{bgOrig=null;save();applyFbg();closeSheet()}}
function bgRevert(){if(bgOrig==null)return;S[BGK]=JSON.parse(bgOrig);bgOrig=null;save();applyFbg()}
$('#fBg').onclick=()=>bgSheet(false,'fbg');$('#fFull').onclick=()=>openFM();

/* switching between phone and computer width redraws the subject columns */
matchMedia('(min-width:1024px)').addEventListener?.('change',()=>{if(S.tab==='focus')renderFocus()});

/* the box in front of a subtask ticks it done (or back); tapping its name starts or stops its timer */
function toggleDoneItem(sid,iid){const[s,it]=findItem(sid,iid);if(!it)return;const done=it.state!=='done',r=F().run;
  if(done&&r&&r.sid===sid&&r.iid===iid)stopFocus(true);
  it.state=done?'done':it.spent?'prog':'';it.doneDay=done?today():'';it.hidden=false;if(done)chime(990);logActivity('task',done?1:-1);save();render();
  if(done)toast(`Done: <b>${esc(it.title)}</b>`,{icon:IC.check,action:'Undo',onAction:()=>toggleDoneItem(sid,iid)})}
