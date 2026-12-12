/* ---------- progress: daily activity, streak, insights ----------
   S.activity[day] = {t: tasks done, r: routine steps done, f: focus ms}
   A day counts for the streak when the app was opened that day (o), or something was done (older days, before opening counted). */
const PROG={
  MIN_FOCUS_MS:60000,       // focus time that counts as an active day
  KEEP_DAYS:3653,           // how much daily history to keep (10 years; recaps keep a short copy, the current streak is never cut)
  RESTORE_WINDOW_DAYS:2,    // a missed day can be restored for 48 hours after it ends
  RESTORE_EVERY_DAYS:7,     // one restore per week, so the streak still means something
  WEEK_START:1};            // Monday
const AKEY={task:'t',step:'r',focus:'f',routine:'c'};/* c = whole routines finished */

function actDay(day){S.activity=S.activity||{};const a=S.activity[day]||(S.activity[day]={t:0,r:0,f:0,c:0});a.c=a.c||0;return a}
const isActive=day=>{const a=S.activity?.[day];return !!a&&(a.t>0||a.r>0||a.f>=PROG.MIN_FOCUS_MS)};
const counts=day=>!!S.activity?.[day]?.o||isActive(day)||(S.streakFix||[]).includes(day);
/* rest days: chosen weekdays (up to REST_MAX) where the streak pauses instead of breaking. They don't add to the count,
   and a change only applies from the day it's made: old gaps stay gaps, and turning a rest day off doesn't break a streak you already have */
const REST_MAX=2;
const restNow=()=>(S.rest?.hist||[]).slice(-1)[0]?.days||[];
/* breaks (vacation): a stretch of days where the streak pauses and Today stays calm.
   Up to BREAK_MAX_DAYS at a time and BREAK_YEAR_DAYS a year, planned from today on (never backwards); ending early gives the unused days back */
const BREAK_MAX_DAYS=14,BREAK_YEAR_DAYS=30;
const onBreak=day=>(S.breaks||[]).some(x=>day>=x.a&&day<=x.b);
const breakNow=()=>(S.breaks||[]).find(x=>x.b>=today());
const breakDays=(x,y)=>{let n=0;for(let d=x.a;d<=x.b;d=addDays(d,1))if(d.startsWith(y))n++;return n};
const breakLeft=y=>BREAK_YEAR_DAYS-(S.breaks||[]).reduce((s,x)=>s+breakDays(x,y),0);
function planBreak(a,b){const t=today();if(!a||!b)return 'Pick both dates.';if(a<t)return 'A break starts today or later.';if(b<a)return 'The end is before the start.';
  if(daysBetween(a,b).length>BREAK_MAX_DAYS)return `Up to ${BREAK_MAX_DAYS} days at a time.`;if(breakNow())return 'You already have a break planned.';
  for(const y of new Set([a.slice(0,4),b.slice(0,4)]))if(breakDays({a,b},y)>breakLeft(y))return `Only ${Math.max(0,breakLeft(y))} break days left in ${y}.`;
  (S.breaks=S.breaks||[]).push({a,b});save();try{renderStreak();render()}catch(e){}return ''}
