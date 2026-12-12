/* ---------- today ---------- */
const DAYL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const todayRoutineRow=r=>routineCard(r,{plain:tdDay()!==today()});
function todayEventRow(i){const time=i.allDay?'':`${fromMin(i.start)}`;
  return `<button class="trow tev" data-open="${i.k}|${esc(i.id)}" style="--c:${esc(i.color)}"><div class="tb2"><b>${esc(i.title)}</b><small>${i.k==='g'?'Google Calendar':'Event'}${i.allDay?' · all day':` · ${fromMin(i.start)}–${fromMin(Math.min(1439,i.end))}`}</small></div></button>`}
let TD='';/* the day Today shows; '' means the real today */
const tdDay=()=>TD||today();
function todayRow(i){const plain=tdDay()!==today();if(i.k==='act'){const a=S.acts.find(y=>y.id===i.id);return a?actRow(a,{plain}):''}if(i.k==='task'){const x=S.todos.find(y=>y.id===i.id);return x?taskRow(x,true,false,{inToday:true,noTime:i._g}):''}if(i.k==='rt'){const r=S.routines.find(y=>y.id===i.id);return r&&!r.archived?routineCard(r,{noTime:i._g,plain}):''}return todayEventRow(i)}
const IC_GO='<svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M9 6l6 6-6 6"/></svg>';
function todayFocusCards(list){const r=F().run,by=new Map();list.forEach(f=>{if(!by.has(f.s.id))by.set(f.s.id,{s:f.s,items:[]});by.get(f.s.id).items.push(f.i)});
  return [...by.values()].map(({s,items})=>{const shut=!!S.tdfcol?.[s.id];return `<div class="subj ${r&&r.sid===s.id&&!r.iid&&r.phase!=='break'?'srun':''}" data-sid="${s.id}"><div class="shead"><button class="tg ${shut?'shut':''}" data-fcol="${s.id}" aria-label="${shut?'Show subtasks':'Hide subtasks'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><button class="sbtn" data-fcol="${s.id}" aria-label="${shut?'Show':'Hide'} subtasks of ${esc(s.name)}"><span class="sicon" style="background:${esc(s.color)}"></span><h3>${esc(s.name)}</h3></button>${(()=>{const on=r&&r.sid===s.id&&!r.iid&&r.phase!=='break'&&!r.paused;/* the time and ▶ are one button: tapping either starts or stops; tapping the name folds */return `<button class="splay ${on?'on':''}" data-go="${s.id}|" aria-label="${on?'Stop':'Start'} ${esc(s.name)}"><span class="st" data-st="${s.id}">${hms(subjTotal(s.id))}</span><span class="pi">${on?'<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 7v10l8-5z" fill="currentColor"/></svg>'}</span></button>`})()}<button class="edb gof" data-gofocus aria-label="Open in Focus">Open<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><path d="M7 17L17 7M9 7h8v8"/></svg></button></div>${shut?'':`<ul class="items">${items.map(i=>focusItemLi(s,i,r,true)).join('')}</ul>`}</div>`}).join('')}
