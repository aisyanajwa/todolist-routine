/* ---------- repeat (events and tasks) ----------
   An item may carry rep = {f, n, days, end, until, count}:
     f      'day' | 'week' | 'month' | 'year'
     n      every n days/weeks/...
     days   weekly only: weekdays, 0 = Sun … 6 = Sat. Empty means the weekday of the item's date
     end    'never' | 'on' | 'after'; until = last date, count = number of times
   No rep (or null) means it does not repeat. Its date is the first time it happens.
   skip = list of dates removed from a series ("delete only this one"). */
const REP_UNITS=[['day','day','days'],['week','week','weeks'],['month','month','months'],['year','year','years']];
const REP_MAX_N=99, REP_MAX_COUNT=999;
const DAYS_LONG=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const WEEK_ORDER=[1,2,3,4,5,6,0];/* week starts on Monday */
const dayN=s=>Math.round(pd(s)/864e5);/* whole days, safe across DST */
const repDays=(rep,date)=>rep.days&&rep.days.length?rep.days:[pd(date).getDay()];
const monthsBetween=(a,b)=>{const x=pd(a),y=pd(b);return (y.getFullYear()-x.getFullYear())*12+y.getMonth()-x.getMonth()};
/* the 1-based number of the occurrence that falls on day (day must match the pattern) */
function repIndex(rep,date,day){const n=rep.n||1;
  if(rep.f==='day')return (dayN(day)-dayN(date))/n+1;
  if(rep.f==='month')return Math.floor(monthsBetween(date,day)/n)+1;
  if(rep.f==='year')return Math.floor(monthsBetween(date,day)/12/n)+1;
  const ds=repDays(rep,date).map(d=>(d+6)%7).sort((a,b)=>a-b),w0=(pd(date).getDay()+6)%7,w1=(pd(day).getDay()+6)%7;
  const periods=(dayN(monday(day))-dayN(monday(date)))/7/n;
  return periods*ds.length-ds.filter(d=>d<w0).length+ds.filter(d=>d<=w1).length}
function occursOn(x,day){if(!x.date||day<x.date)return false;if(day===x.date)return !(x.skip||[]).includes(day);const r=x.rep;if(!r)return false;
  if(r.end==='on'&&r.until&&day>r.until)return false;if((x.skip||[]).includes(day))return false;
  const n=r.n||1,a=pd(x.date),b=pd(day);let ok=false;
  if(r.f==='day')ok=(dayN(day)-dayN(x.date))%n===0;
  else if(r.f==='week')ok=repDays(r,x.date).includes(b.getDay())&&((dayN(monday(day))-dayN(monday(x.date)))/7)%n===0;
  else if(r.f==='month')ok=b.getDate()===a.getDate()&&monthsBetween(x.date,day)%n===0;/* no 31st in a short month, like Google */
  else if(r.f==='year')ok=b.getDate()===a.getDate()&&b.getMonth()===a.getMonth()&&(b.getFullYear()-a.getFullYear())%n===0;
  if(ok&&r.end==='after'&&r.count)ok=repIndex(r,x.date,day)<=r.count;
  return ok}
/* next date after `from` that the item happens on, or '' when the series is over */
function nextOcc(x,from){if(!x.rep)return'';const limit=x.rep.f==='year'?366*(x.rep.n||1)*4+1:x.rep.f==='month'?31*12*(x.rep.n||1)+1:400;
  for(let i=1,d=addDays(from,1);i<=limit;i++,d=addDays(d,1))if(occursOn(x,d))return d;return''}