function endBreak(){const x=breakNow();if(!x)return;const t=today();if(x.a>=t)S.breaks=S.breaks.filter(y=>y!==x);else x.b=addDays(t,-1);save();try{renderStreak();render()}catch(e){}}
const isRest=day=>{if(onBreak(day)||S.rest?.dates?.includes(day))return true;const h=(S.rest?.hist||[]).filter(e=>e.since<=day).pop();return !!h&&h.days.includes(pd(day).getDay())};
/* one-off rest days (just that date). A week holds at most REST_MAX rest days, weekly ones included */
const restInWeek=day=>{const a=weekStart(day);let n=0;for(let i=0;i<7;i++)if(isRest(addDays(a,i)))n++;return n};
function addRestDate(d){S.rest=S.rest||{hist:[]};const ds=S.rest.dates||(S.rest.dates=[]);if(ds.includes(d)||isRest(d))return 'Already a rest day.';if(restInWeek(d)>=REST_MAX)return `Up to ${REST_MAX} rest days a week.`;ds.push(d);ds.sort();save();try{renderStreak()}catch(e){}return ''}
function removeRestDate(d){if(!S.rest?.dates)return;S.rest.dates=S.rest.dates.filter(x=>x!==d);save();try{renderStreak()}catch(e){}}
function setRest(days){S.rest=S.rest||{hist:[]};const t=today(),h=S.rest.hist,last=h[h.length-1];if(last&&last.since===t)last.days=days;else h.push({since:t,days});save();try{renderStreak()}catch(e){}}
const keeps=day=>counts(day)||isRest(day);

/* record something done; celebrates the first thing done each day */
function logActivity(kind,amount=1,day=today()){if(kind==='task'&&amount>0)track('task');const was=isActive(day),a=actDay(day),k=AKEY[kind];a[k]=Math.max(0,(a[k]||0)+amount);
  pruneActivity();
  renderStreak()}

/* fill history once from what the app already knows (focus logs, finished tasks, today's routine checks) */
function backfillActivity(){if(S.activityV)return;S.activityV=1;
  S.logs.forEach(l=>{actDay(l.day).f+=l.end-l.start});
  S.todos.forEach(t=>{if(t.done&&t.doneAt)actDay(t.doneAt).t++});
  Object.values(S.rdone||{}).forEach(x=>{if(x?.d&&x.ids?.length)actDay(x.d).r+=x.ids.length});save()}

function streak(){const t=today();let d=keeps(t)?t:addDays(t,-1),n=0;while(keeps(d)){if(counts(d))n++;d=addDays(d,-1)}
  /* d is now the most recent missed day; can it be restored? */
  const missed=d,before=addDays(missed,-1),lastFix=(S.streakFix||[]).slice().sort().pop()||'';
  let prev=0,x=before;while(keeps(x)){if(counts(x))prev++;x=addDays(x,-1)}
  const inWindow=missed>=addDays(t,-PROG.RESTORE_WINDOW_DAYS)&&missed<t,weekly=!lastFix||lastFix<addDays(t,-PROG.RESTORE_EVERY_DAYS);
  return {n,today:counts(t),restore:inWindow&&weekly&&prev>0?{day:missed,gain:prev+1}:null}}
/* daily history older than KEEP_DAYS goes; the days of the current streak always stay,
   and each old day leaves a short copy in its month's recap (S.rec[ym].ad) */
function pruneActivity(){let start=today();if(!counts(start))start=addDays(start,-1);while(counts(addDays(start,-1)))start=addDays(start,-1);
  const cut=[addDays(today(),-PROG.KEEP_DAYS),start].sort()[0];
  Object.keys(S.activity||{}).forEach(d=>{if(d>=cut)return;const a=S.activity[d];if(counts(d)&&typeof recKeepDay==='function')recKeepDay(d,a);delete S.activity[d]})}
function longest(){const days=Object.keys(S.activity||{}).concat(S.streakFix||[]).filter(counts).sort();let best=0,run=0,last='';
  /* two active days still join up when only rest days sit between them */
  const joins=(a,b)=>{let x=addDays(a,1);while(x<b){if(!isRest(x))return false;x=addDays(x,1)}return true};
  days.forEach(d=>{if(d===last)return;run=last&&joins(last,d)?run+1:1;best=Math.max(best,run);last=d});if(best>(S.bestStreak||0)){S.bestStreak=best;save()}return S.bestStreak||best}
function restoreStreak(){const s=streak();if(!s.restore)return;S.streakFix=[...(S.streakFix||[]),s.restore.day];save();renderStreak();toast(`Streak restored · <b>${streak().n} days</b>`,{icon:IC.flame});if(scrim.classList.contains('show')&&$('#prgSheet'))openProgress()}

