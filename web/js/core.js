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
const short=ms=>{const m=Math.round(ms/60000);return m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?' '+m%60+'m':''}`};
const hhmm=t=>{const d=new Date(t);return `${pad(d.getHours())}:${pad(d.getMinutes())}`};
const fm=s=>!s?'–':s<60?`${s}s`:`${Math.floor(s/60)}m${s%60?' '+s%60+'s':''}`;
const fsec=s=>!s?'No limit':s<60?`${s} sec`:s%60?`${Math.floor(s/60)} min ${s%60} sec`:`${s/60} min`;
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dLabel=s=>{const t=today();if(s===t)return'Today';if(s===addDays(t,1))return'Tomorrow';if(s===addDays(t,-1))return'Yesterday';const d=pd(s);return `${DAYS[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`};
const TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Jakarta'}catch(e){return'Asia/Jakarta'}})();
const PAL=['#3b74f0','#2fa37a','#e0703a','#a26bd9','#d6477a','#1c9fb5','#c9a000','#6b7280'];
const PRIO={asap:{l:'High',c:'#e0493a',r:0},soon:{l:'Medium',c:'#d99500',r:1},chill:{l:'Low',c:'#2fa37a',r:2}};
const prank=p=>PRIO[p]?.r??3;
const IC={auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7l5 5-5 5M13 7l5 5-5 5"/></svg>',play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:3"><path d="M8 5v14M16 5v14"/></svg>',resume:'<svg class="ico" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>',check:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',more:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/></svg>',x:'<svg class="ico" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',flame:'<svg class="ico" viewBox="0 0 24 24"><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.4 3.6-8.3.3 1.7 1.2 3 2.4 3.6C12 7 13.3 4.6 15.6 3c-.3 3 1.3 4.6 2.4 6.4.9 1.4 1.5 2.9 1.5 4.6C19.5 18.2 16.3 21 12 21z"/><path d="M12 21c-1.7 0-2.9-1.2-2.9-2.9 0-1.9 1.6-2.8 2.3-4.4.9 1.2 3.5 2.3 3.5 4.4 0 1.7-1.2 2.9-2.9 2.9z"/></svg>',prev:'<svg class="ico" viewBox="0 0 24 24"><path d="M18 6l-8 6 8 6z"/><path d="M6 5v14"/></svg>',next:'<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l8 6-8 6z"/><path d="M18 5v14"/></svg>',loop:'<svg class="ico" viewBox="0 0 24 24"><path d="M17 3l3 3-3 3"/><path d="M4 12V10a4 4 0 0 1 4-4h12"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v2a4 4 0 0 1-4 4H4"/></svg>',note:'<svg class="ico" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',wave:'<svg class="ico" viewBox="0 0 24 24"><path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',timer:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',info:'<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/></svg>',stop:'<svg class="ico" viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" stroke="none"/></svg>',gcal:'<svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></svg>',chevL:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M15 6l-6 6 6 6"/></svg>',chevR:'<svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M9 6l6 6-6 6"/></svg>',grip:'<svg class="ico" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.2" fill="currentColor"/><circle cx="15" cy="6" r="1.2" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="18" r="1.2" fill="currentColor"/><circle cx="15" cy="18" r="1.2" fill="currentColor"/></svg>'};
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
  const cats=[{id:'c1',name:'Work',color:'#3b74f0'},{id:'c2',name:'Study',color:'#2fa37a'},{id:'c4',name:'Personal',color:'#a26bd9'}];
  const T=(title,cat,prio,rel)=>asDemo({id:nid(),title,cat,prio,date:addDays(t,rel),time:'',dur:0,done:false,doneAt:'',gid:''},rel);
  return withDefaults({v:2,cats,
    todos:[T('Buy groceries','c4','chill',0),T('Reply to emails','c1','soon',-1)],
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
  o.acts=o.acts||[];o.rcats=o.rcats||[];o.activity=o.activity||{};o.streakFix=o.streakFix||[];
  return o}
withDefaults(S);
const save=()=>{S.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(typeof sbQueue==='function')sbQueue()};
const cat=id=>S.cats.find(c=>c.id===id)||{name:'No section',color:'#9a9ba4'};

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
function histPush(){try{history.pushState({mr:1},'');histDepth++}catch(e){}}
function histPop(){if(histDepth>0){histDepth--;histSkip++;try{history.back()}catch(e){histSkip--}}}
addEventListener('popstate',()=>{if(histSkip>0){histSkip--;return}if(histDepth>0)histDepth--;
  const sc3=document.getElementById('scrim3'),sc2=document.getElementById('scrim2'),sc1=document.getElementById('scrim'),pl=document.getElementById('player');
  backing=true;try{if(sc3&&sc3.classList.contains('show'))SH3.close();else if(sc2&&sc2.classList.contains('show')){SH2.close();sc2.classList.remove('clear');try{heroDrag(false)}catch(e){}}else if(sc1&&sc1.classList.contains('show'))closeSheet();else if(pl&&pl.classList.contains('show'))closePlayer();else{const m=document.getElementById('mPick');if(m&&!m.hidden){m.hidden=true;stickyTops()}}}finally{backing=false}});
let backing=false;
const mkSheet=(sc,sh)=>{
  // swipe down to close
  let y0=null,x0=0,dy=0,drag=false,t0=0;
  sh.addEventListener('touchstart',e=>{if(e.touches.length>1||e.target.closest('input[type=range],textarea,iframe,.cgx')){y0=null;return}const top=e.target.closest('.bar')||sh.scrollTop<=0;if(!top){y0=null;return}y0=e.touches[0].clientY;x0=e.touches[0].clientX;dy=0;drag=false;t0=Date.now()},{passive:true});
  sh.addEventListener('touchmove',e=>{if(y0===null)return;const d=e.touches[0].clientY-y0,dx=e.touches[0].clientX-x0;if(!drag){if(d>8&&Math.abs(d)>Math.abs(dx)&&sh.scrollTop<=0){drag=true;sh.style.transition='none'}else if(d<0||Math.abs(dx)>10){y0=null;return}else return}dy=Math.max(0,d);sh.style.transform=`translateY(${dy}px)`;sc.style.background=`rgba(0,0,0,${Math.max(0,.44*(1-dy/500))})`;e.preventDefault()},{passive:false});
  sh.addEventListener('touchend',()=>{if(y0===null||!drag){y0=null;return}y0=null;const fast=dy/(Date.now()-t0)>.6;sh.style.transition='transform .2s ease';if(dy>110||fast&&dy>40){sc.dispatchEvent(new MouseEvent('click',{bubbles:false}))}else{sh.style.transform='';sc.style.background=''}});
  let ct=null;
  return {open(html){clearTimeout(ct);if(!sc.classList.contains('show')||sc.classList.contains('out'))histPush();sh.style.transition='';sh.style.transform='';sc.style.background='';sh.innerHTML='<div class="bar"></div>'+html;sc.classList.remove('out');const was=sc.classList.contains('show');sc.classList.add('show');if(!was){sh.classList.remove('up');void sh.offsetWidth;sh.classList.add('up')}const f=sh.querySelector('input[data-focus]');if(f)setTimeout(()=>f.focus(),60)},
    close(){if(!sc.classList.contains('show')||sc.classList.contains('out'))return;if(!backing)histPop();sh.style.transition='transform .2s ease';sh.style.transform='translateY(100%)';sc.classList.add('out');clearTimeout(ct);ct=setTimeout(()=>{sc.classList.remove('show','out');sh.style.transition='';sh.style.transform='';sc.style.background=''},200)}}};
const scrim=$('#scrim'),sheet=$('#sheet'),scrim2=$('#scrim2'),sheet2=$('#sheet2');
const scrim3=$('#scrim3'),sheet3=$('#sheet3');const SH=mkSheet(scrim,sheet),SH2=mkSheet(scrim2,sheet2),SH3=mkSheet(scrim3,sheet3);
scrim3.addEventListener('click',e=>{if(e.target===scrim3)SH3.close()});
const openSheet=h=>SH.open(h),closeSheet=()=>{SH.close();try{applyFbg()}catch(e){}};
scrim.addEventListener("click",e=>{if(e.target===scrim)closeSheet()});
scrim2.addEventListener('click',e=>{if(e.target===scrim2){SH2.close();try{heroDrag(false)}catch(x){}setTimeout(()=>scrim2.classList.remove('clear'),250);try{save()}catch(x){}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(scrim2.classList.contains('show'))SH2.close();else closeSheet()}});

/* ---------- drag to reorder (Todoist-style: floating card + faded placeholder) ---------- */
function flipMove(list,sel,row,fn){const els=[...document.querySelectorAll(sel)].filter(e=>e!==row&&e.offsetParent);const m=new Map(els.map(e=>[e,e.getBoundingClientRect().top]));fn();els.forEach(e=>{const d=m.get(e)-e.getBoundingClientRect().top;if(!d)return;e.style.transition='none';e.style.transform=`translateY(${d}px)`;requestAnimationFrame(()=>{e.style.transition='transform .18s cubic-bezier(.2,.8,.2,1)';e.style.transform=''})})}
/* while dragging on a touch screen the page must not scroll: block touchmove (needs a non-passive listener) */
let dragActive=false;
document.addEventListener('touchmove',e=>{if(dragActive)e.preventDefault()},{passive:false});
function dragSort(root,o){let suppress=false;const noDrag='input,select,textarea,.ck,a,label,button:not(.grip):not(.tb):not([data-dragok])';
  root.addEventListener('pointerdown',e=>{if(e.button>0||(o.canStart&&!o.canStart()))return;if(o.skip&&e.target.closest(o.skip))return;const row=e.target.closest(o.rowSel);if(!row||!root.contains(row))return;
    const onGrip=!!e.target.closest('.grip');if(!onGrip&&e.target.closest(noDrag))return;if(onGrip)e.preventDefault();
    const sx=e.clientX,sy=e.clientY,touch=e.pointerType!=='mouse';let hold=null,ghost=null,ox=0,oy=0,active=false,lx=sx,ly=sy;
    const scroller=root.closest('.sheet');
    const begin=()=>{active=true;hold=null;o.before&&o.before();const r=row.getBoundingClientRect();ox=lx-r.left;oy=ly-r.top;ghost=row.parentNode.cloneNode(false);ghost.removeAttribute('id');ghost.appendChild(row.cloneNode(true));ghost.classList.add('ghost-drag');const br=getComputedStyle(row).borderRadius;const flat=!br||/^0px/.test(br);ghost.style.cssText+=`;padding:0;list-style:none;background:var(--card);overflow:hidden;border-radius:${flat?'4px':br}`;const z=+(S.ui?.size||0.9);ghost.dataset.z=z;ghost.style.zoom=z;ghost.style.width=r.width/z+'px';ghost.style.left=r.left/z+'px';ghost.style.top=r.top/z+'px';document.body.appendChild(ghost);row.classList.add('ph');document.body.classList.add('dragging');dragActive=true;try{navigator.vibrate?.(12)}catch(x){}};
    if(touch&&onGrip)begin();else if(touch)hold=setTimeout(begin,300);
    const mv=ev=>{lx=ev.clientX;ly=ev.clientY;if(!active){if(Math.hypot(lx-sx,ly-sy)>6){if(touch){end();return}begin()}else return}
      ev.preventDefault();const z=+ghost.dataset.z;ghost.style.left=(lx-ox)/z+'px';ghost.style.top=(ly-oy)/z+'px';
      const list=o.findList(ly,row);if(list){const rows=[...list.querySelectorAll(o.rowSel)].filter(r=>r!==row);const after=rows.find(r=>{const b=r.getBoundingClientRect();return ly<b.top+b.height/2});
        const need=after?row.nextElementSibling!==after:(list.lastElementChild!==row||row.parentNode!==list);if(need)flipMove(list,o.rowSel,row,()=>{if(after)list.insertBefore(row,after);else list.appendChild(row)})}
      const sc=scroller||null,lim=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight-80};if(ly>lim.bottom-50)(sc||window).scrollBy(0,14);else if(ly<lim.top+50)(sc||window).scrollBy(0,-14)};
    const end=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);clearTimeout(hold);
      dragActive=false;if(!active)return;ghost.remove();row.classList.remove('ph');document.body.classList.remove('dragging');suppress=true;setTimeout(()=>suppress=false,60);o.onDrop()};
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
const ACC=[['Sunflower','#f4cf2c'],['Tangerine','#ff9f43'],['Coral','#ff6b6b'],['Rose','#f06595'],['Lavender','#9775fa'],['Sky','#4dabf7'],['Mint','#38d9a9'],['Lime','#a9e34b']];
const FONTS={jakarta:'"Plus Jakarta Sans"',inter:'Inter',nunito:'Nunito',dm:'"DM Sans"'};
function applyUI(){const u=S.ui||(S.ui={theme:'system',accent:'#f4cf2c',font:'jakarta',size:0.9});const r=document.documentElement;
  if(u.theme==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',u.theme);
  r.style.setProperty('--y',u.accent);const c=u.accent.replace('#','');const L=(0.299*parseInt(c.slice(0,2),16)+0.587*parseInt(c.slice(2,4),16)+0.114*parseInt(c.slice(4,6),16))/255;r.style.setProperty('--ony',L>0.62?'#1d1e23':'#ffffff');
  document.body.style.fontFamily=(FONTS[u.font]||FONTS.jakarta)+',system-ui,sans-serif';r.style.setProperty('--z',u.size||0.9)}
function openSettings(){const u=S.ui;const tg=(id,opts,val)=>`<div class="tog" id="${id}">${opts.map(([k,l])=>`<button data-k="${k}" class="${String(val)===String(k)?'on':''}">${l}</button>`).join('')}</div>`;
  openSheet(`<h3>Settings</h3>
  <div class="k2" style="margin-top:0">Open app on</div>${tg('uStart',[['today','Today'],['routines','Routines'],['todo','To-do'],['focus','Focus'],['calendar','Calendar']],u.start||'routines')}
  <div class="k2">Theme</div>${tg('uTheme',[['system','System'],['light','Light'],['dark','Dark']],u.theme)}
  <div class="k2">Accent colour</div><div style="display:flex;gap:10px;flex-wrap:wrap" id="uAcc">${ACC.map(([n,c])=>`<button class="swatch ${c===u.accent?'on':''}" data-c="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join('')}</div>
  <div class="k2">Font</div>${tg('uFont',[['jakarta','Jakarta'],['inter','Inter'],['nunito','Nunito'],['dm','DM Sans']],u.font)}
  <div class="k2">Text and layout size</div><div class="zrow"><span class="sub" style="margin:0">A</span><input type="range" id="uSize" min="75" max="125" step="5" value="${Math.round((u.size||0.9)/0.9*100)}" aria-label="Text and layout size"><span style="font-size:20px;font-weight:700">A</span><b id="uSizeV">${Math.round((u.size||0.9)/0.9*100)}%</b></div>
  <div class="k2">Data</div><div class="act" style="margin-top:0"><button class="ghost" id="uExp">Download backup</button><button class="ghost" id="uImp">Restore</button></div>
  <div class="k2">Feedback and help</div><p class="sub" style="margin:0 0 8px">For feedback, suggestions or bug reports, send an email.</p><div class="act" style="margin-top:0"><a class="ghost" href="mailto:najwa2484@gmail.com?subject=MyRoutine%20feedback">Email najwa2484@gmail.com</a></div>
  <div class="act"><span class="grow"></span><button class="yb" id="uOk">Done</button></div>`);
  const bind=(id,f)=>$('#'+id).onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;f(b.dataset.k);$('#'+id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));applyUI();save()};
  bind('uTheme',v=>u.theme=v);bind('uStart',v=>u.start=v);bind('uFont',v=>u.font=v);$('#uSize').oninput=e=>{const pct=+e.target.value;u.size=+(pct/100*0.9).toFixed(4);$('#uSizeV').textContent=pct+'%';applyUI()};$('#uSize').onchange=save;
  $('#uAcc').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;u.accent=b.dataset.c;$('#uAcc').querySelectorAll('.swatch').forEach(x=>x.classList.toggle('on',x===b));applyUI();save()};
  $('#uExp').onclick=doExport;$('#uImp').onclick=doImport;$('#uOk').onclick=closeSheet}
