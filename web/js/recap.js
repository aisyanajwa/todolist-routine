/* ---------- recap: a month (or year) told as a story ----------
   A month's recap is ready on its last day, and stays the "latest" one until the next month's is ready; older ones move to
   the history in Progress. The year recap is ready on 31 December.
   Unlocks when the app was used on enough days. Focus logs are only kept for 3 months, so each focus session is also
   added to a small monthly summary (S.rec) that is kept for good. Feature use is counted in S.usage (see track()). */
const RECAP={
  MIN_DAYS:7,         // days used in a month to unlock its recap
  MIN_YEAR_DAYS:30,   // days used in a year to unlock the year recap
  SLIDE_MS:7000,      // each slide moves on by itself after this long
  COUNT_MS:1100,      // how long numbers take to count up
  SHOW_DAYS:14};      // a new recap stays highlighted in Progress this many days after it's ready
const RC_FEATURES={pomo:['Pomodoro','timer'],stop:['Stopwatch','timer'],focus:['Focus sessions','timer'],routine:['Routines played','play'],task:['Tasks done','check'],
  note:['Notes written','note'],event:['Events added','cal'],fmode:['Focus mode','full'],sound:['Focus sounds','wave'],music:['Music','music']};
const RC_IC={timer:'<path d="M12 8v5l3 2"/><circle cx="12" cy="13" r="8"/><path d="M9 2h6"/>',play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',note:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/>',cal:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',wave:'<path d="M3 12c2 0 2-5 4-5s2 10 4 10 2-12 4-12 2 7 4 7 2-3 2-3"/>',music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'};
const rcIco=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${RC_IC[k]||RC_IC.check}</svg>`;

/* ----- the monthly summary of focus time (kept after the 3-month logs are gone) ----- */
function recBlank(){return{f:0,n:0,subj:{},hours:Array(24).fill(0),days:{},mode:{pomo:0,stop:0}}}
function recAdd(l){S.rec=S.rec||{};const ym=l.day.slice(0,7),a=S.rec[ym]||(S.rec[ym]=recBlank()),ms=Math.max(0,l.end-l.start);
  a.f+=ms;a.n++;const k=l.subj||'Focus',s=a.subj[k]||(a.subj[k]={ms:0,color:l.color||'#3b74f0'});s.ms+=ms;s.color=l.color||s.color;
  a.hours[new Date(l.start).getHours()]+=ms;a.days[l.day]=(a.days[l.day]||0)+ms;if(l.mode)a.mode[l.mode]=(a.mode[l.mode]||0)+ms;if(l.mode==='stop')a.maxStop=Math.max(a.maxStop||0,ms)}
(function backfill(){if(S.recV)return;S.recV=1;S.rec=S.rec||{};(S.logs||[]).forEach(recAdd);save()})();

/* a short copy of a day's activity, kept when the daily history is trimmed: "tasks.steps.routines" */
function recKeepDay(d,a){S.rec=S.rec||{};const r=S.rec[ymOf(d)]||(S.rec[ymOf(d)]=recBlank());(r.ad||(r.ad={}))[d.slice(8)]=`${a.t||0}.${a.r||0}.${a.c||0}`}
const kept=d=>S.rec?.[d.slice(0,7)]?.ad?.[d.slice(8)];
const rAct=d=>{if(S.activity?.[d])return actOn(d);const k=kept(d);if(!k)return actOn(d);const [t,r,c]=k.split('.').map(Number);return{t,r,c,f:0}};
const rCounts=d=>counts(d)||!!kept(d);

/* ----- what a month or a year holds ----- */
const ymOf=d=>d.slice(0,7);
function scopeOf(key){const year=key.length===4;const a=year?`${key}-01-01`:`${key}-01`;const end=year?`${key}-12-31`:ymd(new Date(+key.slice(0,4),+key.slice(5,7),0));
  const label=year?key:MONL[+key.slice(5,7)-1];return{key,year,a,b:end,label,days:daysBetween(a,end)}}
function recOf(sc){if(!sc.year)return S.rec?.[sc.key]||recBlank();const m=recBlank();
  Object.entries(S.rec||{}).filter(([k])=>k.startsWith(sc.key)).forEach(([,r])=>{m.f+=r.f;m.n+=r.n;Object.entries(r.subj).forEach(([k,v])=>{const s=m.subj[k]||(m.subj[k]={ms:0,color:v.color});s.ms+=v.ms});
    r.hours.forEach((h,i)=>m.hours[i]+=h);m.maxStop=Math.max(m.maxStop||0,r.maxStop||0);Object.assign(m.days,r.days);m.mode.pomo+=r.mode.pomo||0;m.mode.stop+=r.mode.stop||0});return m}
function usageOf(sc){const out={};Object.entries(S.usage||{}).filter(([k])=>sc.year?k.startsWith(sc.key):k===sc.key).forEach(([,u])=>Object.entries(u).forEach(([k,v])=>out[k]=(out[k]||0)+v));return out}
const activeDays=sc=>sc.days.filter(d=>d<=today()&&rCounts(d));
const unlocked=sc=>activeDays(sc).length>=(sc.year?RECAP.MIN_YEAR_DAYS:RECAP.MIN_DAYS);
const ready=sc=>today()>=sc.b;/* from the last day of the month (or year) */
/* the newest month whose recap is ready: this month on its last day, otherwise last month */
const latestKey=()=>{const t=today(),cur=scopeOf(t.slice(0,7));return ready(cur)?cur.key:ymOf(addDays(cur.a,-1))};
const fmtH=ms=>{const m=Math.round(ms/60000),h=Math.floor(m/60);return h>=100?`${Math.round(m/60)}h`:h?`${h}h ${m%60}m`:`${m}m`};/* big totals (a year) drop the minutes */
function recapData(sc){const rec=recOf(sc),u=usageOf(sc),act=sc.days.map(d=>[d,rAct(d)]),on=activeDays(sc);
  const sum=k=>act.reduce((a,[,x])=>a+(x[k]||0),0);
  const prev=sc.year?scopeOf(String(+sc.key-1)):scopeOf(ymOf(addDays(sc.a,-1))),prevF=recOf(prev).f;
  const subj=Object.entries(rec.subj).sort((a,b)=>b[1].ms-a[1].ms).slice(0,3).map(([name,v])=>({name,ms:v.ms,color:v.color}));
  /* best day (or month, for a year) and the two hours you focus most */
  let best=null;if(sc.year){const bm={};Object.entries(rec.days).forEach(([d,ms])=>bm[ymOf(d)]=(bm[ymOf(d)]||0)+ms);const e=Object.entries(bm).sort((a,b)=>b[1]-a[1])[0];if(e)best={label:MONL[+e[0].slice(5,7)-1],ms:e[1],months:bm}}
  else{const e=Object.entries(rec.days).sort((a,b)=>b[1]-a[1])[0];if(e)best={label:pd(e[0]).toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'}),ms:e[1]}}
  let peak=-1,pv=0;for(let h=0;h<24;h++){const v=rec.hours[h]+rec.hours[(h+1)%24];if(v>pv){pv=v;peak=h}}
  /* the longest run of used days inside the period */
  let run=0,longestRun=0;sc.days.forEach(d=>{if(d<=today()&&rCounts(d)){run++;longestRun=Math.max(longestRun,run)}else run=0});
  /* features: what was counted, or what the data shows for months before counting started */
  const feats={...u};delete feats.focus;
  if(!Object.keys(u).length){feats.task=sum('t');feats.routine=sum('c');feats.focus=rec.n;feats.note=(S.lists||[]).filter(k=>k.created&&ymd(new Date(k.created)).startsWith(sc.key)).length}
  const top=Object.entries(feats).filter(([k,v])=>v>0&&RC_FEATURES[k]).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const pAct=prev.days.map(d=>rAct(d)),prevTasks=pAct.reduce((a,x)=>a+(x.t||0),0),prevDays=prev.days.filter(d=>rCounts(d)).length;
  return{sc,rec,u,on,prevF,prevTasks,prevDays,prevLabel:prev.label,subj,best,peak,pv,longestRun,tasks:sum('t'),steps:sum('r'),routines:sum('c'),top,
    pomo:{n:u.pomo||0,ms:rec.mode.pomo||0},stop:{n:u.stop||0,ms:rec.mode.stop||0}}}

/* ----- the story ----- */
let RCP=null;/* {slides,i,t0,paused,timer} */
function slidesFor(D){const sc=D.sc,S1=[],name=sc.label,ofDays=sc.days.filter(d=>d<=today()).length;
  /* compared with the month (or year) before: an up arrow when it grew, otherwise just last month's number, never a scolding */
  const cmp=(now,was,f=String)=>was>0||now>0?`<span class="rc-chip ${now>was?'up':''}">${now>was&&was>0?`▲ ${Math.round((now/was-1)*100)}% · `:''}${esc(D.prevLabel)}: ${f(was)}</span>`:'';
  S1.push({bg:'g1',html:`<p class="rc-k">Kickease recap</p><h2 class="rc-big rc-title">Your<br>${esc(name)}</h2><p class="rc-s">You showed up on <b data-count="${D.on.length}">0</b> days. Let's look back.</p>${cmp(D.on.length,D.prevDays,v=>v+' days')}`});
  if(D.rec.f>0){S1.push({bg:'g2',html:`<p class="rc-k">You focused for</p><h2 class="rc-big" data-count="${D.rec.f}" data-fmt="h">0m</h2><p class="rc-s">across <b data-count="${D.rec.n}">0</b> sessions</p>${cmp(D.rec.f,D.prevF,fmtH)}`})}
  if(D.subj.length){const mx=D.subj[0].ms;
    S1.push({bg:'g3',html:`<p class="rc-k">Where your focus went</p><h2 class="rc-mid">#1 ${esc(D.subj[0].name)}</h2><div class="rc-bars">${D.subj.map((s,i)=>`<div class="rc-bar"><span class="rc-bn"><i style="background:${esc(s.color)}"></i>${esc(s.name)}</span><span class="rc-track"><span class="rc-fill" style="--w:${Math.max(6,s.ms/mx*100)}%;--d:${i*.15}s;background:${esc(s.color)}"></span></span><b>${fmtH(s.ms)}</b></div>`).join('')}</div>`})}
  if(D.pomo.n+D.stop.n>0||D.pomo.ms+D.stop.ms>0){const pn=D.pomo.n||0,sn=D.stop.n||0,pm=D.pomo.ms,sm=D.stop.ms;const byN=pn+sn>0,pw=byN?pn:pm,sw=byN?sn:sm,tot=pw+sw||1;
    const who=pw>sw*1.5?'a Pomodoro person':sw>pw*1.5?'a Stopwatch person':'a bit of both';
    S1.push({bg:'g4',html:`<p class="rc-k">Your timer style</p><h2 class="rc-mid">You're ${who}</h2><div class="rc-vs">
      <div class="rc-side"><span class="rc-ring" style="--p:${Math.round(pw/tot*100)}"><b data-count="${byN?pn:Math.round(pm/60000)}">0</b></span><span>Pomodoro<small>${byN?`time${pn===1?'':'s'}`:'min'}${pm?` · ${fmtH(pm)}`:''}</small></span></div>
      <div class="rc-side"><span class="rc-ring alt" style="--p:${Math.round(sw/tot*100)}"><b data-count="${byN?sn:Math.round(sm/60000)}">0</b></span><span>Stopwatch<small>${byN?`time${sn===1?'':'s'}`:'min'}${sm?` · ${fmtH(sm)}`:''}</small></span></div></div>`})}
  if(D.best){const mxh=Math.max(...D.rec.hours,1);const bars=sc.year?MONL.map((m,i)=>{const v=D.best.months[`${sc.key}-${String(i+1).padStart(2,'0')}`]||0,mx=Math.max(...Object.values(D.best.months),1);return `<span class="rc-h" style="--h:${Math.max(3,v/mx*100)}%;--d:${i*.04}s" title="${m}"></span>`}).join(''):D.rec.hours.map((v,h)=>`<span class="rc-h ${D.peak>=0&&(h===D.peak||h===(D.peak+1)%24)?'pk':''}" style="--h:${Math.max(3,v/mxh*100)}%;--d:${h*.025}s"></span>`).join('');
    S1.push({bg:'g5',html:`<p class="rc-k">Your best ${sc.year?'month':'day'}</p><h2 class="rc-mid">${esc(D.best.label)}</h2><p class="rc-s"><b>${fmtH(D.best.ms)}</b> of focus</p><div class="rc-hist ${sc.year?'yr':''}">${bars}</div>${sc.year?`<div class="rc-ml">${MONL.map(m=>`<span>${m[0]}</span>`).join('')}</div>`:''}<p class="rc-s rc-note">${sc.year?'Focus by month':D.peak>=0?`You focus most around <b>${String(D.peak).padStart(2,'0')}:00–${String((D.peak+2)%24).padStart(2,'0')}:00</b>`:''}</p>`})}
  if(D.tasks+D.steps+D.routines>0)S1.push({bg:'g6',html:`<p class="rc-k">You got things done</p><div class="rc-tiles">
    <div><b data-count="${D.tasks}">0</b><span>tasks</span></div><div><b data-count="${D.routines}">0</b><span>routines</span></div><div><b data-count="${D.steps}">0</b><span>routine steps</span></div></div>${cmp(D.tasks,D.prevTasks,v=>v+' tasks')}`});
  if(D.top.length)S1.push({bg:'g7',html:`<p class="rc-k">What you used most</p><h2 class="rc-mid">${esc(RC_FEATURES[D.top[0][0]][0])}</h2><ol class="rc-rank">${D.top.map(([k,v],i)=>`<li style="--d:${i*.15}s"><span class="rc-n">${i+1}</span><span class="rc-fi">${rcIco(RC_FEATURES[k][1])}</span><span class="rc-fl">${esc(RC_FEATURES[k][0])}</span><b data-count="${v}">0</b></li>`).join('')}</ol>`});
  S1.push({bg:'g8',html:`<p class="rc-k">Consistency</p><h2 class="rc-big"><span data-count="${D.longestRun}">0</span><small> day${D.longestRun===1?'':'s'}</small></h2><p class="rc-s">your longest streak · on <b>${D.on.length}</b> of ${ofDays} days</p><div class="rc-dots ${sc.year?'yr':''}">${sc.days.map((d,i)=>`<i class="${d<=today()&&rCounts(d)?'on':''} ${d>today()?'fut':''}" style="--d:${Math.min(i,60)*.012}s"></i>`).join('')}</div>`});
  S1.push({bg:'g9',end:true,html:`<p class="rc-k">Kickease recap</p><h2 class="rc-mid rc-poster">My ${esc(name)}</h2><div class="rc-card" id="rcCard">
    <div><b>${fmtH(D.rec.f)}</b><span>focus</span></div><div><b>${D.on.length}</b><span>days</span></div><div><b>${D.tasks}</b><span>tasks</span></div><div><b>${D.longestRun}</b><span>day streak</span></div>
    ${D.subj[0]?`<div class="wide"><b>${esc(D.subj[0].name)}</b><span>top subject</span></div>`:''}</div>
    <div class="rc-acts"><button class="rc-btn" id="rcShare">Share</button><button class="rc-btn ghost" id="rcAgain">Watch again</button></div><p class="rc-s rc-note">${esc(funFor('g9',D))}</p>`});
  /* a playful line under every slide (there's no one to compare with, so it compares you with everyday things) */
  return S1.map(x=>{const f=x.end?'':funFor(x.bg,D);return f?{...x,html:x.html+`<p class="rc-fun">${esc(f)}</p>`}:x})}