/* the small flame chip in every page header */
const IC_MOON='<svg class="ico" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
/* a short line for Progress: which rest days and break are set */
function restSummary(){const w=restNow(),order=[1,2,3,4,5,6,0].filter(d=>w.includes(d)).map(d=>DAYS[d]),up=(S.rest?.dates||[]).filter(d=>d>=today()).map(dLabel),b=breakNow(),parts=[];
  if(order.length)parts.push(`Rest days: ${order.join(', ')}`);if(up.length)parts.push(`Also ${up.join(', ')}`);if(b)parts.push(`Break: ${dLabel(b.a)} – ${dLabel(b.b)}`);return parts.join(' · ')}
function renderStreak(){const s=streak();document.querySelectorAll('.hact').forEach(h=>{let b=h.querySelector('[data-streak]');if(!b){b=document.createElement('button');b.className='stk';b.dataset.streak='';h.prepend(b)}
  b.classList.toggle('on',s.today);b.classList.toggle('warn',!!s.restore&&!s.today);const rest=isRest(today());b.classList.toggle('rest',rest);b.innerHTML=`${rest?IC_MOON:IC.flame}<b>${s.n}</b>`;b.setAttribute('aria-label',`${s.n}-day streak${rest?(onBreak(today())?', on a break':', rest day'):''}. Open progress`)})}
document.addEventListener('click',e=>{if(e.target.closest('[data-streak]'))openProgress()});

/* opening the app counts the day. The first open of a new day shows the streak going up (4 → 5) in a small pop-up at the top */
function markOpen(){const t=today();if(S.activity?.[t]?.o)return;const before=streak().n;actDay(t).o=1;save();const s=streak();renderStreak();
  if(s.n>before)setTimeout(()=>streakPop(before,s.n),700);
  if(s.restore)setTimeout(()=>toast(`${esc(dLabel(s.restore.day))} slipped by. Bring it back to keep your ${s.restore.gain-1}-day streak.`,{icon:IC.flame,action:'Restore',onAction:restoreStreak,ms:7000}),s.n>before?3200:900)}
/* the streak going up happens in the flame chip itself: it opens to show "days in a row", the number rolls up (4 → 5),
   the flame flickers once, then the chip closes back to its normal size */
function streakPop(from,to){const chip=[...document.querySelectorAll('[data-streak]')].find(b=>b.offsetParent);if(!chip||reduceMotion()){renderStreak();return}
  clearTimeout(chip._cel);const label=to===1&&from===0&&longest()>1?'fresh start':`day${to===1?'':'s'} in a row`;
  chip.classList.remove('open','roll');chip.classList.add('cel');
  chip.innerHTML=`${IC.flame}<span class="cn"><b class="o">${from}</b><b class="n">${to}</b></span><small class="cl">${label}</small>`;chip.setAttribute('aria-label',`${to}-day streak`);
  try{navigator.vibrate?.(12)}catch(e){}
  requestAnimationFrame(()=>chip.classList.add('open'));
  setTimeout(()=>chip.classList.add('roll'),450);
  chip._cel=setTimeout(()=>{chip.classList.remove('open');chip._cel=setTimeout(()=>{chip.classList.remove('cel','roll');renderStreak()},380)},2600)}

/* ---------- progress sheet ----------
   One view at a time: Week (bars per day), Month (calendar heatmap) or Year (GitHub-style heatmap).
   Arrows move to the previous or next week / month / year; the label shows the dates. */
