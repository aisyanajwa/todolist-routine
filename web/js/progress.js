/* ---------- progress: daily activity, streak, insights ----------
   S.activity[day] = {t: tasks done, r: routine steps done, f: focus ms}
   A day counts for the streak when something was done that day. */
const PROG={
  MIN_FOCUS_MS:60000,       // focus time that counts as an active day
  KEEP_DAYS:400,            // how much daily history to keep
  RESTORE_WINDOW_DAYS:2,    // a missed day can be restored for 48 hours after it ends
  RESTORE_EVERY_DAYS:7,     // one restore per week, so the streak still means something
  WEEK_START:1};            // Monday
const AKEY={task:'t',step:'r',focus:'f'};

function actDay(day){S.activity=S.activity||{};return S.activity[day]||(S.activity[day]={t:0,r:0,f:0})}
const isActive=day=>{const a=S.activity?.[day];return !!a&&(a.t>0||a.r>0||a.f>=PROG.MIN_FOCUS_MS)};
const counts=day=>isActive(day)||(S.streakFix||[]).includes(day);

/* record something done; celebrates the first thing done each day */
function logActivity(kind,amount=1,day=today()){const was=isActive(day),a=actDay(day),k=AKEY[kind];a[k]=Math.max(0,(a[k]||0)+amount);
  const cut=addDays(today(),-PROG.KEEP_DAYS);Object.keys(S.activity).forEach(d=>{if(d<cut)delete S.activity[d]});
  if(!was&&isActive(day)&&day===today()){S.streakDay=day;setTimeout(()=>{const n=streak().n;toast(`<b>${n}-day streak</b>${n>1?' · keep it going':' · nice start'}`,{icon:IC.flame});renderStreak()},300)}else renderStreak()}

/* fill history once from what the app already knows (focus logs, finished tasks, today's routine checks) */
function backfillActivity(){if(S.activityV)return;S.activityV=1;
  S.logs.forEach(l=>{actDay(l.day).f+=l.end-l.start});
  S.todos.forEach(t=>{if(t.done&&t.doneAt)actDay(t.doneAt).t++});
  Object.values(S.rdone||{}).forEach(x=>{if(x?.d&&x.ids?.length)actDay(x.d).r+=x.ids.length});save()}

function streak(){const t=today();let d=counts(t)?t:addDays(t,-1),n=0;while(counts(d)){n++;d=addDays(d,-1)}
  /* d is now the most recent missed day; can it be restored? */
  const missed=d,before=addDays(missed,-1),lastFix=(S.streakFix||[]).slice().sort().pop()||'';
  let prev=0,x=before;while(counts(x)){prev++;x=addDays(x,-1)}
  const inWindow=missed>=addDays(t,-PROG.RESTORE_WINDOW_DAYS)&&missed<t,weekly=!lastFix||lastFix<addDays(t,-PROG.RESTORE_EVERY_DAYS);
  return {n,today:counts(t),restore:inWindow&&weekly&&prev>0?{day:missed,gain:prev+1}:null}}
function longest(){const days=Object.keys(S.activity||{}).concat(S.streakFix||[]).filter(counts).sort();let best=0,run=0,last='';
  days.forEach(d=>{if(d===last)return;run=last&&addDays(last,1)===d?run+1:1;best=Math.max(best,run);last=d});return best}
function restoreStreak(){const s=streak();if(!s.restore)return;S.streakFix=[...(S.streakFix||[]),s.restore.day];save();renderStreak();toast(`Streak restored · <b>${streak().n} days</b>`,{icon:IC.flame});if(scrim.classList.contains('show')&&$('#prgSheet'))openProgress()}

/* the small flame chip in every page header */
function renderStreak(){const s=streak();document.querySelectorAll('.hact').forEach(h=>{let b=h.querySelector('[data-streak]');if(!b){b=document.createElement('button');b.className='stk';b.dataset.streak='';h.prepend(b)}
  b.classList.toggle('on',s.today);b.classList.toggle('warn',!!s.restore&&!s.today);b.innerHTML=`${IC.flame}<b>${s.n}</b>`;b.setAttribute('aria-label',`${s.n}-day streak${s.today?'':', nothing done yet today'}. Open progress`)})}
document.addEventListener('click',e=>{if(e.target.closest('[data-streak]'))openProgress()});