function renderToday(){const real=today();if(TD===real)TD='';const t=tdDay(),isToday=t===real,L=$('#todayList');if(!L)return;const d=pd(t),V=S.todayView||'time';
  $('#tdTitle').textContent=isToday?'Today':dLabel(t);$('#tdDate').textContent=isToday?'Today':'Back to today';$('#tdDate').classList.toggle('on',!isToday);
  $('#tdPrev').innerHTML=IC.chevL;$('#tdNext').innerHTML=IC.chevR;$('#tdPrev').setAttribute('aria-label','Show '+dLabel(addDays(t,-1)));$('#tdNext').setAttribute('aria-label','Show '+dLabel(addDays(t,1)));
  document.querySelectorAll('#tdView button').forEach(b=>b.classList.toggle('on',b.dataset.v===V));
  const items=itemsOn(t).filter(i=>i.k!=='fx');
  const overdue=!isToday?[]:S.todos.filter(x=>liveT(x)&&!x.done&&x.date&&x.date<t).sort((a,b)=>a.date.localeCompare(b.date));
  const flex=S.routines.filter(r=>!r.time&&routineOn(r,t)),flexA=S.acts.filter(a=>!a.time&&routineOn(a,t));
  const focus=[];S.subjects.forEach(s=>s.items.forEach(i=>{if(!i.hidden&&i.state!=='done'&&i.due&&(isToday?i.due<=t:i.due===t))focus.push({s,i})}));
  const openToday=items.filter(i=>i.k==='task'&&!i.done).length;
  $('#tdSub').textContent=`${DAYL[d.getDay()]}, ${d.getDate()} ${MONL[d.getMonth()]}${d.getFullYear()===new Date().getFullYear()?'':' '+d.getFullYear()}${openToday?` · ${openToday} to do`:''}${typeof onBreak==='function'?(onBreak(t)?' · On a break':isRest(t)?' · Rest day':''):''}`;
  const grp=(n,c,body,over)=>c?`<div class="grp ${over?'over':''}"><h2>${n}</h2><span class="c">${c}</span>${over?'<button class="lk mvtoday" data-mvtoday>Move to today</button>':''}</div>${body}`:'';
  const desk=isDesk();
  /* on a break, Today stays calm: no "Needs attention", just a short note (the tasks are still there afterwards) */
  const brk=isToday&&typeof onBreak==='function'&&onBreak(t)?breakNow():null;
  const overH=brk?`<div class="brknote"><b>You're on a break</b><span>See you ${esc(dLabel(addDays(brk.b,1)).replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun),/,'on $1,'))}.</span></div>`:grp('Needs attention',overdue.length,overdue.map(x=>taskRow(x,true)).join(''),1);
  let h='';
  if(V==='time'){const timed=items.filter(i=>!i.allDay).sort((a,b)=>a.start-b.start),any=items.filter(i=>i.allDay);
    const gut=i=>{i._g=true;const c=todayRow(i);return c?`<div class="tline"><span class="tgut">${fromMin(i.start)}</span><div class="tcard">${c}</div></div>`:''};
    const timedH=[['Morning',timed.filter(i=>i.start<720)],['Afternoon',timed.filter(i=>i.start>=720&&i.start<1080)],['Evening',timed.filter(i=>i.start>=1080)]].map(([n,arr])=>grp(n,arr.length,arr.map(gut).join(''))).join('');
    const anyH=grp('Anytime',any.length+flex.length+flexA.length+focus.length,any.map(todayRow).join('')+flex.map(todayRoutineRow).join('')+flexA.map(a=>actRow(a,{plain:!isToday})).join('')+todayFocusCards(focus));
    if(desk&&timedH&&(overH||anyH))h=`<div class="tdcols"><div class="tdcol">${timedH}</div><div class="tdcol">${overH}${anyH}</div></div>`;
    else if(desk&&overH&&anyH)h=`<div class="tdcols"><div class="tdcol">${overH}</div><div class="tdcol">${anyH}</div></div>`;
    else h=overH+timedH+anyH}
  else{const byT=(a,b)=>(a.allDay?-1:a.start)-(b.allDay?-1:b.start);
    const rts=[...items.filter(i=>i.k==='rt').sort(byT).map(i=>S.routines.find(r=>r.id===i.id)).filter(Boolean),...flex];
    const tasks=items.filter(i=>i.k==='task').sort(byT),evs=items.filter(i=>i.k==='ev'||i.k==='g').sort(byT);
    const acts=[...items.filter(i=>i.k==='act').sort(byT).map(i=>S.acts.find(a=>a.id===i.id)).filter(Boolean),...flexA];
    const blocks=[
      [overH,overdue.length+1],
      [grp('Routines',rts.length,rts.map(todayRoutineRow).join('')),rts.reduce((w,r)=>w+2+(S.rcol?.[r.id]?0:r.steps.length),0)],
      [grp('Activities',acts.length,acts.map(a=>actRow(a,{plain:!isToday})).join('')),acts.length*2],
      [grp('To-do',tasks.length,tasks.map(todayRow).join('')),tasks.length*2],
      [grp('Focus',focus.length,todayFocusCards(focus)),focus.length*2],
      [grp('Events',evs.length,evs.map(todayRow).join('')),evs.length*2]
    ].filter(([b])=>b);
    if(desk&&blocks.length>=2){const cols=[{w:0,html:''},{w:0,html:''}];
      blocks.forEach(([b,w])=>{const c=cols[1].w<cols[0].w?cols[1]:cols[0];c.w+=w;c.html+=b});
      h=`<div class="tdcols">${cols.map(c=>`<div class="tdcol">${c.html}</div>`).join('')}</div>`}
    else h=blocks.map(([b])=>b).join('')}
  L.innerHTML=h||`<div class="empty">Nothing planned for ${isToday?'today':'this day'}. Tap + to add something.</div>`}
