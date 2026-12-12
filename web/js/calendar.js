/* ---------- calendar ---------- */
const monday=s=>{const d=pd(s);const k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return ymd(d)};
const H=48;
function itemsOn(day){const out=[],gids=new Set([...S.events,...S.todos].map(x=>x.gid).filter(Boolean));
  S.events.filter(e=>occursOn(e,day)).forEach(e=>out.push({k:'ev',id:e.rep?e.id+'~'+day:e.id,rep:!!e.rep,title:e.title,allDay:e.allDay,start:e.allDay?0:toMin(e.start),end:e.allDay?0:toMin(e.end),color:e.color||'#3b74f0'}));
  S.todos.filter(t=>liveT(t)&&(t.date===day||t.rep&&!t.done&&occursOn(t,day))).forEach(t=>{const c=cat(t.cat).color;if(t.time){const s=toMin(t.time);out.push({k:'task',id:t.id,title:t.title,start:s,end:Math.min(1440,s+(t.dur||30)),color:c,done:t.done})}else out.push({k:'task',id:t.id,title:t.title,allDay:true,color:c,done:t.done})});
  S.routines.filter(r=>r.time&&routineOn(r,day)).forEach(r=>{const s=toMin(r.time);out.push({k:'rt',id:r.id,title:r.name,start:s,end:Math.min(1440,s+Math.max(15,Math.ceil(rTotal(r)/60))),color:'var(--y)'})});
  S.acts.filter(a=>a.time&&routineOn(a,day)).forEach(a=>{const s=toMin(a.time);out.push({k:'act',id:a.id,title:a.name,start:s,end:Math.min(1440,s+Math.max(15,Math.ceil(a.sec/60))),color:'var(--y)'})});
  if(S.showFocus)S.logs.filter(l=>l.day===day).forEach(l=>{const s=new Date(l.start),e=new Date(l.end);const st=s.getHours()*60+s.getMinutes();out.push({k:'fx',id:l.id,title:l.title,sub:l.subj,start:st,end:Math.max(st+10,ymd(e)===day?e.getHours()*60+e.getMinutes():1440),color:l.color})});
  gEvents.forEach(g=>{if(gids.has(g.gid)||g.base&&gids.has(g.base))return;if(g.allDay){if(g.date<=day&&day<(g.endDate||addDays(g.date,1)))out.push({k:'g',id:g.gid,title:g.title,allDay:true,color:'#7986cb'})}else if(g.date===day)out.push({k:'g',id:g.gid,title:g.title,start:g.start,end:g.end,color:'#7986cb'})});
  return out}
function lanes(items){items.sort((a,b)=>a.start-b.start||b.end-a.end);let cl=[],ln=[],cEnd=-1;const flush=()=>{cl.forEach(it=>it.n=ln.length);cl=[];ln=[];cEnd=-1};
  for(const it of items){if(cl.length&&it.start>=cEnd)flush();let l=ln.findIndex(e=>e<=it.start);if(l<0){l=ln.length;ln.push(it.end)}else ln[l]=it.end;it.lane=l;cl.push(it);cEnd=Math.max(cEnd,it.end)}flush();return items}
const mergeFx=arr=>{const g=[];arr.sort((a,b)=>a.start-b.start).forEach(i=>{const last=g[g.length-1];if(last&&i.start<=last.end+15){last.end=Math.max(last.end,i.end);last.items.push(i)}else g.push({start:i.start,end:i.end,items:[i]})});g.forEach(x=>x.total=x.items.reduce((a,i)=>a+(i.end-i.start)*60000,0));return g};