const pluralS=(n,w)=>`${n.toLocaleString()} ${w}${n===1?'':'s'}`;
/* one short line of insight per slide, only when there is something worth saying */
function funFor(bg,D){const sc=D.sc,yr=sc.year,per=yr?'year':'month',nDays=sc.days.filter(d=>d<=today()).length||1,h=D.rec.f/3600000,on=D.on.length;
  switch(bg){
  case 'g1':return on>=nDays*.9?'Almost every day.':`That's ${Math.round(on/nDays*100)}% of the ${per}.`;
  case 'g2':{const avg=on?fmtH(D.rec.f/on):'';return h>=48?`${Math.round(h/24)} full days of focus, about ${avg} a day.`:h>=24?`More than a full day of focus, about ${avg} a day.`:on&&h>=1?`About ${avg} a day.`:''}
  case 'g3':return D.subj.length>1?`${Math.round(D.subj[0].ms/(D.rec.f||1)*100)}% of all your focus.`:'';
  case 'g4':{const u=D.u||{},len=Object.entries(u).filter(([k])=>/^pl\d+$/.test(k)).sort((a,b)=>b[1]-a[1])[0];
    if(D.pomo.n>=D.stop.n&&D.pomo.n)return `You usually go for ${len?len[0].slice(2):pomoCfg().focus}-minute Pomodoros.`;
    return D.rec.maxStop?`Longest Stopwatch session: ${fmtH(D.rec.maxStop)}.`:''}
  case 'g5':{if(yr)return '';const share=Math.round(D.best.ms/(D.rec.f||1)*100),p=D.peak,owl=p>=20||p<4?' A night owl.':p>=4&&p<9?' An early bird.':'';return share>=5?`That one day was ${share}% of the month's focus.${owl}`:owl.trim()}
  case 'g6':{if(D.tasks<2)return '';const w=Math.round(D.tasks/Math.max(1,nDays/7));
    return w>=15?`About ${w} tasks a week. Your to-do list fears you.`:w>=7?`About ${w} tasks a week, at least one a day.`:w>=2?`About ${w} tasks a week. Slow and steady.`:'About one task a week. Small steps still count.'}
  case 'g7':{const v=D.top[0][1]/nDays;return v>=1.5?`About ${Math.round(v)} times a day.`:v>=.9?'About once a day.':v>=.4?'Every other day or so.':''}
  case 'g8':{const r=D.longestRun;return r>=nDays&&nDays>=7?"You didn't miss a single day.":r>=21?'About as long as it takes to build a habit.':''}
  case 'g9':return yr?"Here's to the next one.":'See you next month.'}
  return ''}