matchMedia('(min-width:1024px)').addEventListener?.('change',()=>{if(S.tab==='today')renderToday()});
/* move between days: arrows, the date pill (back to today), or swipe left and right */
function tdGo(n){TD=n===0?'':addDays(tdDay(),n);const L=$('#todayList');L.classList.remove('slideL','slideR');void L.offsetWidth;if(n)L.classList.add(n>0?'slideL':'slideR');renderToday()}
$('#tdPrev').onclick=()=>tdGo(-1);$('#tdNext').onclick=()=>tdGo(1);$('#tdDate').onclick=()=>{if(TD)tdGo(0)};
{const SWIPE_MIN=60,SWIPE_RATIO=1.6;let x0=null,y0=0;const L=$('#todayList');
  L.addEventListener('touchstart',e=>{if(e.touches.length!==1||document.body.classList.contains('dragging')){x0=null;return}x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  L.addEventListener('touchend',e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>SWIPE_MIN&&Math.abs(dx)>Math.abs(dy)*SWIPE_RATIO)tdGo(dx<0?1:-1)},{passive:true})}
$('#tdView').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;S.todayView=b.dataset.v;save();renderToday()};
$('#todayList').addEventListener('click',e=>{
  const rc=e.target.closest('[data-rcol]');if(rc){S.rcol=S.rcol||{};S.rcol[rc.dataset.rcol]=!S.rcol[rc.dataset.rcol];save();renderToday();return}
  const sc=e.target.closest('[data-sck]');if(sc){toggleStep(sc);return}
  const sh=e.target.closest('[data-short]');if(sh){const r=S.routines.find(x=>x.id===sh.dataset.short);if(r.short?.length)startRoutine(r.id,true);else editShort(r.id);return}
  const ap=e.target.closest('[data-aplay]');if(ap){e.stopPropagation();startRoutine(ap.dataset.aplay);return}
  const ao=e.target.closest('[data-aopen]');if(ao){editActivity(ao.dataset.aopen);return}
  const pl=e.target.closest('[data-play]');if(pl){e.stopPropagation();startRoutine(pl.dataset.play);return}
  const fc=e.target.closest('[data-fcol]');if(fc){S.tdfcol=S.tdfcol||{};S.tdfcol[fc.dataset.fcol]=!S.tdfcol[fc.dataset.fcol];save();renderToday();return}
  const gf=e.target.closest('[data-gofocus]');if(gf){scrollTo(0,0);setTab('focus');save();return}
  const fdn=e.target.closest('[data-idone]');if(fdn){const[sid,iid]=fdn.dataset.idone.split('|');toggleDoneItem(sid,iid);return}
  const fgo=e.target.closest('[data-go]');if(fgo){const[sid,iid]=fgo.dataset.go.split('|');startItem(sid,iid);renderToday();return}
  const im=e.target.closest('[data-imore]');if(im){const[sid,iid]=im.dataset.imore.split('|');itemMenu(sid,iid);return}
  const c=e.target.closest('[data-ck]');if(c){const x=S.todos.find(y=>y.id===c.dataset.ck);if(!x)return;if(x.rep&&x.date&&!x.done){rollTask(x);save();gPushTask(x);render();return}x.done=!x.done;x.doneAt=x.done?today():'';logActivity('task',x.done?1:-1);if(x.done)chime(990);save();gPushTask(x);render();return}
  const ed=e.target.closest('[data-ed]');if(ed){editTodo(ed.dataset.ed);return}
  const o=e.target.closest('[data-open]');if(o){const[k,id]=o.dataset.open.split('|');openItem(k,id);return}
  const ro=e.target.closest('[data-ropen]');if(ro)routineDetail(ro.dataset.ropen)});