document.addEventListener('click',e=>{if(e.target.closest('[data-settings]'))openSettings();else if(e.target.closest('[data-account]'))openAccount()});
function openAccount(){openSheet(`<h3>Account</h3><div id="syncBox" class="setc" style="padding:10px 14px"></div>
  <div class="k2">Google Calendar</div><p class="sub" style="margin:0 0 8px">Signing in with Google also connects your calendar.</p><button class="ghost" id="uG">Calendar sync settings</button>
  <div class="act"><span class="grow"></span><button class="yb" id="aOk">Done</button></div>`);renderSync();$('#uG').onclick=gSettings;$('#aOk').onclick=closeSheet}

/* ---------- tabs ---------- */
const TABS=['today','routines','todo','focus','calendar'];
function setTab(t){requestAnimationFrame(()=>{try{t==='focus'&&applyFbg()}catch(e){}document.querySelectorAll('.segi').forEach(i=>delete i.dataset.ok);typeof segAll==='function'&&segAll()});if(!TABS.includes(t))t='routines';S.tab=t;document.querySelectorAll('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+t));document.querySelectorAll('nav.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));document.body.classList.toggle('wide',t==='calendar');render()}
document.querySelectorAll('nav.tabs button').forEach(b=>b.onclick=()=>{scrollTo(0,0);calScrolled='';if(b.dataset.tab==='calendar'&&S.tab!=='calendar'){calNow=true;calJump=true;S.calSel=today()}setTab(b.dataset.tab);save()});