const weekStart=day=>{const d=pd(day);const k=(d.getDay()-PROG.WEEK_START+7)%7;d.setDate(d.getDate()-k);return ymd(d)};
const ZERO={t:0,r:0,f:0,c:0};
const actOn=day=>S.activity?.[day]||ZERO;
/* Things done = tasks done + routine steps done (a 7-step routine counts as 7, skipped steps don't count) */
const METRICS=[['done','Things done',a=>a.t+(a.r||0),v=>String(v)],['focus','Focus time',a=>a.f,v=>v?short(v):'0m']];
const PVIEWS=[['week','Week'],['month','Month'],['year','Year']];
const HEAT_LEVELS=4;
let PM='done',PV='week',PO=0;/* metric, view, how many periods back (0 = current) */
const daysBetween=(a,b)=>{const out=[];for(let d=a;d<=b;d=addDays(d,1))out.push(d);return out};
/* "Mon, 7 Dec 2026" (with Today / Yesterday when it fits) */
const fmtLong=s=>{const d=pd(s),base=`${DAYS[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`,l=dLabel(s);return l==='Today'||l==='Yesterday'?`${l} · ${base}`:base};
const fmtD=(s,withYear)=>{const d=pd(s);return `${d.getDate()} ${MON[d.getMonth()]}${withYear?' '+d.getFullYear():''}`};
/* the days, label and "previous" name of the selected period */
function period(view,off){const t=today();
  if(view==='week'){const a=addDays(weekStart(t),7*off),b=addDays(a,6),sameM=pd(a).getMonth()===pd(b).getMonth(),sameY=pd(a).getFullYear()===pd(b).getFullYear();
    return{a,b,label:`${sameM?pd(a).getDate():fmtD(a,!sameY)} – ${fmtD(b,true)}`,prev:'Week before',cur:off?'That week':'This week'}}
  if(view==='month'){const d=pd(t);d.setDate(1);d.setMonth(d.getMonth()+off);const a=ymd(d);d.setMonth(d.getMonth()+1);d.setDate(0);
    return{a,b:ymd(d),label:`${MONL[pd(a).getMonth()]} ${pd(a).getFullYear()}`,prev:'Month before',cur:off?'That month':'This month'}}
  const y=pd(t).getFullYear()+off;return{a:`${y}-01-01`,b:`${y}-12-31`,label:String(y),prev:'Year before',cur:off?'That year':'This year'}}
const heatLvl=(v,max)=>v<=0?0:Math.max(1,Math.ceil(v/max*HEAT_LEVELS));
const cellTip=(d,v,fmt)=>`${esc(dLabel(d))}: ${fmt(v)}`;
function weekChart(days,get,fmt,t){const vals=days.map(d=>({d,v:get(actOn(d)),fut:d>t})),max=Math.max(1,...vals.map(x=>x.v));
  return `<div class="wkc" role="img" aria-label="Per day">${vals.map(x=>`<button class="wkd ${x.d===t?'td':''} ${x.fut?'fut':''}" data-day="${x.d}" title="${cellTip(x.d,x.v,fmt)}" ${x.fut?'disabled':''}><span class="wkb"><i style="height:${x.v?Math.max(4,x.v/max*100):0}%">${x.v&&!x.fut?`<span class="wkv">${fmt(x.v)}</span>`:''}</i></span><span class="wkl">${DAYS[pd(x.d).getDay()][0]}<small>${pd(x.d).getDate()}</small></span></button>`).join('')}</div>`}
function monthChart(days,get,fmt,t){const max=Math.max(1,...days.map(d=>get(actOn(d)))),lead=(pd(days[0]).getDay()-PROG.WEEK_START+7)%7;
  const hdr=[...Array(7)].map((_,i)=>DAYS[(i+PROG.WEEK_START)%7][0]);
  return `<div class="mhm" role="img" aria-label="Per day this month">${hdr.map(h=>`<span class="mhh">${h}</span>`).join('')}${'<span></span>'.repeat(lead)}${days.map(d=>{const v=get(actOn(d));return `<button class="hc l${d>t?'f':heatLvl(v,max)} ${d===t?'td':''}" data-day="${d}" title="${cellTip(d,v,fmt)}" ${d>t?'disabled':''}>${pd(d).getDate()}</button>`}).join('')}</div>`}