/* once a day, on the first open: a small streak note in the corner */
function dailyStreakNote(){const t=today();if(S.streakSeen===t)return;S.streakSeen=t;save();const s=streak();
  if(s.restore&&!s.today)toast(`Your ${s.restore.gain-1}-day streak broke. You can still restore it.`,{icon:IC.flame,action:'Restore',onAction:restoreStreak,ms:7000});
  else if(s.n>0)toast(`<b>${s.n}-day streak</b> · do one thing today to keep it`,{icon:IC.flame})}

/* ---------- progress sheet ---------- */
const weekStart=day=>{const d=pd(day);const k=(d.getDay()-PROG.WEEK_START+7)%7;d.setDate(d.getDate()-k);return ymd(d)};
const sumDays=(from,n,f)=>[...Array(n)].reduce((a,_,i)=>a+f(S.activity?.[addDays(from,i)]||{t:0,r:0,f:0}),0);
const METRICS=[['done','Things done',a=>a.t+a.r,v=>String(v)],['focus','Focus time',a=>a.f,v=>short(v)]];
let PM='done';
function openProgress(){const s=streak(),t=today(),ws=weekStart(t),lw=addDays(ws,-7),[key,label,get,fmt]=METRICS.find(m=>m[0]===PM);
  const vals=[...Array(7)].map((_,i)=>{const d=addDays(ws,i);return{d,v:get(S.activity?.[d]||{t:0,r:0,f:0}),fut:d>t}});const max=Math.max(1,...vals.map(x=>x.v));
  const thisW=sumDays(ws,7,get),lastW=sumDays(lw,7,get),diff=thisW-lastW;
  openSheet(`<div id="prgSheet"><h3>Progress</h3>
  <div class="pstat"><div class="stile ${s.today?'on':''}"><span class="sfl">${IC.flame}</span><b>${s.n}</b><small>day${s.n===1?'':'s'} in a row</small></div><div class="stile"><b>${longest()}</b><small>longest streak</small></div></div>
  ${s.restore&&!s.today||s.restore&&s.n<s.restore.gain?`<div class="rbanner"><span>You missed ${esc(dLabel(s.restore.day))}. Restore it to keep your ${s.restore.gain-1}-day streak. One restore a week, within 48 hours.</span><button class="yb" id="prRestore">Restore</button></div>`:''}
  <p class="sub" style="margin:8px 0 0">${s.today?'Today counts. Nice.':'Finish a task, a routine step, or a minute of focus to count today.'}</p>
  <div class="grp"><h2>This week</h2><span class="sp"></span><div class="seg" id="prM">${METRICS.map(([k,l])=>`<button data-m="${k}" class="${k===PM?'on':''}">${l}</button>`).join('')}</div></div>
  <div class="wkc" role="img" aria-label="${label} per day this week">${vals.map(x=>{const h=x.v/max*100;const dd=pd(x.d);return `<div class="wkd ${x.d===t?'td':''} ${x.fut?'fut':''}" title="${esc(dLabel(x.d))}: ${fmt(x.v)}"><span class="wkv">${x.v&&x.d===t?fmt(x.v):''}</span><span class="wkb"><i style="height:${x.v?Math.max(4,h):0}%"></i></span><span class="wkl">${DAYS[dd.getDay()][0]}</span></div>`}).join('')}</div>
  <div class="pcmp"><div><small>This week</small><b>${fmt(thisW)}</b></div><div><small>Last week</small><b>${fmt(lastW)}</b></div><div><small>Change</small><b class="${diff>0?'up':diff<0?'down':''}">${diff>0?'+':diff<0?'−':''}${fmt(Math.abs(diff))}</b></div></div>
  <details class="donebox"><summary>Show as table</summary><ul class="log">${vals.map(x=>`<li><span class="h">${esc(dLabel(x.d))}</span><span></span><span class="d">${x.fut?'–':fmt(x.v)}</span></li>`).join('')}</ul></details>
  <div class="act"><span class="grow"></span><button class="yb" id="prOk">Done</button></div></div>`);
  $('#prM').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;PM=b.dataset.m;openProgress()};
  const r=$('#prRestore');if(r)r.onclick=restoreStreak;$('#prOk').onclick=closeSheet}

backfillActivity();renderStreak();setTimeout(dailyStreakNote,1200);