function openRecap(key){const sc=scopeOf(key),D=recapData(sc);const slides=slidesFor(D);
  S.recapSeen=S.recapSeen||{};S.recapSeen[key]=1;save();
  let el=document.getElementById('recap');if(!el){el=document.createElement('div');el.id='recap';el.className='recap';el.setAttribute('role','dialog');el.setAttribute('aria-label','Recap');document.body.appendChild(el)}
  el.innerHTML=`<div class="rc-stage"><div class="rc-prog">${slides.map(()=>'<span><i></i></span>').join('')}</div><button class="rc-x" aria-label="Close">${IC.x}</button>
    ${slides.map((s,i)=>`<section class="rc-slide ${s.bg}" data-i="${i}" aria-hidden="true"><div class="rc-in">${s.html}</div></section>`).join('')}
    <button class="rc-tap prev" aria-label="Previous"></button><button class="rc-tap next" aria-label="Next"></button>
    <button class="rc-shot" aria-label="Share this slide"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>Share</button></div>`;
  RCP={key,D,slides,i:-1,paused:false};histPush();el.classList.add('show');document.body.classList.add('noscroll');
  el.querySelector('.rc-x').onclick=()=>closeRecap();el.querySelector('.rc-shot').onclick=e=>{e.stopPropagation();shareSlide()};
  el.querySelector('.rc-tap.prev').onclick=()=>goSlide(RCP.i-1);el.querySelector('.rc-tap.next').onclick=()=>goSlide(RCP.i+1);
  /* hold to pause, swipe sideways to move, swipe down to close */
  let hold=null,x0=0,y0=0;const st=el.querySelector('.rc-stage');
  st.addEventListener('pointerdown',e=>{if(e.target.closest('button:not(.rc-tap)'))return;x0=e.clientX;y0=e.clientY;hold=setTimeout(()=>pauseRecap(true),220)});
  st.addEventListener('pointerup',e=>{clearTimeout(hold);const dx=e.clientX-x0,dy=e.clientY-y0;if(RCP?.paused){pauseRecap(false);e.preventDefault();if(Math.abs(dx)<10&&Math.abs(dy)<10){RCP.skipTap=true;setTimeout(()=>RCP&&(RCP.skipTap=false),50)}}
    if(dy>90&&Math.abs(dx)<60)closeRecap();else if(Math.abs(dx)>60&&Math.abs(dy)<60)goSlide(RCP.i+(dx<0?1:-1))});
  st.addEventListener('click',e=>{if(RCP?.skipTap&&e.target.closest('.rc-tap')){e.stopPropagation();e.preventDefault()}},true);
  goSlide(0)}