function yearChart(days,get,fmt,t){const max=Math.max(1,...days.map(d=>get(actOn(d)))),start=weekStart(days[0]),cols=[];
  for(let w=start;w<=days[days.length-1];w=addDays(w,7))cols.push(w);
  const yr=pd(days[0]).getFullYear(),months=cols.map((w,i)=>{const end=addDays(w,6),m=pd(end).getMonth(),first=pd(end).getDate()<=7&&pd(end).getFullYear()===yr;return first||i===0?`<span style="grid-column:${i+1}">${MON[m]}</span>`:''}).join('');
  const cells=cols.map(w=>[...Array(7)].map((_,r)=>{const d=addDays(w,r);if(d<days[0]||d>days[days.length-1])return '<span class="hc out"></span>';const v=get(actOn(d));return `<button class="hc l${d>t?'f':heatLvl(v,max)} ${d===t?'td':''}" data-day="${d}" title="${cellTip(d,v,fmt)}" aria-label="${cellTip(d,v,fmt)}" ${d>t?'disabled':''}></button>`}).join('')).map(c=>`<div class="ycol">${c}</div>`).join('');
  const rows=[...Array(7)].map((_,r)=>r%2===0?DAYS[(r+PROG.WEEK_START)%7]:'').map(l=>`<span>${l}</span>`).join('');
  return `<div class="yhm"><div class="yrows" aria-hidden="true">${rows}</div><div class="yscroll" id="yScroll"><div class="ymon" style="grid-template-columns:repeat(${cols.length},var(--hc))">${months}</div><div class="ygrid" role="img" aria-label="Per day this year">${cells}</div></div></div>`}