function repLabel(rep,date){if(!rep)return'Does not repeat';const n=rep.n||1,d=pd(date||today()),u=REP_UNITS.find(z=>z[0]===rep.f);
  let s=n===1?`Every ${u[1]}`:`Every ${n} ${u[2]}`;
  if(rep.f==='week'){const ds=repDays(rep,date);const wk=[1,2,3,4,5];
    if(n===1&&ds.length===5&&wk.every(x=>ds.includes(x)))s='Every weekday (Mon to Fri)';
    else if(ds.length===7)s=n===1?'Every day of the week':s+' on every day';
    else s+=' on '+WEEK_ORDER.filter(x=>ds.includes(x)).map(x=>ds.length>2?DAYS[x]:DAYS_LONG[x]).join(', ')}
  if(rep.f==='month')s+=` on day ${d.getDate()}`;
  if(rep.f==='year')s+=` on ${d.getDate()} ${MON[d.getMonth()]}`;
  if(rep.end==='on'&&rep.until)s+=`, until ${pd(rep.until).getDate()} ${MON[pd(rep.until).getMonth()]} ${pd(rep.until).getFullYear()}`;
  if(rep.end==='after'&&rep.count)s+=`, ${rep.count} time${rep.count>1?'s':''}`;
  return s}
/* RRULE for Google Calendar */
function repRule(rep,date){if(!rep)return null;const BY=['SU','MO','TU','WE','TH','FR','SA'];
  let r=`RRULE:FREQ=${{day:'DAILY',week:'WEEKLY',month:'MONTHLY',year:'YEARLY'}[rep.f]};INTERVAL=${rep.n||1}`;
  if(rep.f==='week')r+=';BYDAY='+repDays(rep,date).map(d=>BY[d]).join(',');
  if(rep.end==='on'&&rep.until)r+=';UNTIL='+rep.until.replace(/-/g,'');
  if(rep.end==='after'&&rep.count)r+=';COUNT='+rep.count;
  return [r]}

/* the "Repeat" field: a button showing the current choice, opening a picker */
const repField=(rep,date)=>`<div class="fld">Repeat<button type="button" class="selb" id="repBtn"><span>${IC.repeat}${esc(repLabel(rep,date))}</span>${IC.chevR}</button></div>`;
function bindRep(d,getDate){const btn=$('#repBtn');if(!btn)return;
  const paint=()=>{btn.querySelector('span').innerHTML=IC.repeat+esc(repLabel(d.rep,getDate()))};
  btn.onclick=()=>pickRep(d.rep,getDate(),rep=>{d.rep=rep;paint()});
  return paint}
function pickRep(cur,date,cb){const dt=pd(date),wd=dt.getDay();
  const presets=[['none',null],['day',{f:'day',n:1}],['week',{f:'week',n:1,days:[]}],['month',{f:'month',n:1}],['year',{f:'year',n:1}],['wk',{f:'week',n:1,days:[1,2,3,4,5]}]];
  const same=(a,b)=>!a&&!b||a&&b&&a.f===b.f&&(a.n||1)===(b.n||1)&&(a.end||'never')==='never'&&!b.end&&String(repDays(a,date).slice().sort())===String(repDays(b,date).slice().sort());
  const isPreset=presets.some(([,p])=>same(cur,p));
  SH2.open(`<h3>Repeat</h3><div class="ropts">${presets.map(([k,p])=>`<button class="ropt ${same(cur,p)?'on':''}" data-rp="${k}">${esc(repLabel(p,date))}</button>`).join('')}
    <button class="ropt ${cur&&!isPreset?'on':''}" data-rp="custom">${cur&&!isPreset?esc(repLabel(cur,date)):'Custom…'}</button></div>`);
  $('#sheet2').querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>{const k=b.dataset.rp;if(k==='custom')return customRep(cur,date,cb);const p=presets.find(z=>z[0]===k)[1];cb(p&&JSON.parse(JSON.stringify(p)));SH2.close()})}