function goSlide(i){if(!RCP)return;const el=document.getElementById('recap');if(i<0)i=0;if(i>=RCP.slides.length){closeRecap();return}
  const back=i<RCP.i;RCP.i=i;clearTimeout(RCP.timer);
  el.querySelectorAll('.rc-slide').forEach((s,k)=>{s.classList.toggle('on',k===i);s.classList.toggle('back',back&&k===i);s.setAttribute('aria-hidden',k!==i)});
  el.querySelectorAll('.rc-prog span').forEach((s,k)=>{s.classList.toggle('done',k<i);s.classList.toggle('now',k===i);const b=s.firstChild;b.style.animation='none';void b.offsetWidth;b.style.animation=''});
  const sl=el.querySelector(`.rc-slide[data-i="${i}"]`);countUp(sl);
  if(RCP.slides[i].end){const sh=sl.querySelector('#rcShare'),ag=sl.querySelector('#rcAgain');sh.onclick=e=>{e.stopPropagation();shareRecap()};ag.onclick=e=>{e.stopPropagation();goSlide(0)}}
  else{RCP.t0=Date.now();RCP.left=RECAP.SLIDE_MS;RCP.timer=setTimeout(()=>goSlide(RCP.i+1),RECAP.SLIDE_MS)}
  el.style.setProperty('--slide-ms',RECAP.SLIDE_MS+'ms');el.classList.toggle('last',!!RCP.slides[i].end)}