function calFit(){const g=$('#cgx');if(!g)return;const z=+(S.ui?.size||0.9),r=g.getBoundingClientRect(),nav=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navh'))||0;g.style.height=Math.max(260,(innerHeight-nav-r.top)/z)+'px';const n=+g.dataset.n||7,tc=innerWidth<600?40:52;if(g.clientWidth>0)g.style.setProperty('--dw',Math.max(36,(g.clientWidth-tc)/n)+'px')}
function stickyTops(){const t=$('.ctop');if(!t)return;const rb=document.body.classList.contains('rb')?$('#runbar').offsetHeight:0;const r=document.documentElement;r.style.setProperty('--rbh',rb+'px');r.style.setProperty('--tbh',(rb+t.offsetHeight)+'px');calFit()}
window.addEventListener('resize',()=>{stickyTops();if(S.tab==='calendar'&&!['month','list'].includes(S.calView)){clearTimeout(window.__rz);window.__rz=setTimeout(renderCal,150)}});
let calScrolled='',calTouchAt=0,calScrollAt=0,calNow=true;
function renderCal(){stickyTops();requestAnimationFrame(stickyTops);const v=S.calView,sel=S.calSel||today();
  document.querySelectorAll('#calView button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  setCalTitle();$('#cTodayN').textContent=new Date().getDate();
  renderPick();
  renderGStatus();$('#cFx').classList.toggle('on',!!S.showFocus);$('#cFx').setAttribute('aria-pressed',!!S.showFocus);$('#cFx').title=S.showFocus?'Hide focus log':'Show focus log';
  if(v==='month')return renderMonth(sel);if(v==='list')return renderList(sel);
  renderGrid(v,sel)}
let calAnchor=null,calJump=true,cgxT=null;
/* calendar scroll helpers based on real positions on screen (safe with CSS zoom) */
function calPerVp(g){const c=g.querySelector('.col');if(!c)return 1;const snap=g.style.scrollSnapType;g.style.scrollSnapType='none';const sl=g.scrollLeft,a=c.getBoundingClientRect().left;g.scrollLeft=sl+40;let moved=a-c.getBoundingClientRect().left,d=40;if(Math.abs(moved)<1){g.scrollLeft=sl-40;moved=c.getBoundingClientRect().left-a}g.scrollLeft=sl;g.style.scrollSnapType=snap;return Math.abs(moved)>=1?d/moved:1}
function calBase(g){const tl=g.querySelector('.tl'),gr=g.getBoundingClientRect();return gr.left+(tl?tl.getBoundingClientRect().width:0)}
function calFirstCol(g){const cols=g.querySelectorAll('.col'),b=calBase(g);let best=0,bd=1e9;cols.forEach((c,i)=>{const d=Math.abs(c.getBoundingClientRect().left-b);if(d<bd){bd=d;best=i}});return best}
function calFloatCol(g){const cols=g.querySelectorAll('.col'),b=calBase(g);if(!cols.length)return 0;const w=cols[0].getBoundingClientRect().width||1;return (b-cols[0].getBoundingClientRect().left)/w}
function calColOff(g,i){const c=g.querySelectorAll('.col')[i];return c?Math.abs(c.getBoundingClientRect().left-calBase(g)):0}
function calGoCol(g,i,smooth){const c=g.querySelectorAll('.col')[i];if(!c)return;const pv=g._pv||calPerVp(g);const left=g.scrollLeft+(c.getBoundingClientRect().left-calBase(g))*pv;if(smooth)g.scrollTo({left,behavior:'smooth'});else{const sn=g.style.scrollSnapType;g.style.scrollSnapType='none';g.scrollLeft=left;void g.offsetWidth;g.style.scrollSnapType=sn}}
function renderGrid(v,sel){const n=v==='day'?1:v==='3day'?3:7,body=$('#calBody'),t=today(),D=63;
  const tc=innerWidth<600?40:52,W=(body.clientWidth||600)+(isDesk()?0:32),dw=Math.max(36,(W-tc)/n);
  const old=$('#cgx'),keep=!!(old&&calAnchor&&+old.dataset.n===n&&!calJump);
  const prevTop=old?old.scrollTop:0,prevLeft=old?old.scrollLeft:0;
  const target=v==='week'&&calJump?monday(sel):sel;
  let R0=calAnchor;const off=R0?Math.round((pd(target)-pd(R0))/864e5):-1;
  if(!keep||off<7||off>D-n-7){R0=addDays(target,-21);calAnchor=R0}
  const days=[...Array(D)].map((_,k)=>addDays(R0,k)),per=days.map(day=>itemsOn(day));
  const nowM=new Date().getHours()*60+new Date().getMinutes();
  const anyAll=per.some(p=>p.some(i=>i.allDay));
  let html=`<div class="cx-c"></div>`+days.map(day=>{const dd=pd(day);return `<button class="cx-h ${day===t?'td':''}" data-goday="${day}">${DAYS[dd.getDay()]}<b>${dd.getDate()}</b></button>`}).join('');
  if(anyAll)html+=`<div class="cx-al">All day</div>`+per.map(p=>`<div class="cx-a">${p.filter(i=>i.allDay).map(i=>`<button class="chipa ${i.done?'dn':''}" style="--c:${esc(i.color)}" data-open="${i.k}|${esc(i.id)}">${esc(i.title)}</button>`).join('')}</div>`).join('');
  html+=`<div class="tl">${[...Array(23)].map((_,h)=>`<span style="top:${(h+1)*H}px">${pad(h+1)}:00</span>`).join('')}</div>`;
  html+=days.map((day,k)=>{const strips=mergeFx(per[k].filter(i=>i.k==='fx'));const its=lanes([...per[k].filter(i=>!i.allDay&&i.k!=='fx'),...strips.map((g,j)=>({k:'fxg',id:`${day}|${j}`,g,start:g.start,end:g.end,title:'Focus · '+short(g.total),color:g.items[0].color}))]);
    return `<div class="col ${day===t?'td':''}" data-day="${day}">${its.map(i=>{const top=i.start/60*H,h=Math.max(18,(i.end-i.start)/60*H-2),nn=i.n,side='rt2';
      if(i.k==='fxg'){const g=i.g;return `<button class="blk fx ${side}" style="--c:${esc(i.color)};top:${top}px;height:${h}px;left:calc(100% * ${i.lane} / ${nn} + 1px);width:calc(100% / ${nn} - 3px)" data-fx="${esc(i.id)}"><b>${esc(i.title)}</b>${h>34?`<span>${fromMin(g.start)}–${fromMin(g.end)}</span>`:''}<span class="tip"><b>Focus · ${short(g.total)}</b>${fromMin(g.start)}–${fromMin(g.end)}<br>${g.items.map(x=>`${esc(x.sub)} · ${esc(x.title)} <span style="opacity:.7">${short((x.end-x.start)*60000)}</span>`).join('<br>')}</span></button>`}
      return `<button class="blk ${i.k==='rt'||i.k==='act'?'rt':''} ${i.done?'dn':''}" style="--c:${esc(i.color)};top:${top}px;height:${h}px;left:calc(100% * ${i.lane} / ${nn} + 1px);width:calc(100% / ${nn} - 3px)" data-open="${i.k}|${esc(i.id)}"><b>${esc(i.title)}</b>${h>34?`<span>${fromMin(i.start)}–${fromMin(i.end%1440===0&&i.end?1440:i.end).replace('24:00','00:00')}${i.sub?' · '+esc(i.sub):''}</span>`:''}</button>`}).join('')}${day===t?`<div class="nowl" style="top:${nowM/60*H}px"></div>`:''}</div>`}).join('');
  body.innerHTML=`<div class="cgx" id="cgx" data-n="${n}" style="--tc:${tc}px;--dw:${dw}px;--D:${D}"><div class="cgg">${html}</div></div>`;
  const g=$('#cgx');
  calFit();
  const idx=Math.round((pd(v==='week'&&calJump?monday(sel):sel)-pd(R0))/864e5);
  // measure how scroll units relate to screen pixels (CSS zoom can make them differ)
  const pv=calPerVp(g);g._pv=pv;
  const keepPos=keep&&R0===calAnchor&&old&&off>=7&&off<=D-n-7;
  if(keepPos){g.scrollLeft=prevLeft;g.scrollTop=prevTop}
  else{calGoCol(g,idx,false);g.scrollTop=prevTop}
  if(calNow){const nl=g.querySelector('.nowl');if(nl){const gr=g.getBoundingClientRect();g.scrollTop=Math.max(0,g.scrollTop+(nl.getBoundingClientRect().top-(gr.top+gr.height/3))*pv)}}
  calNow=false;calJump=false;
  let touching=false;const coarse=matchMedia('(pointer:coarse)').matches;
  if(coarse){g.style.scrollSnapType='none';g.style.touchAction='pan-y';let d=null;
    g.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;d={x:e.clientX,sl:g.scrollLeft,lx:e.clientX,lt:performance.now(),v:0,on:false}});
    g.addEventListener('pointermove',e=>{if(!d||document.body.classList.contains('csel-on'))return;const dx=e.clientX-d.x;if(!d.on){if(Math.abs(dx)<8)return;d.on=true;d.x=e.clientX;d.sl=g.scrollLeft}
      g.scrollLeft=d.sl-(e.clientX-d.x)*(g._pv||1);const now=performance.now(),dt=Math.max(8,now-d.lt);d.v=d.v*0.4+((e.clientX-d.lx)/dt)*0.6;d.lx=e.clientX;d.lt=now});
    const up=()=>{if(!d)return;const dd=d;d=null;if(!dd.on||document.body.classList.contains('csel-on'))return;
      const c=g.querySelector('.col'),w=c?c.getBoundingClientRect().width:100,f=calFloatCol(g);let target=Math.round(f-dd.v*220/w);
      const now=calFirstCol(g);target=Math.max(now-n,Math.min(now+n,target));calGoCol(g,Math.max(0,target),true)};
    g.addEventListener('pointerup',up);g.addEventListener('pointercancel',()=>{d=null})}
g.addEventListener('touchstart',()=>{touching=true;calTouchAt=Date.now()},{passive:true});g.addEventListener('touchend',()=>{touching=false;calTouchAt=Date.now()},{passive:true});
  let lastSL=g.scrollLeft;
  g.addEventListener('scroll',()=>{if(Math.abs(g.scrollLeft-lastSL)<1)return;lastSL=g.scrollLeft;calScrollAt=Date.now();clearTimeout(cgxT);cgxT=setTimeout(()=>{if(touching)return;const i2=calFirstCol(g);if(!calTouchAt&&!coarse&&calColOff(g,i2)>4){calGoCol(g,i2,true);lastSL=g.scrollLeft;return}const first=addDays(R0,i2);if(first!==S.calSel){S.calSel=first;save();setCalTitle();renderPick()}if(i2<7||i2>D-n-7){renderCal();gPullSoon()}},140)},{passive:true});
}
function setCalTitle(){const d=pd(S.calSel||today());$('#calTitle').textContent=`${(innerWidth<600?MON:MONL)[d.getMonth()]} ${d.getFullYear()}`}
function renderMonth(sel){const f=pd(sel);f.setDate(1);const s=monday(ymd(f)),m=f.getMonth(),t=today();
  const cells=[...Array(42)].map((_,k)=>{const day=addDays(s,k),dd=pd(day),its=itemsOn(day).filter(i=>i.k!=='rt'&&i.k!=='act'&&i.k!=='fx').sort((a,b)=>(a.allDay?-1:a.start)-(b.allDay?-1:b.start));
    return `<div class="cell ${dd.getMonth()!==m?'out':''} ${day===t?'td':''}" data-goday="${day}"><span class="n">${dd.getDate()}</span>${its.slice(0,3).map(i=>`<button class="chipa ${i.done?'dn':''}" style="--c:${esc(i.color)}" data-open="${i.k}|${esc(i.id)}">${i.allDay?'':fromMin(i.start)+' '}${esc(i.title)}</button>`).join('')}${its.length>3?`<span class="more2">+${its.length-3} more</span>`:''}</div>`}).join('');
  $('#calBody').innerHTML=`<div class="mg">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="h">${x}</div>`).join('')}${cells}</div>`}
function renderList(sel){const days=[...Array(14)].map((_,k)=>addDays(sel,k));
  const h=days.map(day=>{const its=itemsOn(day).sort((a,b)=>(a.allDay?-1:a.start)-(b.allDay?-1:b.start));if(!its.length)return'';
    return `<div class="ldh">${dLabel(day)}</div><ul class="agenda">${its.map(i=>`<li><span class="h">${i.allDay?'':fromMin(i.start)}</span><button class="ev" style="--c:${esc(i.color)}" data-open="${i.k}|${esc(i.id)}"><div class="tt" style="${i.done?'text-decoration:line-through;color:var(--mut)':''}">${esc(i.title)}</div><div class="tm">${{ev:'Event',task:'Task',rt:'Routine',act:'Activity',fx:'Focus',g:'Google Calendar'}[i.k]}${i.allDay?' · all day':` · ${fromMin(i.start)}–${fromMin(i.end)}`}</div></button></li>`).join('')}</ul>`}).join('');
  $('#calBody').innerHTML=h||'<div class="empty">Nothing in the next two weeks.</div>'}
$('#calView').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;calJump=true;S.calView=b.dataset.v;save();renderCal();gPullSoon()};
const step=k=>{const v=S.calView,sel=S.calSel||today();if(v==='month'){const d=pd(sel);d.setDate(1);d.setMonth(d.getMonth()+k);S.calSel=ymd(d)}else S.calSel=addDays(sel,k*({day:1,'3day':3,week:7,list:14}[v]));save();renderCal();gPullSoon()};
$('#cFx').onclick=()=>{S.showFocus=!S.showFocus;save();renderCal();toast(S.showFocus?'Focus sessions now show on the calendar as thin coloured bars.':'Focus sessions hidden from the calendar.',{icon:IC.timer})};
$('#cToday').onclick=()=>{calJump=true;calNow=true;S.calSel=today();calScrolled='';save();renderCal();renderPick();gPullSoon()};
/* month picker + swipe */
function renderPick(){const el=$('#mPick');if(el.hidden)return;const sel=S.calSel||today(),t=today(),d=pd(sel),m=d.getMonth(),f=new Date(d.getFullYear(),m,1),s=monday(ymd(f));
  const cells=[...Array(42)].map((_,k)=>{const day=addDays(s,k),dd=pd(day);const its=itemsOn(day).filter(i=>i.k!=='rt'&&i.k!=='act'&&i.k!=='fx').slice(0,3);
    return `<button data-pday="${day}" class="${dd.getMonth()!==m?'out':''} ${day===t?'td':''} ${day===sel?'sel':''}"><span>${dd.getDate()}</span><i>${its.map(i=>`<b style="--c:${esc(i.color)}"></b>`).join('')}</i></button>`}).join('');
  const chips=[];for(let k=-3;k<=9;k++){const x=new Date(d.getFullYear(),m+k,1);if(x.getMonth()===0&&k!==-3)chips.push(`<span class="yr">${x.getFullYear()}</span>`);chips.push(`<button data-pm="${ymd(x)}" class="${k===0?'on':''}">${MON[x.getMonth()]}</button>`)}
  el.innerHTML=`<div class="mp-grid">${['M','T','W','T','F','S','S'].map(x=>`<div class="h">${x}</div>`).join('')}${cells}</div><div class="mchips">${chips.join('')}</div>`;
  const on=el.querySelector('.mchips .on');if(on)on.scrollIntoView({inline:'center',block:'nearest'})}
$('#calTitleBtn').onclick=()=>{const el=$('#mPick');el.hidden=!el.hidden;$('#calTitleBtn').setAttribute('aria-expanded',!el.hidden);renderPick();stickyTops()};
$('#mPick').onclick=e=>{const dd=e.target.closest('[data-pday]'),pm=e.target.closest('[data-pm]');
  if(dd){calJump=true;S.calSel=dd.dataset.pday;$('#mPick').hidden=true;$('#calTitleBtn').setAttribute('aria-expanded','false');save();renderCal();gPullSoon();stickyTops()}
  if(pm){const a=pd(pm.dataset.pm),cur=pd(S.calSel||today());a.setDate(Math.min(cur.getDate(),new Date(a.getFullYear(),a.getMonth()+1,0).getDate()));calJump=true;S.calSel=ymd(a);save();renderCal();renderPick();gPullSoon()}};
{const cb=$('#calBody');let sw=null,swSup=false,wAcc=0,wLock=0;
  const slide=dir=>{cb.style.transition='transform .15s,opacity .15s';cb.style.transform=`translateX(${dir*-60}px)`;cb.style.opacity='0';
    setTimeout(()=>{step(dir);cb.style.transition='none';cb.style.transform=`translateX(${dir*60}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>{cb.style.transition='transform .18s,opacity .18s';cb.style.transform='';cb.style.opacity=''}))},140)};
  cb.addEventListener('pointerdown',e=>{if(e.button>0||S.calView!=='month')return;sw={x:e.clientX,y:e.clientY,on:false}});
  window.addEventListener('pointermove',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
    if(!sw.on){if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.4)sw.on=true;else if(Math.abs(dy)>14){sw=null;return}else return}
    cb.style.transition='none';cb.style.transform=`translateX(${dx*.5}px)`;cb.style.opacity=String(1-Math.min(.5,Math.abs(dx)/700))});
  const end=e=>{if(!sw)return;const on=sw.on,dx=(e.clientX??sw.x)-sw.x;sw=null;if(!on)return;swSup=true;setTimeout(()=>swSup=false,60);
    if(Math.abs(dx)>70)slide(dx<0?1:-1);else{cb.style.transition='transform .15s,opacity .15s';cb.style.transform='';cb.style.opacity=''}};
  window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  cb.addEventListener('click',e=>{if(swSup){e.stopPropagation();e.preventDefault()}},true);
  cb.addEventListener('wheel',e=>{if(S.calView!=='month'||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();if(Date.now()<wLock)return;wAcc+=e.deltaX;if(Math.abs(wAcc)>90){slide(wAcc>0?1:-1);wAcc=0;wLock=Date.now()+450}},{passive:false});
  document.addEventListener('keydown',e=>{if(S.tab!=='calendar'||scrim.classList.contains('show')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;const g=$('#cgx');if(S.calView!=='month'&&S.calView!=='list'&&g){const i0=calFirstCol(g);if(e.key==='ArrowLeft')calGoCol(g,Math.max(0,i0-1),true);if(e.key==='ArrowRight')calGoCol(g,i0+1,true);if(0)g.scrollBy({left:0,behavior:'smooth'});return}if(e.key==='ArrowLeft')slide(-1);if(e.key==='ArrowRight')slide(1)})}

/* hold an empty slot, then drag to pick start and end (like Google Calendar) */
{const cb=$('#calBody');let hs=null;const Z=()=>+(S.ui?.size||0.9);
  const minAt=(col,y)=>Math.max(0,Math.min(1440,Math.round((y-col.getBoundingClientRect().top)/Z()/H*4)*15));
  const draw=()=>{const{col,a,b}=hs;hs._s=Math.min(a,b);hs._e=Math.max(a,b);let el=col.querySelector('.csel');if(!el){el=document.createElement('div');el.className='csel';col.appendChild(el)}const s=Math.min(a,b),e=Math.max(a,b);el.style.top=s/60*H+'px';el.style.height=Math.max(12,(e-s)/60*H)+'px';el.textContent=`${fromMin(s)} – ${fromMin(e%1440===0&&e?1439:e).replace('23:59','24:00')}`};
  cb.addEventListener('pointerdown',e=>{if(e.button>0||S.calView==='month'||S.calView==='list')return;const col=e.target.closest('.col');if(!col||e.target.closest('[data-open],[data-fx]'))return;
    const y=e.clientY,x=e.clientX,start=minAt(col,y);hs={col,a:Math.floor(start/30)*30,b:0,armed:false,y,x,id:e.pointerId,t:setTimeout(()=>{if(!hs)return;hs.armed=true;hs.b=Math.min(1440,hs.a+60);draw();try{navigator.vibrate?.(12)}catch(x){}document.body.classList.add('csel-on')},380)}});
  window.addEventListener('pointermove',e=>{if(!hs||e.pointerId!==hs.id)return;if(!hs.armed){if(Math.hypot(e.clientX-hs.x,e.clientY-hs.y)>8){clearTimeout(hs.t);hs=null}return}
    e.preventDefault();const m=minAt(hs.col,e.clientY);if(m>hs.a){hs._s=hs.a;hs._e=Math.max(hs.a+15,m)}else{hs._s=Math.max(0,m);hs._e=hs.a+30}
    const el=hs.col.querySelector('.csel');if(el){el.style.top=hs._s/60*H+'px';el.style.height=Math.max(12,(hs._e-hs._s)/60*H)+'px';el.textContent=`${fromMin(hs._s)} – ${fromMin(Math.min(1439,hs._e))}`}
    const g=$('#cgx');if(g){const r=g.getBoundingClientRect();if(e.clientY>r.bottom-40)g.scrollTop+=10;else if(e.clientY<r.top+60)g.scrollTop-=10}},{passive:false});
  const fin=e=>{if(!hs)return;clearTimeout(hs.t);const h=hs;hs=null;document.body.classList.remove('csel-on');if(!h.armed)return;
    const s=h._s??h.a,en=h._e??h.b;cbSup=true;setTimeout(()=>cbSup=false,80);
    const day=h.col.dataset.day;editEvent(null,null,{date:day,start:fromMin(s),end:fromMin(Math.min(1439,en)),fromDrag:true});const clear=()=>{const el=h.col.querySelector('.csel');if(el)el.remove()};
    const iv=setInterval(()=>{if(!$('#scrim').classList.contains('show')){clear();clearInterval(iv)}},300)};
  window.addEventListener('pointerup',fin);window.addEventListener('pointercancel',fin);
  cb.addEventListener('touchmove',e=>{if(hs&&hs.armed)e.preventDefault()},{passive:false});
  cb.addEventListener('contextmenu',e=>{if(e.target.closest('.col'))e.preventDefault()})}
let cbSup=false;
$('#calBody').addEventListener('click',e=>{if(cbSup){cbSup=false;return}
  const fx=e.target.closest('[data-fx]');if(fx){e.stopPropagation();const[day,j]=fx.dataset.fx.split('|');const g=mergeFx(itemsOn(day).filter(i=>i.k==='fx'))[+j];if(g)openSheet(`<h3>Focus · ${short(g.total)}</h3><p class="sub">${dLabel(day)} · ${fromMin(g.start)}–${fromMin(g.end)}</p><ul class="log">${g.items.map(i=>`<li><span class="h">${fromMin(i.start)}–${fromMin(i.end)}</span><span>${esc(i.sub)} · ${esc(i.title)}</span><span class="d">${short((i.end-i.start)*60000)}</span></li>`).join('')}</ul><div class="act"><span class="grow"></span><button class="yb" id="fxOk">Done</button></div>`);$('#fxOk').onclick=closeSheet;return}
  const o=e.target.closest('[data-open]');if(o){e.stopPropagation();const[k,id]=o.dataset.open.split('|');openItem(k,id);return}
  const gd=e.target.closest('[data-goday]');if(gd){S.calSel=gd.dataset.goday;S.calView='day';save();renderCal();gPullSoon();return}
  const col=e.target.closest('.col');if(col){const y=(e.clientY-col.getBoundingClientRect().top)/(+(S.ui?.size||0.9));const m=Math.max(0,Math.min(1410,Math.floor(y/H*2)*30));newItem(col.dataset.day,fromMin(m))}});
function openItem(k,id){
  if(k==='ev'){const[eid,occ]=id.split('~');return editEvent(S.events.find(x=>x.id===eid),null,null,occ)}
  if(k==='task')return editTodo(id);
  if(k==='rt')return editRoutine(id);
  if(k==='act')return editActivity(id);
  if(k==='fx'){const l=S.logs.find(x=>x.id===id);if(l)openSheet(`<h3>${esc(l.title)}</h3><p class="sub">Focus · ${esc(l.subj)} · ${hhmm(l.start)}–${hhmm(l.end)} (${short(l.end-l.start)})</p><div class="act"><button class="ghost danger" id="lDel">Delete log</button><span class="grow"></span><button class="yb" id="lOk">Done</button></div>`);$('#lOk').onclick=closeSheet;$('#lDel').onclick=()=>{S.logs=S.logs.filter(x=>x.id!==id);save();closeSheet();render()};return}
  if(k==='g'){const g=gEvents.find(x=>x.gid===id);if(g)editEvent(null,g)}}
function newItem(day,time,endT){const end=endT||fromMin(Math.min(1439,toMin(time)+60));
  openSheet(`<h3>Add to ${esc(dLabel(day))}${time?' · '+esc(time)+(endT?'–'+esc(endT):''):''}</h3><button class="opt" id="nEv">Event<br><span class="sub">A block on your calendar (class, meeting, date)</span></button><button class="opt" id="nTask">Task<br><span class="sub">Something to do at this time. Turn on "Show in To-do list" if you also want it there</span></button>`);
  $('#nEv').onclick=()=>editEvent(null,null,{date:day,start:time||'09:00',end:time?end:'10:00'});
  $('#nTask').onclick=()=>editTodo(null,{date:day,time:time||'',dur:endT?Math.max(15,toMin(endT)-toMin(time)):30,hideTodo:true})}
$('#addCal').onclick=()=>{const t=today(),sel=S.calSel||t;const h=new Date().getHours();newItem(sel,fromMin(Math.min(23,h+1)*60))};
function editEvent(ev,g,preset,occ){
  const d=ev?{...ev}:g?{id:'',gid:g.gid,title:g.title,date:g.date,allDay:g.allDay,start:g.allDay?'09:00':fromMin(g.start),end:g.allDay?'10:00':fromMin(Math.min(1439,g.end)),color:'#7986cb'}:{id:nid(),gid:'',title:'',date:today(),allDay:false,start:'09:00',end:'10:00',color:PAL[0],...(preset||{})};
  const fromDrag=!!d.fromDrag;delete d.fromDrag;
  if(ev&&ev.rep&&occ)d.date=occ;
  openSheet(`<div class="dhead"><h3>${ev||g?'Edit event':'New event'}</h3>${fromDrag?'<button class="lk" id="eAsTask">Make it a task</button>':''}</div>${g?'<p class="sub shint">From Google Calendar</p>':''}${fromDrag?'<div style="height:10px"></div>':''}
  <label class="fld">Title<input id="eTitle" value="${esc(d.title)}" placeholder="e.g. Bimbingan" ${ev||g?'':'data-focus'}></label>
  <label class="srx frow">All day<input type="checkbox" class="swi" id="eAll" ${d.allDay?'checked':''}></label>
  <label class="fld">Date<input id="eDate" type="date" value="${esc(d.date)}"></label>
  <div class="two" id="eTimes" style="${d.allDay?'display:none':''}"><label class="fld">Start<input id="eStart" type="time" value="${esc(d.start)}"></label><label class="fld">End<input id="eEnd" type="time" value="${esc(d.end)}"></label></div>
  ${g?'':repField(d.rep,d.date)}${ev&&ev.rep&&occ?`<p class="note" style="margin-top:0">${esc('This is the '+dLabel(occ)+' one of a repeating event.')}</p>`:''}
  ${g?'':`<div class="fld">Colour<div style="display:flex;gap:8px;flex-wrap:wrap">${PAL.map(c=>`<button data-c="${c}" aria-label="Colour ${c}" style="width:36px;height:36px;border-radius:10px;background:${c};outline:${c===d.color?'3px solid var(--ink)':'0'};outline-offset:2px"></button>`).join('')}</div></div>`}
  ${!g&&!gCan()?'<p class="note" style="margin-top:0">Connect Google Calendar to sync this event.</p>':''}
  <div class="act">${ev||g?'<button class="ghost danger" id="eDel">Delete</button>':''}${g&&g.link&&/^https:\/\//.test(g.link)?`<a class="ghost" href="${esc(g.link)}" target="_blank" rel="noopener">Open in Google</a>`:''}<span class="grow"></span><button class="ghost" id="eNo">Cancel</button><button class="yb" id="eOk">Save</button></div>`);
  $('#eAll').onchange=e=>{$('#eTimes').style.display=e.target.checked?'none':''};
  const repPaint=bindRep(d,()=>$('#eDate').value||d.date);$('#eDate').addEventListener('change',()=>repPaint&&repPaint());
  /* for one day of a repeating event, ask whether a change is for that day or the whole series */
  const askScope=(verb,one,all)=>{if(!(ev&&ev.rep&&occ))return all();SH2.open(`<h3>${verb} repeating event</h3><button class="opt" id="scOne">This event<br><span class="sub">${esc(dLabel(occ))} only</span></button><button class="opt" id="scAll">All events<br><span class="sub">${esc(repLabel(ev.rep,ev.date))}</span></button>`);
    $('#scOne').onclick=()=>{SH2.close();one()};$('#scAll').onclick=()=>{SH2.close();all()}};
  sheet.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{d.color=b.dataset.c;sheet.querySelectorAll('[data-c]').forEach(x=>x.style.outline=x===b?'3px solid var(--ink)':'0')});
  const asT=$('#eAsTask');if(asT)asT.onclick=()=>{const st=$('#eStart').value||d.start,en=$('#eEnd').value||d.end;editTodo(null,{title:$('#eTitle').value.trim(),date:$('#eDate').value||d.date,time:st,dur:Math.max(15,toMin(en)-toMin(st)),hideTodo:true})};
  $('#eNo').onclick=closeSheet;
  const del=$('#eDel');if(del)del.onclick=()=>{if(ev)return askScope('Delete',()=>{const o=S.events.find(x=>x.id===ev.id);(o.skip=o.skip||[]).push(occ);save();closeSheet();render();gPushEvent(o)},()=>{S.events=S.events.filter(x=>x.id!==ev.id);save();if(ev.gid)gDelete(ev.gid);closeSheet();render()});else if(g){gEvents=gEvents.filter(x=>x.gid!==g.gid);gDelete(g.gid)}closeSheet();render()};
  $('#eOk').onclick=()=>{d.title=$('#eTitle').value.trim();if(!d.title){$('#eTitle').focus();return}d.date=$('#eDate').value||today();d.allDay=$('#eAll').checked;d.start=$('#eStart').value||'09:00';d.end=$('#eEnd').value||'10:00';if(!d.allDay&&toMin(d.end)<=toMin(d.start))d.end=fromMin(Math.min(1439,toMin(d.start)+60));
    if(g){const gi=gEvents.find(x=>x.gid===g.gid);if(gi)Object.assign(gi,{title:d.title,date:d.date,allDay:d.allDay,start:toMin(d.start),end:toMin(d.end)});closeSheet();render();gPushEvent(d);return}
    const all=()=>{if(ev&&ev.rep&&occ&&d.date===occ)d.date=ev.date;/* keep the series start when only the times changed */
      let obj;const i=S.events.findIndex(x=>x.id===d.id);if(i<0){obj=d;S.events.push(obj);track('event')}else{Object.assign(S.events[i],d);obj=S.events[i]}save();closeSheet();render();gPushEvent(obj)};
    const one=()=>{const o=S.events.find(x=>x.id===ev.id);(o.skip=o.skip||[]).push(occ);const solo={...d,id:nid(),gid:'',rep:null,skip:[]};S.events.push(solo);save();closeSheet();render();gPushEvent(o);gPushEvent(solo)};
    askScope('Save',one,all)}}