$('#addToday').onclick=()=>{const h=new Date().getHours();newItem(tdDay(),fromMin(Math.min(23,h+1)*60))};

/* ---------- account avatar (replaces the settings gear) ---------- */
function renderAvatars(){const u=sbUser,md=u?.user_metadata||{},pic=md.avatar_url||md.picture||'',nm=md.full_name||md.name||u?.email||'';
  const inner=pic?`<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">`:u?`<span class="avi">${esc((nm||'?').trim()[0].toUpperCase())}</span>`:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.8 4.1-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>';
  /* the sidebar item (computer) also shows your name, or Sign in */
  document.querySelectorAll('[data-account]').forEach(b=>{b.innerHTML=b.classList.contains('navacc')?`<span class="dot">${inner}</span><span class="nm">${esc(u?(md.full_name||md.name||u.email||'Account'):'Sign in')}</span>`:inner;b.setAttribute('aria-label',u?'Account':'Sign in')})}

/* tasks left from earlier days move to today in one tap (times stay), with Undo.
   Each task glides from where it was to its new place; the others make room smoothly */
const GLIDE_SEL='.grp,.tline,.task[data-id],.rcard[data-ropen],.subj[data-sid],.brknote';
function glideKey(e){if(e.matches('.grp'))return 'g:'+(e.querySelector('h2')?.textContent||'');if(e.matches('.tline')){const c=e.querySelector('[data-id],[data-ropen],[data-sid]');return 'l:'+(c?glideKey(c):'')}
  return e.dataset.id||e.dataset.ropen||e.dataset.sid||e.className}
/* only the outermost pieces move (a routine inside a time row moves with its row) */
const glideEls=()=>[...document.querySelectorAll('#v-today '+GLIDE_SEL.split(',').join(',#v-today '))].filter(e=>e.offsetParent&&!e.parentElement.closest(GLIDE_SEL));
function glideRender(){const was=new Map(glideEls().map(e=>[glideKey(e),e.getBoundingClientRect()]));render();
  if(reduceMotion())return;const ease='cubic-bezier(.2,.8,.2,1)';
  glideEls().forEach(e=>{const b=was.get(glideKey(e)),a=e.getBoundingClientRect();
    if(!b){e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280,easing:ease});return}
    const dx=b.left-a.left,dy=b.top-a.top;if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
    e.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:420,easing:ease})})}
function moveAllToday(){const t=today();
  const list=S.todos.filter(x=>liveT(x)&&!x.done&&x.date&&x.date<t);if(!list.length)return;const was=list.map(x=>[x,x.date]);
  list.forEach(x=>{x.date=t;x.updated=Date.now()});save();list.forEach(x=>{try{gPushTask(x)}catch(e){}});glideRender();
  toast(`Moved ${list.length} task${list.length>1?'s':''} to today`,{action:'Undo',onAction:()=>{was.forEach(([x,d])=>{x.date=d;x.updated=Date.now()});save();was.forEach(([x])=>{try{gPushTask(x)}catch(e){}});glideRender()}})}
document.addEventListener('click',e=>{if(e.target.closest('[data-mvtoday]')){e.stopPropagation();moveAllToday()}});