function pauseRecap(on){if(!RCP||RCP.slides[RCP.i].end)return;const el=document.getElementById('recap');RCP.paused=on;el.classList.toggle('paused',on);
  if(on){clearTimeout(RCP.timer);RCP.left-=Date.now()-RCP.t0}else{RCP.t0=Date.now();RCP.timer=setTimeout(()=>goSlide(RCP.i+1),Math.max(300,RCP.left))}}
function closeRecap(){const el=document.getElementById('recap');if(!el||!RCP)return;clearTimeout(RCP.timer);RCP=null;el.classList.remove('show');el.classList.add('out');document.body.classList.remove('noscroll');
  setTimeout(()=>{el.classList.remove('out');el.innerHTML=''},260);if(!backing)histPop()}
function countUp(root){root.querySelectorAll('[data-count]').forEach(n=>{const to=+n.dataset.count,h=n.dataset.fmt==='h',t0=performance.now(),still=reduceMotion();
  const f=v=>h?fmtH(v):Math.round(v).toLocaleString();if(still||!to){n.textContent=f(to);return}
  const step=t=>{const k=Math.min(1,(t-t0)/RECAP.COUNT_MS),e=1-Math.pow(1-k,3);n.textContent=f(to*e);if(k<1&&n.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)})}
addEventListener('keydown',e=>{if(!RCP)return;if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();goSlide(RCP.i+1)}else if(e.key==='ArrowLeft')goSlide(RCP.i-1);else if(e.key==='Escape')closeRecap()});