function customRep(cur,date,cb){const wd=pd(date).getDay();
  const r=cur?JSON.parse(JSON.stringify(cur)):{f:'week',n:1,days:[]};if(r.f==='week'&&!(r.days||[]).length)r.days=[wd];r.end=r.end||'never';
  const draw=()=>{SH2.open(`<h3>Custom repeat</h3>
    <div class="fld">Every<div class="rnum"><input id="rN" type="number" inputmode="numeric" min="1" max="${REP_MAX_N}" value="${r.n||1}" aria-label="How many"><select id="rF" aria-label="Unit">${REP_UNITS.map(([k,a,b])=>`<option value="${k}" ${r.f===k?'selected':''}>${(r.n||1)===1?a:b}</option>`).join('')}</select></div></div>
    ${r.f==='week'?`<div class="fld">On<div class="rdays">${WEEK_ORDER.map(x=>`<button type="button" class="${r.days.includes(x)?'on':''}" data-wd="${x}" aria-label="${DAYS_LONG[x]}" aria-pressed="${r.days.includes(x)}">${DAYS[x][0]}</button>`).join('')}</div></div>`:''}
    <div class="fld">Ends<div class="rends">
      <label class="rend"><input type="radio" name="rE" value="never" ${r.end==='never'?'checked':''}><span>Never</span></label>
      <label class="rend"><input type="radio" name="rE" value="on" ${r.end==='on'?'checked':''}><span>On</span><input id="rUntil" type="date" value="${esc(r.until||addDays(date,30))}" ${r.end==='on'?'':'disabled'}></label>
      <label class="rend"><input type="radio" name="rE" value="after" ${r.end==='after'?'checked':''}><span>After</span><span class="rcount"><input id="rCount" type="number" inputmode="numeric" min="1" max="${REP_MAX_COUNT}" value="${r.count||10}" ${r.end==='after'?'':'disabled'}><small>times</small></span></label>
    </div></div>
    <p class="sub" id="rSum"></p>
    <div class="act"><span class="grow"></span><button class="ghost" id="rNo">Back</button><button class="yb" id="rOk">Done</button></div>`);
    const S2=$('#sheet2'),sum=()=>$('#rSum').textContent=repLabel(r,date);sum();
    $('#rN').oninput=e=>{r.n=Math.max(1,Math.min(REP_MAX_N,+e.target.value||1));[...$('#rF').options].forEach(o=>{const u=REP_UNITS.find(z=>z[0]===o.value);o.textContent=r.n===1?u[1]:u[2]});sum()};
    $('#rF').onchange=e=>{r.f=e.target.value;if(r.f==='week'&&!(r.days||[]).length)r.days=[wd];draw()};
    S2.querySelectorAll('[data-wd]').forEach(b=>b.onclick=()=>{const x=+b.dataset.wd;if(r.days.includes(x)){if(r.days.length>1)r.days=r.days.filter(y=>y!==x)}else r.days.push(x);
      S2.querySelectorAll('[data-wd]').forEach(z=>{const on=r.days.includes(+z.dataset.wd);z.classList.toggle('on',on);z.setAttribute('aria-pressed',on)});sum()});
    S2.querySelectorAll('[name=rE]').forEach(i=>i.onchange=()=>{r.end=i.value;$('#rUntil').disabled=r.end!=='on';$('#rCount').disabled=r.end!=='after';sum()});
    $('#rUntil').onchange=e=>{r.until=e.target.value;sum()};$('#rCount').oninput=e=>{r.count=Math.max(1,Math.min(REP_MAX_COUNT,+e.target.value||1));sum()};
    $('#rNo').onclick=()=>pickRep(cur,date,cb);
    $('#rOk').onclick=()=>{if(r.end==='on'){r.until=$('#rUntil').value||addDays(date,30);if(r.until<date)r.until=date}else delete r.until;if(r.end==='after')r.count=+$('#rCount').value||1;else delete r.count;if(r.end==='never')delete r.end;
      if(r.f!=='week')delete r.days;cb(r);SH2.close()}};
  draw()}

/* ticking a repeating task moves it to its next date instead of closing it */
function rollTask(x){const from=x.date,next=nextOcc(x,from);logActivity('task',1);chime(990);
  if(!next){x.done=true;x.doneAt=today();return false}
  x.date=next;toast(`Done. Next: ${dLabel(next)}`,{icon:IC.repeat});return true}
