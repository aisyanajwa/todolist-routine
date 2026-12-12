/* ---------- focus mode ----------
   A calm full-screen view over the Focus tab: the wallpaper, the timer, the subject and its
   subtasks, and the music. Controls show only after a tap and hide again by themselves. */
const FM_IDLE_MS=4000;      /* controls hide after this long without a touch */
let fmT=null,fmIdle=null,fmLock=null;
const fmEl=()=>document.getElementById('fmode');
const fmOpen=()=>!!fmEl()?.classList.contains('show');
function fmBuild(){let e=fmEl();if(e)return e;e=document.createElement('div');e.id='fmode';e.className='fmode';e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label','Focus mode');
  e.innerHTML=`<div class="fm-bg" id="fmBg"></div>
  <div class="fm-top fm-ui"><button class="fm-ib" id="fmClose" aria-label="Leave focus mode">${IC.x}</button><span class="grow"></span>
    <div class="fm-modes" role="group" aria-label="Timer"><button data-fmm="stop">Stopwatch</button><button data-fmm="pomo">Pomodoro</button></div>
    <span class="grow"></span><button class="fm-ib" id="fmAwake" aria-pressed="true"></button><button class="fm-ib" id="fmBgBtn" aria-label="Change background"><svg class="ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/></svg></button></div>
  <div class="fm-main">
    <div class="fm-subj" id="fmSubj"></div>
    <div class="fm-clock" id="fmClock">00:00</div>
    <div class="fm-state" id="fmState"></div>
    <button class="fm-show fm-ui" id="fmShow"></button>
    <div class="fm-ctl fm-ui"><button class="fm-big" id="fmPause"></button><button class="fm-ib" id="fmStop" aria-label="Stop">${IC.stop}</button></div>
  </div>
  <div class="fm-panel" id="fmPanel"><button class="fm-ph" id="fmToggle" aria-expanded="true"><span id="fmPh">Subjects</span><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 15l6-6 6 6"/></svg></button><div class="fm-list" id="fmItems"></div></div>
  <div class="fm-music fm-ui" id="fmMusic"></div>
  <p class="fm-hint" id="fmHint">Tap anywhere for controls</p>`;
  document.body.appendChild(e);
  $('#fmClose').onclick=ev=>{ev.stopPropagation();closeFM()};
  $('#fmBgBtn').onclick=ev=>{ev.stopPropagation();bgSheet(false,'fbg')};
  $('#fmAwake').onclick=ev=>{ev.stopPropagation();S.ui.fmSleep=!S.ui.fmSleep;save();fmKeepAwake(!S.ui.fmSleep);fmPaintAwake();toast(S.ui.fmSleep?'The screen can turn off and lock as usual.':'The screen stays on while focus mode is open.');fmWake()};
  $('#fmPause').onclick=ev=>{ev.stopPropagation();const r=F().run;if(r)togglePause();else{const s=S.subjects[0];if(s)startItem(s.id,'')}fmPaint();fmWake()};
  $('#fmStop').onclick=ev=>{ev.stopPropagation();stopFocus();fmPaint();fmWake()};
  e.querySelectorAll('[data-fmm]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const m=b.dataset.fmm;if(m==='pomo'&&F().mode==='pomo'){fmWake();return pomoSheet()}if(F().mode===m)return;
    if(F().run){toast('Stop the timer first to switch between stopwatch and pomodoro.');return}F().mode=m;S.ui.fmShow='timer';F().show='timer';save();render();fmPaint();fmWake()});
  /* the subtasks panel grows out of its small label and shrinks back into it, instead of snapping */
  $('#fmToggle').onclick=async ev=>{ev.stopPropagation();const P=$('#fmPanel'),L=$('#fmItems'),E='cubic-bezier(.22,1,.36,1)',closing=!S.ui.fmHide,still=reduceMotion();
    if(P.dataset.busy)return;P.dataset.busy=1;
    try{if(closing&&!still)await L.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(6px)'}],{duration:140,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).finished.catch(()=>{});
      const a=P.getBoundingClientRect();S.ui.fmHide=!S.ui.fmHide;save();fmPaint();L.getAnimations().forEach(x=>x.cancel());
      if(still)return;const b=P.getBoundingClientRect(),D=closing?300:420;
      P.animate([{width:a.width+'px',height:a.height+'px'},{width:b.width+'px',height:b.height+'px'}],{duration:D,easing:E});
      if(!closing)L.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:D,delay:90,easing:E,fill:'backwards'})}
    finally{delete P.dataset.busy}};
  $('#fmShow').onclick=ev=>{ev.stopPropagation();S.ui.fmShow=S.ui.fmShow==='total'?'timer':'total';save();fmPaint();fmWake()};
  $('#fmMusic').onclick=ev=>{ev.stopPropagation();const b=ev.target.closest('[data-fmus]');if(b)return fmMusicCmd(b.dataset.fmus);if(!ev.target.closest('a'))fmMusicSheet()};
  $('#fmItems').onclick=ev=>{const b=ev.target.closest('[data-fmgo]');if(!b)return;ev.stopPropagation();const[sid,iid]=b.dataset.fmgo.split('|');startItem(sid,iid);fmPaint();fmWake()};
  e.addEventListener('pointerdown',fmFull);
  e.addEventListener('click',ev=>{if(ev.target.closest('.fm-ui'))return fmWake();if(ev.target.closest('#fmPanel'))return;e.classList.contains('ui')?fmSleep():fmWake()});
  return e}