/* ----- share: a picture of the summary card ----- */
/* share one slide as a story-sized picture (1080×1920): the slide is drawn as it looks, without the progress bar and buttons */
const STORY={W:1080,H:1920};
let h2cP=null;const loadH2C=()=>h2cP||(h2cP=new Promise((res,rej)=>{if(window.html2canvas)return res();const s=document.createElement('script');s.src='js/vendor/html2canvas.min.js';s.onload=res;s.onerror=()=>{h2cP=null;rej()};document.head.appendChild(s)}));
/* a story picture is laid out on its own 9:16 frame: brand at the top, the slide in the middle, clear space where Instagram and WhatsApp put their buttons */
async function slideImage(sl){await loadH2C();const sc=RCP.D.sc,label=sc.year?sc.key:`${sc.label} ${sc.key.slice(0,4)}`;
  const wrap=document.createElement('div');wrap.className='recap rc-shotwrap';
  const fr=document.createElement('section');fr.className=`rc-slide on rc-story ${[...sl.classList].filter(c=>/^g\d$/.test(c)).join(' ')}`;
  const inner=sl.querySelector('.rc-in').cloneNode(true);inner.querySelectorAll('.rc-acts,.rc-note,button').forEach(x=>x.remove());
  inner.querySelectorAll('[data-count]').forEach(n=>{const to=+n.dataset.count;n.textContent=n.dataset.fmt==='h'?fmtH(to):to.toLocaleString()});
  fr.innerHTML=`<div class="rs-top"><img src="icon-192.png?v=20261212zj" alt=""><b>Kickease</b><span>${esc(label)}</span></div>`;fr.appendChild(inner);
  fr.insertAdjacentHTML('beforeend',`<div class="rs-foot">my ${esc(sc.year?'year':'month')} in focus · Kickease</div>`);wrap.appendChild(fr);document.body.appendChild(wrap);
  try{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const shot=await html2canvas(fr,{scale:STORY.W/fr.offsetWidth,backgroundColor:null,logging:false,
      onclone:doc=>{const st=doc.createElement('style');st.textContent='*{animation:none!important;transition:none!important}.rc-story::before{display:none}.rc-ring{background:#ffffff55!important}.rc-ring.alt{background:#1b163055!important}.rc-card{box-shadow:none!important;border:1px solid #ffffff33}';doc.head.appendChild(st)}});
    return await new Promise(r=>shot.toBlob(r,'image/png'))}finally{wrap.remove()}}
