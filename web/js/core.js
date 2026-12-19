const KEY='rutinku-v1';
const MUSIC_VOL_DEFAULT=35;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nid=()=>Math.random().toString(36).slice(2,9);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const fromMin=m=>`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`;
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${pad(m)}:${pad(x)}`};
const hms=ms=>{const s=Math.max(0,Math.floor(ms/1000));return `${Math.floor(s/3600)}:${pad(Math.floor(s%3600/60))}:${pad(s%60)}`};
/* time spent on a subtask: minutes and seconds (hours and minutes past an hour) */
const mss=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}h ${m}m`:m?`${m}m ${x}s`:`${x}s`};
const short=ms=>{const m=Math.round(ms/60000);return m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?' '+m%60+'m':''}`};
const hhmm=t=>{const d=new Date(t);return `${pad(d.getHours())}:${pad(d.getMinutes())}`};
const fm=s=>!s?'–':s<60?`${s}s`:s<3600?`${Math.floor(s/60)}m${s%60?' '+s%60+'s':''}`:hm(Math.round(s/60));
/* minutes as an easy-to-read length: 45m, 1h, 1h 50m */
const hm=m=>m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?' '+m%60+'m':''}`;
const fsec=s=>!s?'No limit':s<60?`${s} sec`:s%60?`${Math.floor(s/60)} min ${s%60} sec`:`${s/60} min`;
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dLabel=s=>{const t=today();if(s===t)return'Today';if(s===addDays(t,1))return'Tomorrow';if(s===addDays(t,-1))return'Yesterday';const d=pd(s);return `${DAYS[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`};
const TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Jakarta'}catch(e){return'Asia/Jakarta'}})();
const PAL=['#3b74f0','#2fa37a','#e0703a','#a26bd9','#d6477a','#1c9fb5','#c9a000','#6b7280'];
const PRIO={asap:{l:'High',c:'#e0493a',r:0},soon:{l:'Medium',c:'#d99500',r:1},chill:{l:'Low',c:'#2fa37a',r:2}};
const prank=p=>PRIO[p]?.r??3;
const IC={auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7l5 5-5 5M13 7l5 5-5 5"/></svg>',play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:3"><path d="M8 5v14M16 5v14"/></svg>',resume:'<svg class="ico" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>',check:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',more:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/></svg>',x:'<svg class="ico" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',flame:'<svg class="ico" viewBox="0 0 24 24"><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.4 3.6-8.3.3 1.7 1.2 3 2.4 3.6C12 7 13.3 4.6 15.6 3c-.3 3 1.3 4.6 2.4 6.4.9 1.4 1.5 2.9 1.5 4.6C19.5 18.2 16.3 21 12 21z"/><path d="M12 21c-1.7 0-2.9-1.2-2.9-2.9 0-1.9 1.6-2.8 2.3-4.4.9 1.2 3.5 2.3 3.5 4.4 0 1.7-1.2 2.9-2.9 2.9z"/></svg>',prev:'<svg class="ico" viewBox="0 0 24 24"><path d="M18 6l-8 6 8 6z"/><path d="M6 5v14"/></svg>',next:'<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l8 6-8 6z"/><path d="M18 5v14"/></svg>',loop:'<svg class="ico" viewBox="0 0 24 24"><path d="M17 3l3 3-3 3"/><path d="M4 12V10a4 4 0 0 1 4-4h12"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v2a4 4 0 0 1-4 4H4"/></svg>',note:'<svg class="ico" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',wave:'<svg class="ico" viewBox="0 0 24 24"><path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',timer:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',info:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/></svg>',stop:'<svg class="ico" viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" stroke="none"/></svg>',gcal:'<svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></svg>',chevL:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M15 6l-6 6 6 6"/></svg>',chevR:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M9 6l6 6-6 6"/></svg>',sort:'<svg class="ico" viewBox="0 0 24 24"><path d="M8 20V4M4.5 7.5 8 4l3.5 3.5M16 4v16M12.5 16.5 16 20l3.5-3.5"/></svg>',repeat:'<svg class="ico" viewBox="0 0 24 24"><path d="M17 2.5l3 3-3 3"/><path d="M4 11.5v-1a5 5 0 0 1 5-5h11"/><path d="M7 21.5l-3-3 3-3"/><path d="M20 12.5v1a5 5 0 0 1-5 5H4"/></svg>',grip:'<svg class="ico" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.2" fill="currentColor"/><circle cx="15" cy="6" r="1.2" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="18" r="1.2" fill="currentColor"/><circle cx="15" cy="18" r="1.2" fill="currentColor"/></svg>'};
const LIB0=[['Drink a glass of water',60],['Stretching',300],['Make the bed',120],['Shower',900],['Brush teeth',180],['Skincare',300],['Journal',600],['Meditate',300],['Plan the day',300],['Read',1200],['Check calendar',120],['Pray',600]];

/* ---------- examples for a new device ----------
   A few example items show how the app works. Each is marked demo with a signature of what it looked like,
   so it still counts as an example only while you haven't changed it. Example to-do dates stay relative to
   today (one due today, one overdue from yesterday), and untouched example to-dos are removed when you sign in. */
const demoSig=x=>JSON.stringify([x.title??x.name,x.done??x.state,x.cat,x.prio,x.time,(x.steps||[]).map(s=>[s.name,s.sec])]);
const asDemo=(o,rel=null)=>{o.demo={rel};o.demo.sig=demoSig(o);return o};
const isDemo=x=>!!x?.demo&&demoSig(x)===x.demo.sig;
function refreshDemo(o=S){(o.todos||[]).forEach(t=>{if(isDemo(t)&&t.demo.rel!==null)t.date=addDays(today(),t.demo.rel)})}
/* nothing on this device but untouched examples */
const pristine=()=>S.todos.every(isDemo)&&S.routines.every(isDemo)&&S.subjects.every(s=>s.items.every(isDemo))&&!S.logs.length&&!S.events.length&&!S.acts.length&&!S.musicLib.length;
const dropDemoTodos=()=>{const n=S.todos.length;S.todos=S.todos.filter(t=>!isDemo(t));return n!==S.todos.length};

function seed(){
  const t=today();
  const cats=[{id:'c1',name:'Work',color:'#3b74f0'},{id:'c2',name:'Study',color:'#2fa37a'}];
  const T=(title,cat,prio,rel)=>asDemo({id:nid(),title,cat,prio,date:addDays(t,rel),time:'',dur:0,done:false,doneAt:'',gid:''},rel);
  return withDefaults({v:2,cats,
    todos:[T('Review lecture notes','c2','chill',0),T('Reply to emails','c1','soon',-1)],
    events:[],
    subjects:[{id:'s1',name:'Study',color:'#3b74f0',items:[asDemo({id:nid(),title:'Read chapter 1',state:'todo',spent:0})]},{id:'s2',name:'Work',color:'#2fa37a',items:[]}],
    logs:[],
    routines:[asDemo({id:'r1',name:'Morning routine',time:'06:00',days:[0,1,2,3,4,5,6],autoAll:true,voiceHalf:false,voice30:true,music:'',steps:[{id:nid(),name:'Drink a glass of water',sec:60,auto:true},{id:nid(),name:'Stretching',sec:300,auto:true},{id:nid(),name:'Make the bed',sec:120,auto:true}]})],
    stepLib:LIB0.map(([name,sec])=>({name,sec})),
    focus:{run:null,mode:'stop'},music:'',calSel:t,calView:'week',tab:'routines',todoView:'sections',filter:'all',collapsed:{},gClientId:'',gSyncTasks:true,savedAt:0});
}
function migrate(o){
  if(!o)return null;
  if(o.v===2)return withDefaults(o);
  if(o.v===1){
    o.v=2;o.events=[];o.stepLib=LIB0.map(([name,sec])=>({name,sec}));o.calView='week';o.todoView='sections';o.collapsed={};o.gClientId='';o.gSyncTasks=true;
    const tm={rutinitas:'routines',todo:'todo',focus:'focus',kalender:'calendar'};o.tab=tm[o.tab]||'routines';
    o.routines.forEach(r=>r.steps.forEach(s=>{s.sec=(s.min||5)*60;delete s.min;s.auto=!!(s.auto&&r.autoAll)}));
    o.todos.forEach(t=>{t.prio=t.prio||'';t.gid=t.gid||''});
    return withDefaults(o)}
  return null;
}
let S;
try{S=migrate(JSON.parse(localStorage.getItem(KEY)))}catch(e){S=null}
if(!S)S=seed();
refreshDemo();
if(!S.musicLib){S.musicLib=[];[S.music,...S.routines.map(r=>r.music)].filter(u=>/^https:\/\//.test(u||'')).forEach(u=>{if(!S.musicLib.some(x=>x.url===u))S.musicLib.push({url:u,name:''})});S.musicLib.forEach(m=>{if(!m.name)m.name=''})}
/* defaults for newer fields (old saves get them on load) */
function withDefaults(o){
  o.musicLib=o.musicLib||[];o.musicLoop=o.musicLoop||'off';o.musicVol=o.musicVol??MUSIC_VOL_DEFAULT;
  o.acts=o.acts||[];o.lists=o.lists||[];o.rcats=o.rcats||[];o.activity=o.activity||{};o.streakFix=o.streakFix||[];
  return o}
withDefaults(S);
const save=()=>{if(typeof linkSync==='function')try{linkSync()}catch(e){}S.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(typeof sbQueue==='function')sbQueue()};
/* recaps: count how often each feature is used, per month (S.usage['2026-12'].pomo = 12) */
function track(k,n=1){try{const ym=today().slice(0,7);S.usage=S.usage||{};const u=S.usage[ym]||(S.usage[ym]={});u[k]=(u[k]||0)+n}catch(e){}}
/* a task whose section is archived stays hidden everywhere */
const liveT=t=>!S.cats.find(c=>c.id===t.cat)?.archived;
const cat=id=>S.cats.find(c=>c.id===id)||{name:'No section',color:'#9a9ba4'};

/* ---------- smooth open and close ----------
   slide() animates blocks between 0 and their natural height. toggleBlock() closes with the animation first
   (then re-renders), or re-renders first and then opens with the animation. */
const SLIDE_MS=230,SLIDE_EASE='cubic-bezier(.2,.7,.2,1)';
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function slide(els,open){els=[...(els||[])].filter(Boolean);if(!els.length||reduceMotion())return Promise.resolve();
  return Promise.all(els.map(el=>{el.getAnimations().forEach(a=>a.cancel());
    const h=el.scrollHeight,k=[{height:h+'px',opacity:1},{height:'0px',opacity:0}];el.style.overflow='hidden';
    const a=el.animate(open?k.reverse():k,{duration:SLIDE_MS,easing:SLIDE_EASE,fill:open?'none':'forwards'});
    return a.finished.then(()=>{if(open)el.style.overflow=''}).catch(()=>{})}))}
async function toggleBlock(getEls,openNow,flip){if(openNow){const els=[...(getEls()||[])].filter(Boolean);await slide(els,false);flip();els.forEach(el=>{el.getAnimations().forEach(a=>a.cancel());el.style.overflow=''})}else{flip();await slide(getEls(),true)}}
/* every "Completed" / "Show as table" box opens and closes smoothly too */
document.addEventListener('click',e=>{const sm=e.target.closest('details.donebox>summary,details.sgrp>summary');if(!sm||reduceMotion())return;e.preventDefault();const d=sm.parentNode,body=[...d.children].filter(x=>x!==sm);
  if(d.open)slide(body,false).then(()=>{d.open=false;body.forEach(x=>{x.getAnimations().forEach(a=>a.cancel());x.style.overflow=''})});else{d.open=true;slide(body,true)}});

/* ---------- toast: small message in the corner ---------- */
const TOAST_MS=3200;
function toast(html,{ms=TOAST_MS,action,onAction,icon}={}){let box=document.getElementById('toasts');if(!box){box=document.createElement('div');box.id='toasts';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.appendChild(box)}
  const t=document.createElement('div');t.className='toast';t.innerHTML=`${icon?`<span class="tic">${icon}</span>`:''}<span class="ttx">${html}</span>${action?`<button class="tact">${esc(action)}</button>`:''}`;
  const close=()=>{t.classList.add('out');setTimeout(()=>t.remove(),250)};
  if(action)t.querySelector('.tact').onclick=()=>{close();onAction&&onAction()};
  box.appendChild(t);setTimeout(close,ms);return close}

/* ---------- info button: tap the (i) to show or hide a short explanation ---------- */
const infoBtn=(id,label='More info')=>`<button type="button" class="infob" data-info="${id}" aria-expanded="false" aria-controls="${id}" aria-label="${label}">${IC.info}</button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b)return;const el=document.getElementById(b.dataset.info);if(!el)return;el.hidden=!el.hidden;b.setAttribute('aria-expanded',!el.hidden)});

/* ---------- sheets ---------- */
/* back button: close the top popup instead of leaving the app */
let histDepth=0,histSkip=0;
/* a push made while a back() is still in flight waits for it, or the back would undo the push */
let histPending=0;
function histPush(){if(histSkip>0){histPending++;histDepth++;return}try{history.pushState({mr:1},'');histDepth++}catch(e){}}
function histPop(){if(histDepth>0){histDepth--;histSkip++;try{history.back()}catch(e){histSkip--}}}
addEventListener('popstate',()=>{if(histSkip>0){histSkip--;if(!histSkip)for(;histPending>0;histPending--)try{history.pushState({mr:1},'')}catch(e){}return}if(histDepth>0)histDepth--;
  const sc3=document.getElementById('scrim3'),sc2=document.getElementById('scrim2'),sc1=document.getElementById('scrim'),pl=document.getElementById('player');
  backing=true;try{if(sc3&&sc3.classList.contains('show'))SH3.close();else if(sc2&&sc2.classList.contains('show')){SH2.close();sc2.classList.remove('clear');try{heroDrag(false)}catch(e){}}else if(sc1&&sc1.classList.contains('show'))closeSheet();else if(document.getElementById('recap')?.classList.contains('show'))closeRecap();else if(document.getElementById('noteEd')?.classList.contains('show'))closeK();else if(document.getElementById('fmode')?.classList.contains('show'))closeFM();else if(pl&&pl.classList.contains('show'))closePlayer();else{const m=document.getElementById('mPick');if(m&&!m.hidden){m.hidden=true;stickyTops()}}}finally{backing=false}});
let backing=false;
const mkSheet=(sc,sh)=>{
  // swipe down to close
  let y0=null,x0=0,dy=0,drag=false,t0=0;
  sh.addEventListener('touchstart',e=>{/* a drag handle (⠿) moves the row, never the sheet */if(e.touches.length>1||sh.classList.contains('full')||e.target.closest('input[type=range],textarea,iframe,.cgx,.grip')){y0=null;return}const top=e.target.closest('.bar')||sh.scrollTop<=0;if(!top){y0=null;return}y0=e.touches[0].clientY;x0=e.touches[0].clientX;dy=0;drag=false;t0=Date.now()},{passive:true});
  sh.addEventListener('touchmove',e=>{if(y0===null)return;if(dragActive){y0=null;if(drag){drag=false;sh.style.transform='';sc.style.background=''}return}const d=e.touches[0].clientY-y0,dx=e.touches[0].clientX-x0;if(!drag){if(d>8&&Math.abs(d)>Math.abs(dx)&&sh.scrollTop<=0){drag=true;sh.style.transition='none'}else if(d<0||Math.abs(dx)>10){y0=null;return}else return}dy=Math.max(0,d);sh.style.transform=`translateY(${dy}px)`;sc.style.background=`rgba(0,0,0,${Math.max(0,.44*(1-dy/500))})`;e.preventDefault()},{passive:false});
  sh.addEventListener('touchend',()=>{if(y0===null||!drag){y0=null;return}y0=null;const fast=dy/(Date.now()-t0)>.6;sh.style.transition='transform .2s ease';if(dy>110||fast&&dy>40){sc.dispatchEvent(new MouseEvent('click',{bubbles:false}))}else{sh.style.transform='';sc.style.background=''}});
  /* a line under the title once the sheet is scrolled, so content slides under it instead of looking cut off */
  sh.addEventListener('scroll',()=>sh.classList.toggle('scrolled',sh.scrollTop>2),{passive:true});
  let ct=null;
  return {open(html){clearTimeout(ct);if(!sc.classList.contains('show')||sc.classList.contains('out'))histPush();sh.style.transition='';sh.style.transform='';sh.style.opacity='';sc.style.background='';/* redrawing the same sheet (e.g. after adding a step) keeps its scroll position and the field you were typing in,
       instead of jumping back to the top and the title */
    const h3=t=>(t.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)||[])[1]||'';const live=sc.classList.contains('show')&&!sc.classList.contains('out');
    const redraw=live&&h3(html)!==''&&h3(html)===h3(sh.innerHTML),top=sh.scrollTop,fid=redraw&&sh.contains(document.activeElement)?document.activeElement.id:'';
    sh.classList.remove('full');sh.innerHTML='<div class="bar"></div>'+html;hoistSave(sh);if(!redraw)sh.classList.remove('scrolled');sc.classList.remove('out');const was=sc.classList.contains('show');sc.classList.add('show');if(!was){sh.classList.remove('up');void sh.offsetWidth;sh.classList.add('up')}
    if(redraw){sh.scrollTop=top;const el=fid&&sh.querySelector('#'+CSS.escape(fid));if(el)el.focus({preventScroll:true});return}
    const f=sh.querySelector('input[data-focus]');if(f)setTimeout(()=>f.focus(),60)},
    close(){if(!sc.classList.contains('show')||sc.classList.contains('out'))return;if(!backing)histPop();const desk=matchMedia('(min-width:1024px)').matches;/* a phone sheet slides down; a desktop dialog shrinks and fades */sh.style.transition=desk?'transform .2s cubic-bezier(.4,0,1,1),opacity .2s cubic-bezier(.4,0,1,1)':'transform .24s cubic-bezier(.4,0,1,1)';sh.style.transform=desk?'translateY(8px) scale(.97)':'translateY(100%)';if(desk)sh.style.opacity='0';sc.classList.add('out');clearTimeout(ct);ct=setTimeout(()=>{sc.classList.remove('show','out');sh.style.transition='';sh.style.transform='';sh.style.opacity='';sc.style.background=''},desk?200:240)}}};
const scrim=$('#scrim'),sheet=$('#sheet'),scrim2=$('#scrim2'),sheet2=$('#sheet2');
const scrim3=$('#scrim3'),sheet3=$('#sheet3');const SH=mkSheet(scrim,sheet),SH2=mkSheet(scrim2,sheet2),SH3=mkSheet(scrim3,sheet3);
/* on a phone, a field you tap inside a sheet or note is moved into view once the keyboard is up, so you never have to scroll to see what you type */
document.addEventListener('focusin',e=>{const t=e.target;if(!(t instanceof HTMLElement)||!t.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')||isDesk())return;
  if(!t.closest('.sheet,.ned-body'))return;setTimeout(()=>{if(document.activeElement===t)t.scrollIntoView({block:'nearest',behavior:'smooth'})},320)});
/* phone keyboards: give every text field a clear Enter key, so it never jumps to another field (like back up to the title).
   Fields that add things on Enter (a step, a subtask, a list item) keep the keyboard open; anywhere else Enter just closes the keyboard. */
const OWN_ENTER='#qName,[data-add],[data-qadd],.ned-row input,#nedTitle';
const textField=t=>t instanceof HTMLInputElement&&['text','search','url','email','tel','number',''].includes(t.type)&&!t.readOnly;
document.addEventListener('focusin',e=>{const t=e.target;if(!textField(t))return;
  if(!t.hasAttribute('enterkeyhint'))t.setAttribute('enterkeyhint',t.onkeydown||t.matches(OWN_ENTER)?'enter':'done');
  /* keep the field you tap in view above the keyboard, without throwing the page around */
  if(isDesk()||!window.visualViewport)return;setTimeout(()=>{if(document.activeElement!==t)return;const r=t.getBoundingClientRect(),vv=visualViewport;if(r.bottom>vv.offsetTop+vv.height-12||r.top<vv.offsetTop+8)t.scrollIntoView({block:'center',behavior:'smooth'})},320)});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.defaultPrevented||e.isComposing||isDesk())return;const t=e.target;if(!textField(t)||t.onkeydown||t.matches(OWN_ENTER))return;e.preventDefault();t.blur()});
/* on a computer, Enter in a sheet's text field presses its main button (Save, Done, Add…), like a normal website.
   Fields that already do something with Enter keep doing that; on a phone the keyboard's Enter stays as it was. */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.defaultPrevented||e.isComposing||e.shiftKey||e.altKey||!isDesk())return;
  const t=e.target;if(!(t instanceof HTMLElement)||t.onkeydown)return;
  const tag=t.tagName;if(tag==='TEXTAREA'?!(e.ctrlKey||e.metaKey):tag!=='INPUT'||['checkbox','radio','button','submit','range','file','color'].includes(t.type))return;
  const sh=t.closest('.sheet'),sc=sh&&sh.parentNode;if(!sc||!sc.classList.contains('show')||sc.classList.contains('out'))return;
  const b=[...sh.querySelectorAll('button.yb')].filter(x=>!x.disabled&&x.offsetParent).pop();if(!b)return;
  e.preventDefault();b.click()});
scrim3.addEventListener('click',e=>{if(e.target===scrim3)SH3.close()});
const openSheet=h=>SH.open(h),closeSheet=()=>{SH.close();try{applyFbg()}catch(e){}};
/* however the main sheet closes (Cancel, tapping outside, Back), an unsaved background preview is undone */
{const c=SH.close;SH.close=function(){c.apply(this,arguments);try{bgRevert()}catch(e){}}}
scrim.addEventListener("click",e=>{if(e.target===scrim)closeSheet()});
scrim2.addEventListener('click',e=>{if(e.target===scrim2){SH2.close();try{heroDrag(false)}catch(x){}setTimeout(()=>scrim2.classList.remove('clear'),250);try{save()}catch(x){}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(scrim2.classList.contains('show'))SH2.close();else closeSheet()}});

/* ---------- drag to reorder (Todoist-style: floating card + faded placeholder) ---------- */
/* the other rows glide to their new place, sideways too (note columns), and a glide that's still running continues smoothly from where it is */
function flipMove(list,sel,row,fn){const els=[...document.querySelectorAll(sel)].filter(e=>e!==row&&e.offsetParent);const was=new Map(els.map(e=>[e,e.getBoundingClientRect()]));fn();
  els.forEach(e=>{e.style.transition='none';e.style.transform=''});const now=els.map(e=>e.getBoundingClientRect());
  const moved=els.filter((e,i)=>{const b=was.get(e),a=now[i],dx=b.left-a.left,dy=b.top-a.top;if(Math.abs(dx)<.5&&Math.abs(dy)<.5)return false;e.style.transform=`translate(${dx}px,${dy}px)`;return true});
  if(!moved.length)return;list.offsetWidth;requestAnimationFrame(()=>moved.forEach(e=>{e.style.transition='transform .26s cubic-bezier(.2,.8,.2,1)';e.style.transform='';setTimeout(()=>{if(!e.style.transform)e.style.transition=''},300)}))}
/* while dragging on a touch screen the page must not scroll: block touchmove (needs a non-passive listener) */
let dragActive=false;
document.addEventListener('touchmove',e=>{if(dragActive)e.preventDefault()},{passive:false});
/* the element under a point, or the nearest one (works for one column or two) */
function nearestEl(els,x,y){let best=null,bd=Infinity;for(const e of els){const b=e.getBoundingClientRect();if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)return e;const dx=x<b.left?b.left-x:x>b.right?x-b.right:0,dy=y<b.top?b.top-y:y>b.bottom?y-b.bottom:0,d=dx*dx+dy*dy;if(d<bd){bd=d;best=e}}return best}
function dragSort(root,o){let suppress=false;const noDrag='input,select,textarea,.ck,a,label,button:not(.grip):not(.tb):not([data-dragok])';
  root.addEventListener('pointerdown',e=>{if(e.button>0||(o.canStart&&!o.canStart()))return;if(o.skip&&e.target.closest(o.skip))return;const row=e.target.closest(o.rowSel);if(!row||!root.contains(row))return;
    const onGrip=!!e.target.closest('.grip');if(!onGrip&&e.target.closest(noDrag))return;if(onGrip)e.preventDefault();
    const sx=e.clientX,sy=e.clientY,touch=e.pointerType!=='mouse';let hold=null,ghost=null,ox=0,oy=0,active=false,lx=sx,ly=sy,gk=1,g0={x:0,y:0},lastFlip=0;/* lastFlip: a short pause after each move, so rows don't swap back and forth */
    const scroller=root.closest('.sheet,.ned-body');
    /* the floating copy sits in the same place in the page as the row, so it looks exactly like it (same styles, size and zoom), just lifted */
    const place=(x,y)=>{ghost.style.left=(x-g0.x)/gk+'px';ghost.style.top=(y-g0.y)/gk+'px'};
    const begin=()=>{active=true;hold=null;o.before&&o.before(row);const r=row.getBoundingClientRect(),cs=getComputedStyle(row);ox=lx-r.left;oy=ly-r.top;
      ghost=row.cloneNode(true);ghost.removeAttribute('id');ghost.classList.add('ghost-drag');ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';
      const clear=c=>!c||c==='transparent'||/rgba\([^)]*,\s*0\)$/.test(c);if(clear(cs.backgroundColor)){let p=row.parentElement;while(p&&clear(getComputedStyle(p).backgroundColor))p=p.parentElement;ghost.style.background=getComputedStyle(p||document.body).backgroundColor;if(!parseFloat(cs.borderRadius))ghost.style.borderRadius='10px'}
      ghost.style.left='0px';ghost.style.top='0px';ghost.style.left='0px';ghost.style.top='0px';row.parentNode.appendChild(ghost);/* measure how the page's zoom maps to screen pixels */
      const a=ghost.getBoundingClientRect();ghost.style.left='100px';ghost.style.top='100px';const b=ghost.getBoundingClientRect();gk=(b.left-a.left)/100||1;g0={x:a.left-0,y:a.top-0};
      ghost.style.width=r.width/gk+'px';ghost.style.height=r.height/gk+'px';place(r.left,r.top);row.classList.add('ph');document.body.classList.add('dragging');dragActive=true;try{navigator.vibrate?.(12)}catch(x){}};
    if(touch&&onGrip)begin();else if(touch)hold=setTimeout(begin,300);
    const mv=ev=>{lx=ev.clientX;ly=ev.clientY;if(!active){if(Math.hypot(lx-sx,ly-sy)>6){if(touch){end();return}begin()}else return}
      ev.preventDefault();place(lx-ox,ly-oy);
      const list=o.findList(ly,row,lx);if(list){const rows=[...list.querySelectorAll(o.rowSel)].filter(r=>r!==row&&r!==ghost);
        /* drop next to the row under the pointer: before it in its top half, after it in its bottom half */
        /* a sideways list (board columns) compares left/right instead of up/down */
        const cs=getComputedStyle(list),side=(cs.display.includes('flex')&&!cs.flexDirection.startsWith('column'))||(cs.display.includes('grid')&&cs.gridTemplateColumns.trim().split(/\s+/).length>1);
        const tgt=nearestEl(rows,lx,ly);let after=null;if(tgt){const b=tgt.getBoundingClientRect(),first=side?lx<b.left+b.width/2:ly<b.top+b.height/2;after=first?tgt:rows[rows.indexOf(tgt)+1]||null}
        /* rows may sit in more than one column box: insert into the box of the row we're next to */
        /* past the last row: go right after it (not to the end of the box, where other things like "Activities" may sit) */
        const need=after?row.nextElementSibling!==after:tgt?row.previousElementSibling!==tgt:row.parentNode!==list;
        if(need&&performance.now()-lastFlip>140){lastFlip=performance.now();flipMove(list,o.rowSel,row,()=>{if(after)after.parentNode.insertBefore(row,after);else if(tgt)tgt.after(row);else list.appendChild(row)})}}
      const sc=scroller||null,lim=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight-80};if(ly>lim.bottom-50)(sc||window).scrollBy(0,14);else if(ly<lim.top+50)(sc||window).scrollBy(0,-14)};
    const end=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);clearTimeout(hold);
      dragActive=false;if(!active)return;const gr=ghost.getBoundingClientRect();ghost.remove();row.classList.remove('ph');document.body.classList.remove('dragging');suppress=true;setTimeout(()=>suppress=false,60);o.onDrop(row,gr);
      /* the dropped row glides from where you let go into its place */
      if(row.isConnected){const r=row.getBoundingClientRect(),dx=gr.left-r.left,dy=gr.top-r.top;if(Math.abs(dx)>1||Math.abs(dy)>1){row.style.transition='none';row.style.transform=`translate(${dx}px,${dy}px)`;row.offsetWidth;
        requestAnimationFrame(()=>{row.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';row.style.transform='';setTimeout(()=>row.style.transition='',260)})}}};
      /* (o.before runs when a drag starts, o.onDrop when it ends) */
    window.addEventListener('pointermove',mv,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end)});
  root.addEventListener('click',e=>{if(suppress){e.stopPropagation();e.preventDefault()}},true)}

/* ---------- saved steps picker ---------- */
function pickSaved(used,cb){const sel=new Set();
  const draw=q=>{const v=(q||'').toLowerCase();const list=S.stepLib.filter(x=>!used.has(x.name.toLowerCase())&&(!v||x.name.toLowerCase().includes(v)));
    $('#pickList').innerHTML=list.map(x=>`<label><input type="checkbox" data-n="${esc(x.name)}" ${sel.has(x.name)?'checked':''}>${esc(x.name)}<span>${fsec(x.sec)}</span></label>`).join('')||'<p class="sub" style="padding:12px 14px">No saved steps match.</p>'};
  SH2.open(`<h3>Saved steps</h3><input id="pickQ" placeholder="Search" data-focus><div class="pick" id="pickList"></div><div class="act"><span class="grow"></span><button class="ghost" id="pkNo">Cancel</button><button class="yb" id="pkOk">Add</button></div>`);
  draw('');$('#pickQ').oninput=e=>draw(e.target.value);
  $('#pickList').onchange=e=>{const n=e.target.dataset.n;if(!n)return;e.target.checked?sel.add(n):sel.delete(n);$('#pkOk').textContent=sel.size?`Add ${sel.size} step${sel.size>1?'s':''}`:'Add'};
  $('#pkNo').onclick=()=>SH2.close();
  $('#pkOk').onclick=()=>{cb(S.stepLib.filter(x=>sel.has(x.name)));SH2.close()}}

/* ---------- appearance ---------- */
const ACC=[['Sunflower','#f4cf2c'],['Tangerine','#ff9f43'],['Coral','#ff6b6b'],['Rose','#f06595'],['Lavender','#9775fa'],['Sky','#4dabf7'],['Mint','#38d9a9'],['Lime','#a9e34b'],['Cream','#ead8b5']];
/* ---------- colour contrast (WCAG relative luminance) ---------- */
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const PAGE_BG={light:'#ffffff',dark:'#141518'};
const ACCENT_MIN_CONTRAST=1.4;/* an accent-filled button must still stand out from the page */
const hexToHsl=h=>{let[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let hh=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh/=6}return[hh,s,l]};
const hslToHex=(h,s,l)=>{const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)};
/* the same hue, only lighter or darker, until it stands out from that page colour */
function accentFor(c,bg){if(contrast(c,bg)>=ACCENT_MIN_CONTRAST)return c;const[h,s,l]=hexToHsl(c),up=lum(bg)<.5;
  for(let k=1;k<=50;k++){const x=hslToHex(h,s,Math.max(0,Math.min(1,up?l+k*.01:l-k*.01)));if(contrast(x,bg)>=ACCENT_MIN_CONTRAST)return x}return c}
/* what a swatch shows: the shade the app will really use in light and in dark */
const accShown=c=>`light-dark(${accentFor(c,PAGE_BG.light)},${accentFor(c,PAGE_BG.dark)})`;
/* colour picker with a code field: saturation/brightness square, hue slider, and #code.
   onPick runs live (preview); done(true) on Done, done(false) after Cancel restored the start colour */
const hsvToHex=(h,sv,v)=>{const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*sv*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};return '#'+f(5)+f(3)+f(1)};
const hexToHsv=c=>{const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),mx=Math.max(r,g,b),d=mx-Math.min(r,g,b);let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360}return[h,mx?d/mx:0,mx]};
function pickColour(start,onPick,done){let[h,sv,v]=hexToHsv(start),cur=start;
  SH2.open(`<h3>Your own colour</h3><div class="cpk-sv" id="cpSV" role="slider" aria-label="Saturation and brightness" tabindex="0"><span class="cpk-dot" id="cpDot"></span></div>
    <input type="range" class="cpk-hue" id="cpH" min="0" max="359" aria-label="Hue">
    <div class="cpk-row"><span class="cpk-prev" id="cpP"></span><label class="hexf cpk-hex"><span>#</span><input id="cpHex" maxlength="6" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Colour code"></label></div>
    <div class="act"><span class="grow"></span><button class="ghost" id="cpNo">Cancel</button><button class="yb" id="cpOk">Done</button></div>`);
  const SV=$('#cpSV');
  const paint=(fromHex)=>{cur=hsvToHex(h,sv,v);SV.style.setProperty('--hue',`hsl(${h} 100% 50%)`);$('#cpDot').style.left=sv*100+'%';$('#cpDot').style.top=(1-v)*100+'%';$('#cpDot').style.background=cur;$('#cpH').value=Math.round(h);$('#cpP').style.background=cur;if(!fromHex)$('#cpHex').value=cur.slice(1);onPick(cur)};
  const at=e=>{const r=SV.getBoundingClientRect();sv=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));v=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));paint()};
  SV.onpointerdown=e=>{e.preventDefault();SV.setPointerCapture(e.pointerId);at(e);SV.onpointermove=at};SV.onpointerup=SV.onpointercancel=()=>{SV.onpointermove=null};
  SV.onkeydown=e=>{const k={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,.02],ArrowDown:[0,-.02]}[e.key];if(!k)return;e.preventDefault();sv=Math.max(0,Math.min(1,sv+k[0]));v=Math.max(0,Math.min(1,v+k[1]));paint()};
  $('#cpH').oninput=e=>{h=+e.target.value;paint()};
  $('#cpHex').oninput=e=>{let x=e.target.value.replace(/[^0-9a-f]/gi,'');if(x!==e.target.value)e.target.value=x;if(x.length===3&&e.type==='change')x=x.replace(/./g,'$&$&');if(/^[0-9a-f]{6}$/i.test(x)){[h,sv,v]=hexToHsv('#'+x.toLowerCase());paint(e.type!=='change')}};
  $('#cpHex').onchange=e=>{$('#cpHex').oninput(e);e.target.value=cur.slice(1)};
  $('#cpNo').onclick=()=>{onPick(start);SH2.close();done(false)};$('#cpOk').onclick=()=>{SH2.close();done(true)};
  paint()}
const inkOn=c=>contrast(c,'#1d1e23')>=contrast(c,'#ffffff')?'#1d1e23':'#ffffff';
const FONTS={jakarta:'"Plus Jakarta Sans"',inter:'Inter',nunito:'Nunito',dm:'"DM Sans"'};
/* the phone's status bar (and nav bar where Android allows) takes the page colour, or the focus wallpaper's */
let barOverride='';
const isDark=()=>{const t=S.ui?.theme||'system';return t==='dark'||t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches};
function paintBars(){let m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}
  m.content=barOverride||(isDark()?PAGE_BG.dark:PAGE_BG.light)}
const setBarColour=c=>{barOverride=c||'';paintBars()};
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',paintBars);
function applyUI(){const u=S.ui||(S.ui={theme:'system',accent:'#f4cf2c',font:'jakarta',size:0.9});if(u.accent==='#f3e6cc'||u.accent==='#fbf6ea')u.accent='#ead8b5';/* earlier Cream and Ivory */const r=document.documentElement;
  if(u.theme==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',u.theme);
  paintBars();
  const aL=accentFor(u.accent,PAGE_BG.light),aD=accentFor(u.accent,PAGE_BG.dark);
  r.style.setProperty('--y',`light-dark(${aL},${aD})`);r.style.setProperty('--ony',`light-dark(${inkOn(aL)},${inkOn(aD)})`);
  document.body.style.fontFamily=(FONTS[u.font]||FONTS.jakarta)+',system-ui,sans-serif';r.style.setProperty('--z',u.size||0.9);try{fitBoard()}catch(e){}}
/* ---------- bottom bar: choose which tabs show ---------- */
/* where Settings › Send feedback goes */
const FEEDBACK_EMAIL='najwa2484@gmail.com',FEEDBACK_SUBJECT='Kickease feedback';
/* Lists is a sidebar item on a computer only; on a phone it lives inside To-do */
const TAB_LIST=[['today','Today'],['routines','Routines'],['todo','To-do'],['lists','Notes'],['focus','Focus'],['calendar','Calendar']];
const DESK_ONLY=['lists'];
const isDesk=()=>matchMedia('(min-width:1024px)').matches;
/* tabs in your order (Settings › Bottom bar, drag to reorder) */
const orderedTabs=()=>{const o=S.ui.tabOrder||[],at=k=>{const i=o.indexOf(k);return i<0?o.length+TAB_LIST.findIndex(t=>t[0]===k):i};return [...TAB_LIST].sort((a,b)=>at(a[0])-at(b[0]))};
const shownTabs=()=>orderedTabs().filter(([k])=>!(S.ui.hideTabs||[]).includes(k));
function applyTabs(){const hide=S.ui.hideTabs||[];const box=document.querySelector('nav.tabs div');if(box)orderedTabs().forEach(([k])=>{const b=box.querySelector(`[data-tab="${k}"]`);if(b)box.appendChild(b)});
  document.querySelectorAll('nav.tabs [data-tab]').forEach(b=>b.hidden=hide.includes(b.dataset.tab));
  const vis=shownTabs().map(([k])=>k);if(S.ui.start&&!vis.includes(S.ui.start)&&!(S.ui.start==='focusmode'&&vis.includes('focus')))S.ui.start=vis[0];if(!vis.includes(S.tab))setTab(vis[0]);try{navH()}catch(e){}}
/* ---------- settings: groups you can open and close ---------- */
/* Settings opens with every group folded; a link from elsewhere (Progress › rest days) can open just its own group */
function openSettings(focus){const u=S.ui;const tg=(id,opts,val)=>`<div class="tog" id="${id}">${opts.map(([k,l])=>`<button data-k="${k}" class="${String(val)===String(k)?'on':''}">${l}</button>`).join('')}</div>`;
  const shown=new Set(focus?[focus]:[]);
  const grp=(key,title,body)=>`<details class="sgrp" data-g="${key}" ${shown.has(key)?'open':''}><summary>${title}</summary><div class="sgb">${body}</div></details>`;
  const draw=()=>{openSheet(`<h3>Settings</h3>
  ${grp('start','Start and bottom bar',`<div class="k2" style="margin-top:0">Open app on</div>${tg('uStart',[...shownTabs(),...(shownTabs().some(([k])=>k==='focus')?[['focusmode','Focus mode']]:[])],u.start||'routines')}
    <div class="k2">Tabs</div><p class="note" style="margin:0 2px 6px">The bottom bar on a phone, the sidebar on a computer. Drag ⠿ to change the order. Switch a tab off to hide it; at least one stays on.</p><ul class="tabl" id="uTabs">${orderedTabs().map(([k,l])=>`<li class="tabr" data-k="${k}"><span class="grip" aria-hidden="true">${IC.grip}</span><span class="tabn">${l}${DESK_ONLY.includes(k)?'<small> · computer only</small>':''}</span><input type="checkbox" class="swi" data-k="${k}" aria-label="Show ${l}" ${(u.hideTabs||[]).includes(k)?'':'checked'}></li>`).join('')}</ul>`)}
  ${grp('look','Appearance',`<div class="k2" style="margin-top:0">Theme</div>${tg('uTheme',[['system','System'],['light','Light'],['dark','Dark']],u.theme)}
    <div class="k2">Accent colour</div><div style="display:flex;gap:10px;flex-wrap:wrap" id="uAcc">${ACC.map(([n,c])=>`<button class="swatch ${c===u.accent?'on':''}" data-c="${c}" title="${n}" aria-label="${n}" style="background:${accShown(c)}"></button>`).join('')}<button type="button" class="swatch cust ${ACC.some(([,c])=>c===u.accent)?'':'on'}" id="uAccC" title="Your own colour" aria-label="Pick your own colour" style="${ACC.some(([,c])=>c===u.accent)?'':`--cc:${accShown(u.accent)}`}"></button></div><p class="acc-note" id="uAccN" ${ACC.some(([,c])=>c===u.accent)?'':'hidden'}>The last one picks your own colour.</p>
    <div class="k2">Font</div>${tg('uFont',[['jakarta','Jakarta'],['inter','Inter'],['nunito','Nunito'],['dm','DM Sans']],u.font)}
    <div class="k2">Text and layout size</div><div class="zrow"><span class="sub" style="margin:0">A</span><input type="range" id="uSize" min="75" max="125" step="5" value="${Math.round((u.size||0.9)/0.9*100)}" aria-label="Text and layout size"><span style="font-size:20px;font-weight:700">A</span><b id="uSizeV">${Math.round((u.size||0.9)/0.9*100)}%</b></div>`)}
  ${grp('streak','Streak',`<div class="k2" style="margin-top:0">Rest days</div><p class="note" style="margin:0 2px 8px">Your streak pauses on these days instead of breaking. Up to ${REST_MAX} a week.</p><div class="dayp" id="uRest">${[[1,'M'],[2,'T'],[3,'W'],[4,'T'],[5,'F'],[6,'S'],[0,'S']].map(([i,l])=>`<button type="button" data-d="${i}" class="${restNow().includes(i)?'on':''}" aria-label="${DAYS[i]}">${l}</button>`).join('')}</div>
    <div class="k2">Just once</div><div class="restone"><input type="date" id="uRestD" min="${today()}" value="${today()}" aria-label="Rest day date"><button class="ghost" id="uRestAdd">Add</button></div><div class="restl" id="uRestL"></div>
    <div class="k2">Break</div><div id="uBreak"></div>`)}
  ${grp('help','Help and feedback',`<p class="sub" style="margin:0 0 8px">Found a bug or have an idea? Send it by email, a screenshot helps.</p><a class="ghost" id="uFb" href="mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}">Send feedback</a>`)}
  ${grp('data','Data',`<div class="act" style="margin-top:0"><button class="ghost" id="uExp">Download backup</button><button class="ghost" id="uImp">Restore</button></div>`)}
  <div class="act"><span class="grow"></span><button class="yb" id="uOk">Done</button></div>`);
  const bind=(id,f)=>$('#'+id).onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;f(b.dataset.k);$('#'+id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));applyUI();save()};
  bind('uTheme',v=>u.theme=v);bind('uStart',v=>u.start=v);bind('uFont',v=>u.font=v);$('#uSize').oninput=e=>{const pct=+e.target.value;u.size=+(pct/100*0.9).toFixed(4);$('#uSizeV').textContent=pct+'%';applyUI()};$('#uSize').onchange=save;
  const markOwn=on=>{const cu=$('#uAcc .cust');if(on)cu.style.setProperty('--cc',accShown(u.accent));else cu.style.removeProperty('--cc');$('#uAcc').querySelectorAll('.swatch').forEach(x=>x.classList.toggle('on',on?x===cu:x.dataset.c===u.accent));$('#uAccN').hidden=on};
  $('#uAcc').onclick=e=>{if(e.target.closest('#uAccC'))return pickColour(u.accent,c=>{u.accent=c;markOwn(true);applyUI()},ok=>{if(ok)save()});
    const b=e.target.closest('[data-c]');if(!b)return;u.accent=b.dataset.c;markOwn(false);applyUI();save()};
  $('#uTabs').onchange=e=>{const b=e.target.closest('input[data-k]');if(!b)return;const h=new Set(u.hideTabs||[]),k=b.dataset.k;if(h.has(k))h.delete(k);else{if(!DESK_ONLY.includes(k)&&TAB_LIST.filter(([x])=>!DESK_ONLY.includes(x)&&!h.has(x)).length<=1){b.checked=true;toast('Keep at least one tab in the bottom bar.');return}h.add(k)}u.hideTabs=[...h];save();applyTabs();draw()};
  dragSort($('#uTabs'),{rowSel:'.tabr',findList:()=>$('#uTabs'),onDrop:()=>{u.tabOrder=[...$('#uTabs').querySelectorAll('.tabr')].map(r=>r.dataset.k);save();applyTabs();draw()}});
  sheet.querySelectorAll('details.sgrp').forEach(d=>d.addEventListener('toggle',()=>{d.open?shown.add(d.dataset.g):shown.delete(d.dataset.g)}));
  const paintRestL=()=>{const ds=(S.rest?.dates||[]).filter(d=>d>=today());$('#uRestL').innerHTML=ds.map(d=>`<span class="restc">${esc(dLabel(d))}<button aria-label="Remove ${esc(dLabel(d))}" data-rmrest="${d}">${IC.x}</button></span>`).join('')};paintRestL();
  const paintBreak=()=>{const x=breakNow(),y=today().slice(0,4),el=$('#uBreak');
    if(x){el.innerHTML=`<div class="brk"><span>${x.a<=today()?'On a break':'Break planned'} · ${esc(dLabel(x.a))} – ${esc(dLabel(x.b))}</span><button class="ghost" id="uBrkEnd">${x.a<=today()?'End break':'Cancel'}</button></div>`;$('#uBrkEnd').onclick=()=>{const was=x.a<=today();endBreak();toast(was?'Break ended. Welcome back.':'Break cancelled.');paintBreak()};return}
    el.innerHTML=`<p class="note" style="margin:0 2px 8px">For a holiday: your streak pauses and Today stays calm. Up to ${BREAK_MAX_DAYS} days at a time, ${Math.max(0,breakLeft(y))} of ${BREAK_YEAR_DAYS} days left this year.</p>
      <div class="restone"><input type="date" id="uBrkA" min="${today()}" value="${today()}" aria-label="Break starts"><span class="sub" style="margin:0">to</span><input type="date" id="uBrkB" min="${today()}" value="${addDays(today(),6)}" aria-label="Break ends"><button class="ghost" id="uBrkGo">Plan</button></div>`;
    $('#uBrkGo').onclick=()=>{const a=$('#uBrkA').value,b=$('#uBrkB').value,err=planBreak(a,b);toast(err||`Break planned · ${dLabel(a)} – ${dLabel(b)}`);paintBreak()}};paintBreak();
  $('#uRestAdd').onclick=()=>{const d=$('#uRestD').value;if(!d||d<today())return;const err=addRestDate(d);toast(err||`${dLabel(d)} is a rest day`);paintRestL()};
  $('#uRestL').onclick=e=>{const b=e.target.closest('[data-rmrest]');if(!b)return;removeRestDate(b.dataset.rmrest);toast(`${dLabel(b.dataset.rmrest)} is a regular day again`);paintRestL()};
  $('#uRest').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;const k=+b.dataset.d,set=new Set(restNow());if(set.has(k))set.delete(k);else{if(set.size>=REST_MAX){toast(`Up to ${REST_MAX} rest days a week.`);return}set.add(k)}setRest([...set]);b.classList.toggle('on',set.has(k));const nm=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][k];toast(set.has(k)?`${nm}s are rest days now`:`${nm}s are regular days again`)};
  $('#uExp').onclick=doExport;$('#uImp').onclick=doImport;$('#uOk').onclick=closeSheet};draw()}
document.addEventListener('click',e=>{if(e.target.closest('[data-settings]'))openSettings();else if(e.target.closest('[data-account]'))openAccount()});
function openAccount(){openSheet(`<h3>Account</h3><div id="syncBox" class="setc" style="padding:10px 14px"></div>
  <div class="k2">Google Calendar</div><p class="sub" style="margin:0 0 8px">Signing in with Google also connects your calendar.</p><label class="sw" style="font-size:15px">Also sync tasks that have a date<input type="checkbox" id="uGst" ${S.gSyncTasks?'checked':''}></label>
  <div class="act"><span class="grow"></span><button class="yb" id="aOk">Done</button></div>`);renderSync();$('#uGst').onchange=e=>{S.gSyncTasks=e.target.checked;save()};$('#aOk').onclick=closeSheet}

/* ---------- tabs ---------- */
const TABS=['today','routines','todo','focus','calendar'];
/* the tab open right now, for this visit only: a refresh comes back to it, a fresh launch uses Settings › Open app on */
const SESSION_TAB='myroutine-tab';
/* which sidebar/bottom-bar item is lit: on a computer, To-do's Lists view lights Lists */
function paintNav(){const cur=S.tab==='todo'&&S.todoView==='lists'&&isDesk()?'lists':S.tab;document.querySelectorAll('nav.tabs [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===cur))}
matchMedia('(min-width:1024px)').addEventListener?.('change',()=>paintNav());
function setTab(t){if(t==='lists'){S.todoView='lists';t='todo'}requestAnimationFrame(()=>{try{t==='focus'&&applyFbg()}catch(e){}document.querySelectorAll('.segi').forEach(i=>delete i.dataset.ok);typeof segAll==='function'&&segAll()});if(!TABS.includes(t))t='routines';S.tab=t;if(t!=='todo'&&typeof clearSelK==='function')clearSelK();try{sessionStorage.setItem(SESSION_TAB,t)}catch(e){}document.querySelectorAll('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+t));paintNav();document.body.classList.toggle('wide',t==='calendar');render()}
document.querySelectorAll('nav.tabs [data-tab]').forEach(b=>b.onclick=()=>{scrollTo(0,0);if(b.dataset.tab==='todo'&&S.todoView==='lists'&&isDesk())S.todoView=S.todoLast||'sections';calScrolled='';if(b.dataset.tab==='calendar'&&S.tab!=='calendar'){calNow=true;calJump=true;S.calSel=today()}setTab(b.dataset.tab);save()});
/* phone: in a pop-up where you type (a task, an event, a subject…), its Save/Add button also sits next to the title at the top,
   so you can save with the keyboard still open. It presses the real button, so everything works the same */
function hoistSave(sh){if(isDesk())return;const act=[...sh.children].reverse().find(e=>e.classList?.contains('act'));if(!act)return;
  const yb=[...act.querySelectorAll('button.yb')].pop(),h=sh.querySelector(':scope>.bar+h3'),dh=sh.querySelector(':scope>.bar+.dhead');if(!yb||(!h&&!dh))return;
  if(!sh.querySelector('input:not([type]),input[type=text],input[type=url],input[type=number],input[type=search],textarea,[contenteditable=true]'))return;
  let head=dh;if(!head){head=document.createElement('div');head.className='sthead';h.before(head);head.append(h)}
  const b=document.createElement('button');b.type='button';b.className='yb';b.textContent=yb.textContent;b.disabled=yb.disabled;b.onclick=()=>yb.click();if(dh)b.style.marginLeft='auto';head.append(b);
  yb.classList.add('hoisted');new MutationObserver(()=>{b.disabled=yb.disabled;b.textContent=yb.textContent}).observe(yb,{attributes:true,childList:true,characterData:true,subtree:true})}