function fmWake(){const e=fmEl();e.classList.add('ui');clearTimeout(fmIdle);fmIdle=setTimeout(fmSleep,FM_IDLE_MS)}
function fmSleep(){clearTimeout(fmIdle);fmEl()?.classList.remove('ui')}
/* same wallpaper as the timer card on the Focus tab */
function fmBgSync(){const bg=$('#fmBg');if(!bg)return;bg.classList.remove('lightbg');paintFbg(bg);const f=S.fbg||{type:'preset',i:0},c=f.type==='custom'?[f.c1,f.c2]:(f.type==='photo'||f.type==='wall')?['#000000','#000000']:(FBG[f.i||0]||FBG[0]).slice(1);setBarColour(c[0]);fmEl().classList.toggle('lightbg',bg.classList.contains('lightbg'))}
function fmPaint(){if(!fmOpen())return;fmBgSync();const r=F().run,pomo=F().mode==='pomo';
  const[s,it]=r?findItem(r.sid,r.iid):[null,null];const subj=s||S.subjects[0];
  /* the big number: this session's timer (default) or today's total, switched with the button under it (its own setting, apart from the Focus tab) */
  const showTot=S.ui.fmShow==='total',tot=hms(dayTotal(today()));
  $('#fmClock').textContent=showTot?tot:r?sessClock(r):pomo?clock(pomoMs()):'00:00';
  $('#fmShow').textContent=showTot?(pomo?'Show pomodoro':'Show stopwatch'):'Show total';
    $('#fmSubj').innerHTML=r?`${esc(s?.name||'')}${it?`<b>${esc(it.title)}</b>`:''}`:'<b>Ready when you are</b>';
  const what=!r?(subj?'':'Add a subject on the Focus tab first'):r.paused?`Paused · ${clock(Date.now()-r.pausedAt)}`:r.phase==='break'?'Break':pomo?'Pomodoro':'Stopwatch';
  $('#fmState').innerHTML=showTot?`${what?esc(what)+'<span class="lsep" aria-hidden="true">·</span>':''}${r?`Session <b class="ltot">${sessClock(r)}</b>`:'Total focus today'}`:`${what?esc(what)+'<span class="lsep" aria-hidden="true">·</span>':''}Today <b class="ltot">${tot}</b>`;
  const pb=$('#fmPause');pb.innerHTML=!r||r.paused?IC.resume:IC.pause;pb.setAttribute('aria-label',!r?'Start':r.paused?'Resume':'Pause');pb.hidden=!!r&&r.phase==='break';$('#fmStop').hidden=!r;
  fmEl().classList.toggle('paused',!!r?.paused);
  fmEl().querySelectorAll('[data-fmm]').forEach(b=>{const on=b.dataset.fmm===F().mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});paintPomoBtn();
  fmPaintList(r);fmPaintMusic()}