const legend=`<div class="hleg" aria-hidden="true">Less${[0,1,2,3,4].map(l=>`<span class="hc l${l}"></span>`).join('')}More</div>`;
function openProgress(){const s=streak(),t=today(),[,label,get,fmt]=METRICS.find(m=>m[0]===PM),P=period(PV,PO),days=daysBetween(P.a,P.b);
  const pp=period(PV,PO-1),tot=days.reduce((a,d)=>a+get(actOn(d)),0),prevTot=daysBetween(pp.a,pp.b).reduce((a,d)=>a+get(actOn(d)),0),diff=tot-prevTot;
  const chart=PV==='week'?weekChart(days,get,fmt,t):PV==='month'?monthChart(days,get,fmt,t)+legend:yearChart(days,get,fmt,t)+legend;
  const table=PV==='year'?[...Array(12)].map((_,m)=>{const md=days.filter(d=>pd(d).getMonth()===m);return [MONL[m],md.reduce((a,d)=>a+get(actOn(d)),0),md[0]>t]}):days.map(d=>[dLabel(d),get(actOn(d)),d>t]);
  openSheet(`<div id="prgSheet"><h3>Progress</h3>
  <div class="pstat"><div class="stile ${s.today?'on':''}"><span class="sfl">${IC.flame}</span><b>${s.n}</b><small>day${s.n===1?'':'s'} in a row</small></div><div class="stile"><b>${longest()}</b><small>longest streak</small></div></div>
  ${s.restore&&s.n<s.restore.gain?`<div class="rbanner"><span>${esc(dLabel(s.restore.day))} slipped by. Bring it back to keep your ${s.restore.gain-1}-day streak. One a week, within 48 hours.</span><button class="yb" id="prRestore">Restore</button></div>`:''}
  <p class="sub" style="margin:8px 0 0">${onBreak(today())?'On a break. Your streak waits for you.':isRest(today())?'Rest day. Your streak is safe.':s.n===1&&longest()>1?`Fresh start today. Your best is still ${longest()} days.`:s.today?'Today counts. Nice.':'Open the app on a day and it counts.'}</p>
  <p class="sub rsum" style="margin:2px 0 0">${restSummary()?esc(restSummary())+' · ':''}<button class="lk" id="prRest">${restSummary()?'Change':'Set rest days or a break'}</button></p>
  ${typeof recapCard==='function'?recapCard():''}
  <div class="seg pview" id="prV" style="margin-top:16px">${PVIEWS.map(([k,l])=>`<button data-v="${k}" class="${k===PV?'on':''}">${l}</button>`).join('')}</div>
  <div class="pnav"><button class="ib" id="prPrev" aria-label="Previous">${IC.chevL}</button><b>${esc(P.label)}</b><button class="ib" id="prNext" aria-label="Next" ${PO>=0?'disabled':''}>${IC.chevR}</button></div>
  <div class="pmet"><div class="seg" id="prM">${METRICS.map(([k,l])=>`<button data-m="${k}" class="${k===PM?'on':''}">${l}</button>`).join('')}</div>${PO?'<button class="lk" id="prNow">Back to now</button>':''}</div>
  ${chart}
  <div class="pday" id="prDay" aria-live="polite"><p class="note">Tap a day to see what you did.</p></div>
  <div class="pcmp"><div><small>${P.cur}</small><b>${fmt(tot)}</b></div><div><small>${pp.prev}</small><b>${fmt(prevTot)}</b></div><div><small>Change</small><b class="${diff>0?'up':diff<0?'down':''}">${diff>0?'+':diff<0?'−':''}${fmt(Math.abs(diff))}</b></div></div>
  <details class="donebox"><summary>Show as table</summary><ul class="log">${table.map(([n,v,f])=>`<li><span class="h">${esc(n)}</span><span></span><span class="d">${f?'–':fmt(v)}</span></li>`).join('')}</ul></details>
  <div class="act"><span class="grow"></span><button class="yb" id="prOk">Done</button></div></div>`);
  /* tap a day: what was done that day */
  sheet.querySelector('#prgSheet').addEventListener('click',e=>{const c=e.target.closest('[data-day]');if(!c)return;const d=c.dataset.day,a=actOn(d);
    sheet.querySelectorAll('[data-day].sel').forEach(x=>x.classList.remove('sel'));c.classList.add('sel');
    const parts=[[a.t,'task','tasks'],[a.r||0,'step','steps'],[a.c||0,'routine','routines'],[a.f?short(a.f):'0m','focus','focus']];
    $('#prDay').innerHTML=`<div class="pdh"><b>${esc(fmtLong(d))}</b>${counts(d)?`<span class="pdok">${IC.flame}Counted</span>`:''}</div>
      <ul class="pdl">${parts.map(([v,one,many])=>`<li><b>${v}</b><span>${v===1?one:many}</span></li>`).join('')}</ul>
      ${counts(d)?'':'<p class="note">Nothing here counted for the streak.</p>'}`});
  const ys=$('#yScroll');if(ys)ys.scrollLeft=ys.scrollWidth;/* show the latest weeks first */
  $('#prV').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||b.dataset.v===PV)return;PV=b.dataset.v;PO=0;openProgress()};
  $('#prM').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;PM=b.dataset.m;openProgress()};
  $('#prPrev').onclick=()=>{PO--;openProgress()};$('#prNext').onclick=()=>{if(PO<0){PO++;openProgress()}};
  const nw=$('#prNow');if(nw)nw.onclick=()=>{PO=0;openProgress()};
  const r=$('#prRestore');if(r)r.onclick=restoreStreak;
  $('#prRest').onclick=()=>{closeSheet();setTimeout(()=>{openSettings('streak');setTimeout(()=>sheet.querySelector('details[data-g=streak]')?.scrollIntoView({block:'start',behavior:'smooth'}),80)},260)};$('#prOk').onclick=()=>{PO=0;closeSheet()}}

backfillActivity();renderStreak();setTimeout(markOpen,900);
/* still open past midnight, or back to the app on a new day */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)markOpen()});setInterval(()=>{if(!document.hidden)markOpen()},60000);