async function shareSlide(){if(!RCP)return;const el=document.getElementById('recap'),sl=el.querySelector('.rc-slide.on'),btn=el.querySelector('.rc-shot');pauseRecap(true);btn.disabled=true;btn.classList.add('busy');
  try{const b=await slideImage(sl);await giveImage(b,`Kickease recap ${RCP.D.sc.label} ${RCP.i+1}.png`)}catch(e){if(e?.name!=='AbortError')toast('Could not make the image.')}
  finally{btn.disabled=false;btn.classList.remove('busy');if(RCP)pauseRecap(false)}}
/* the phone's share sheet when it can take a picture, otherwise download it */
async function giveImage(b,name){const file=new File([b],name,{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:name.replace(/\.png$/,'')});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Image saved',{icon:IC.check})}
async function shareRecap(){const el=document.getElementById('recap'),sl=el?.querySelector('.rc-slide.on');if(!sl)return;try{await giveImage(await slideImage(sl),`Kickease recap ${RCP.D.sc.label}.png`)}catch(e){if(e?.name!=='AbortError')toast('Could not make the image.')}}

/* ----- where recaps live: a card in Progress, a one-time intro, and a "ready" nudge when a month ends ----- */
/* a new recap is highlighted in Progress for SHOW_DAYS after it's ready (until the 14th of the next month), then it moves to Past recaps */
const fresh=k=>{const sc=scopeOf(k);return ready(sc)&&unlocked(sc)&&today()<=addDays(sc.b,RECAP.SHOW_DAYS)};
function recapFresh(){const t=today(),y=ready(scopeOf(t.slice(0,4)))?t.slice(0,4):String(+t.slice(0,4)-1);return[y,latestKey()].filter(fresh)}
/* every finished recap that isn't highlighted right now, newest first */
function recapPast(){const now=recapFresh(),ok=k=>!now.includes(k)&&ready(scopeOf(k))&&unlocked(scopeOf(k));
  const keys=new Set([...Object.keys(S.rec||{}),...Object.keys(S.usage||{}),...Object.keys(S.activity||{}).map(ymOf)]);
  const months=[...keys].filter(k=>/^\d{4}-\d\d$/.test(k)&&ok(k)).sort().reverse();
  const years=[...new Set([...keys].map(k=>k.slice(0,4)))].filter(y=>/^\d{4}$/.test(y)&&ok(y)).sort().reverse();
  return{months,years}}
function recapCard(){const t=today(),cur=scopeOf(t.slice(0,7)),n=activeDays(cur).length,need=RECAP.MIN_DAYS,lk=latestKey(),past=recapPast(),np=past.months.length+past.years.length;
  const latest=recapFresh().map(k=>`<button class="rcopen latest${k.length===4?' yr':''}" data-recap="${k}"><span>Your ${esc(scopeOf(k).label)}</span><span class="rcgo">${S.recapSeen?.[k]?'':'<small>New</small>'}<i class="rcplay"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></i></span></button>`).join('');
  const building=lk!==cur.key?`<div class="rcprog"><div class="rcpt"><span>${esc(cur.label)} recap</span><b>${n>=need?'Unlocked':`${n}/${need} days`}</b></div><span class="rcbar"><i style="width:${Math.min(100,n/need*100)}%"></i></span><small>${n>=need?`Ready on ${pd(cur.b).toLocaleDateString([],{day:'numeric',month:'long'})}.`:`Use Kickease on ${need} days this month to unlock it. The more you use it, the more your recap shows.`}</small></div>`:'';
  return `<div class="rcbox"><div class="rch"><span class="rcspark">${rcIco('play')}</span><div class="grow"><b>Recaps</b><small>Your month as a story</small></div>${np?`<button class="rclink" data-rchist>Past recaps</button>`:''}</div>
    ${latest}${building}</div>`}
function recapHistory(){const {months,years}=recapPast(),ys=[...new Set([...years,...months.map(k=>k.slice(0,4))])].sort().reverse();
  SH2.open(`<h3>Past recaps</h3><div class="rchl">${ys.map(y=>`<section><span class="k2">${y}</span>${years.includes(y)?`<button class="rcopen yr" data-recap="${y}"><span>Your ${y}</span>${S.recapSeen?.[y]?'':'<i class="rcnew" aria-label="New"></i>'}</button>`:''}
    <div class="rcmg">${months.filter(k=>k.startsWith(y)).map(k=>`<button class="rcopen" data-recap="${k}"><span>${esc(scopeOf(k).label)}</span>${S.recapSeen?.[k]?'':'<i class="rcnew" aria-label="New"></i>'}</button>`).join('')}</div></section>`).join('')}</div>
    <div class="act"><span class="grow"></span><button class="ghost" id="rhX">Close</button></div>`);
  $('#rhX').onclick=()=>SH2.close()}
document.addEventListener('click',e=>{if(e.target.closest('[data-rchist]'))recapHistory()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-recap]');if(!b)return;const open=scrim.classList.contains('show');if(scrim2.classList.contains('show'))SH2.close();if(open)closeSheet();setTimeout(()=>openRecap(b.dataset.recap),open?260:0)});
function recapIntro(){if(S.recapIntro||scrim.classList.contains('show')||RCP)return;S.recapIntro=1;save();const cur=scopeOf(today().slice(0,7)),n=activeDays(cur).length;
  openSheet(`<div class="rcintro"><span class="rcspark big">${rcIco('play')}</span><h3>Your monthly recap</h3>
    <p class="sub">At the end of every month, Kickease turns what you did into a short story: your focus time, top subjects, Pomodoro or Stopwatch, best day, streaks and the features you use most.</p>
    <p class="sub">It unlocks once you've used the app on <b>${RECAP.MIN_DAYS} days</b> in a month, so keep it going and your history builds up by itself.</p>
    <div class="rcprog"><div class="rcpt"><span>${esc(cur.label)}</span><b>${Math.min(n,RECAP.MIN_DAYS)}/${RECAP.MIN_DAYS} days</b></div><span class="rcbar"><i style="width:${Math.min(100,n/RECAP.MIN_DAYS*100)}%"></i></span></div>
    <div class="act"><span class="grow"></span><button class="yb" id="rcOk">Got it</button></div></div>`);$('#rcOk').onclick=closeSheet}
/* the day a recap becomes ready (last day of the month, or 31 December for the year) and after, until it's watched */
function recapNudge(){const t=today(),y=t.slice(0,4),py=String(+y-1),lk=latestKey();S.recapSeen=S.recapSeen||{};
  for(const yk of [y,py]){const ys=scopeOf(yk);if(ready(ys)&&!S.recapSeen[yk]&&unlocked(ys)&&t<=`${+yk+1}-01-31`){toast(`Your <b>${yk}</b> recap is ready`,{icon:IC.flame,action:'Watch',onAction:()=>openRecap(yk),ms:10000});return}}
  const ls=scopeOf(lk);if(ready(ls)&&!S.recapSeen[lk]&&unlocked(ls))toast(`Your <b>${esc(ls.label)}</b> recap is ready`,{icon:IC.flame,action:'Watch',onAction:()=>openRecap(lk),ms:10000})}
setTimeout(()=>{recapNudge();if(!S.recapIntro)setTimeout(recapIntro,2500)},4200);