/* every subject with its open subtasks, in a scrollable glass panel that can be folded away */
function fmPaintList(r){const hide=!!S.ui.fmHide,P=$('#fmPanel');P.classList.toggle('shut',hide);$('#fmToggle').setAttribute('aria-expanded',!hide);
  const subs=S.subjects.map(x=>({x,items:x.items.filter(i=>!i.hidden&&i.state!=='done')}));const n=subs.reduce((a,g)=>a+g.items.length,0);
  $('#fmPh').textContent=hide?'Subjects':r?'Subjects':'Tap a subject or subtask to start';P.hidden=!S.subjects.length;
  const key=JSON.stringify([hide,r?.sid,r?.iid,r?.paused,subs.map(g=>[g.x.id,g.x.name,g.x.color,g.items.map(i=>[i.id,i.title,i.spent])])]);const L=$('#fmItems');if(L.dataset.k===key){const lv=L.querySelector('[data-fmlive]');if(lv&&r){const[,it]=findItem(r.sid,r.iid);lv.textContent=mss((it?.spent||0)+runEl())}return}L.dataset.k=key;
  if(hide){L.innerHTML='';return}
  L.innerHTML=subs.map(({x,items})=>{const sOn=r&&r.sid===x.id&&!r.iid;
    return `<div class="fm-g"><button class="fm-gh ${sOn?'on':''}" data-fmgo="${x.id}|" aria-pressed="${!!sOn}"><span class="fm-dot" style="background:${esc(x.color)}"></span>${esc(x.name)}</button>${items.map(i=>{const on=r&&r.sid===x.id&&r.iid===i.id;return `<button class="fm-it ${on?'on':''}" data-fmgo="${x.id}|${i.id}" aria-pressed="${!!on}"><span class="fm-sq"></span><span class="fm-nm">${esc(i.title)}</span>${i.spent||on?`<span class="fm-t" ${on?'data-fmlive':''}>${mss((i.spent||0)+(on?runEl():0))}</span>`:''}</button>`}).join('')}</div>`}).join('');
  const on=L.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
/* a small music bar: cover, title, previous / play / next. Songs that can't play here get an Open link */
function fmMusicCmd(c){const d=typeof focusDeck!=='undefined'&&focusDeck;if(!d)return;
  if(c==='prev'||c==='next')return d.step(c==='next'?1:-1);
  try{if(d.yt){d.yt.getPlayerState?.()===1?d.yt.pauseVideo():d.yt.playVideo()}else if(d.sp)d.sp.togglePlay()}catch(e){}setTimeout(fmPaintMusic,250)}
function fmPaintMusic(){fmMusicHomeIfClosed();const M=$('#fmMusic'),u=S.music||'';M.hidden=false;const d=typeof focusDeck!=='undefined'?focusDeck:null;
  const playing=!!d&&(d.yt?d.yt.getPlayerState?.()===1:d.sp?d.spPaused===false:false),here=playsHere(u)&&!d?.failed;
  const pl=$('#fmsPlay');if(pl){const k2=[u,playing,here].join('|');if(pl.dataset.k!==k2){pl.dataset.k=k2;pl.innerHTML=here?`<button class="yb fms-pp" data-fmus="play">${playing?IC.pause+'Pause':IC.resume+'Play'}</button>`:'';pl.querySelector('button')?.addEventListener('click',()=>fmMusicCmd('play'))}}
  const key=[u,playing,here,mName(u)].join('|');if(M.dataset.k===key)return;M.dataset.k=key;
  if(!u){M.innerHTML=`<span class="mth sm">${IC.note}</span><span class="fm-mn fm-mute">Add music</span>${IC.chevR}`;return}
  M.innerHTML=`${mthumbHtml(u,'mth sm')}<span class="fm-mn">${esc(mName(u))}</span>${here?`<button class="fm-mb" data-fmus="prev" aria-label="Previous">${IC.prev}</button><button class="fm-mb fm-mp" data-fmus="play" aria-label="${playing?'Pause':'Play'}">${playing?IC.pause:IC.resume}</button><button class="fm-mb" data-fmus="next" aria-label="Next">${IC.next}</button>`:`<a class="fm-open" href="${esc(u)}" target="_blank" rel="noopener">${openLabel(u)}</a>`}`}
/* tap the music bar: the usual music controls (now playing, previous/next, loop, volume, sounds, library) in a sheet.
   The player's own pieces are moved in and back out; the playing frame never moves, so the music doesn't restart */
let fmMusicHome=null;
function fmMusicSheet(){const now=$('#musicNow'),ctl=$('#musicCtl'),snd=$('#fSound'),frame=$('#musicFrame');
  if(!fmMusicHome)fmMusicHome={now,ctl,snd,frame};
  const fail=frame.querySelector('.mfail,.mout .note')?.textContent||'';
  openSheet(`<div class="dhead"><h3>Music</h3><button class="lk" id="fmsLib">Library</button></div><div id="fmsNow"></div>${fail?`<p class="note">${esc(fail)}</p>`:''}<div id="fmsPlay"></div><div id="fmsCtl"></div><div id="fmsSnd"></div><div class="act"><span class="grow"></span><button class="yb" id="fmsOk">Done</button></div>`);
  $('#fmsNow').append(now);$('#fmsCtl').append(ctl);$('#fmsSnd').append(snd);
  $('#fmsOk').onclick=closeSheet;
  $('#fmsLib').onclick=()=>musicPicker(S.music,u=>{S.music=u;save();if(focusDeck)focusDeck.load(u,{autoplay:!!u});renderMusic();fmPaintMusic()});
  fmPaintMusic()}
function fmMusicHomeIfClosed(force){const h=fmMusicHome;if(!h)return;if(!force&&document.getElementById('scrim')?.classList.contains('show')&&document.getElementById('fmsNow'))return;
  h.frame.before(h.now);h.frame.after(h.ctl);h.ctl.after(h.snd);fmMusicHome=null}
/* keep the screen on (default) or let it sleep and lock as usual */
const SUN='<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',MOON='<svg class="ico" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
function fmPaintAwake(){const b=$('#fmAwake'),on=!S.ui.fmSleep;b.innerHTML=on?SUN:MOON;b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Screen stays on. Tap to let it sleep':'Screen can sleep. Tap to keep it on')}
async function fmKeepAwake(on){if(on&&S.ui.fmSleep)on=false;try{if(on&&'wakeLock' in navigator&&document.visibilityState==='visible')fmLock=await navigator.wakeLock.request('screen');else if(!on&&fmLock){await fmLock.release();fmLock=null}}catch(e){fmLock=null}}
document.addEventListener('visibilitychange',()=>{if(fmOpen()&&document.visibilityState==='visible')fmKeepAwake(true)});
/* full screen hides the phone's top and bottom bars; needs a tap, so it also tries again on the first tap inside */
const fmFull=()=>{const d=document.documentElement;if(document.fullscreenElement||!d.requestFullscreen)return;d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})};
function openFM(){track('fmode');const e=fmBuild();if(fmOpen())return;if(S.tab!=='focus')setTab('focus');fmBgSync();fmFull();fmPaintAwake();
  histPush();e.classList.add('show');document.body.classList.add('noscroll');fmPaint();fmWake();clearInterval(fmT);fmT=setInterval(fmPaint,1000);fmKeepAwake(true);
  setTimeout(()=>$('#fmHint')?.classList.add('gone'),FM_IDLE_MS)}
function closeFM(){const e=fmEl();if(!fmOpen())return;if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});setBarColour('');fmMusicHomeIfClosed(true);e.classList.remove('show','ui');document.body.classList.remove('noscroll');clearInterval(fmT);clearTimeout(fmIdle);fmKeepAwake(false);
  if(!backing)histPop()}
