/* ---------- backup ---------- */
function doExport(){const name=`Kickease-backup-${today()}.json`;
  try{const blob=new Blob([JSON.stringify(S)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
    openSheet(`<h3>Backup downloaded</h3><p class="sub">Saved as <b>${name}</b> in your Downloads. Use "Restore" in Settings to bring it back.</p><div class="act"><span class="grow"></span><button class="yb" id="bOk2">Done</button></div>`);$('#bOk2').onclick=closeSheet}
  catch(e){openSheet(`<h3>Backup</h3><p class="sub">Download didn't work here, so copy this text and keep it somewhere safe.</p><textarea readonly id="bx">${esc(JSON.stringify(S))}</textarea><div class="act"><span class="grow"></span><button class="yb" id="bCopy">Copy</button></div>`);
    $('#bCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#bx').value);$('#bCopy').textContent='Copied'}catch(e){$('#bx').select()}}}}
function doImport(){openSheet(`<h3>Restore</h3><p class="sub">Choose a backup file. Your current data will be replaced.</p><div class="act" style="margin-top:0"><label class="ghost" style="cursor:pointer">Choose backup file<input type="file" id="bFile" accept=".json,application/json,text/plain" hidden></label></div><p class="sub danger" id="bErr"></p><div class="act"><span class="grow"></span><button class="ghost" id="bNo">Cancel</button></div>`);
  const apply=txt=>{try{const o=migrate(JSON.parse(txt));if(!o||!Array.isArray(o.todos))throw 0;S=o;save();closeSheet();applyUI();applyFbg();setTab(S.tab)}catch(e){$('#bErr').textContent='That file is not a Kickease backup.'}};
  $('#bNo').onclick=closeSheet;$('#bFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>apply(r.result);r.onerror=()=>{$('#bErr').textContent='Could not read that file.'};r.readAsText(f)}}

/* ---------- loop ---------- */
function render(){if(S.tab==='today')renderToday();if(S.tab==='routines')renderRoutines();if(S.tab==='todo')renderTodo();if(S.tab==='focus')renderFocus();if(S.tab==='calendar')renderCal();tickFocus()}
let lastDay=today(),lastMin=new Date().getMinutes();
setInterval(()=>{tickPlayer();focusTick();tickFocus();const m=new Date().getMinutes();if(today()!==lastDay){lastDay=today();refreshDemo();render()}else if(m!==lastMin&&S.tab==='calendar'&&!scrim.classList.contains('show')){const sc=$('#cgs'),st=sc?sc.scrollTop:0;renderCal();const s2=$('#cgs');if(s2)s2.scrollTop=st}lastMin=m},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&P&&!P.over)keepAwake(true)});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{S=migrate(JSON.parse(e.newValue))||S;render()}catch(x){}}});

/* ---------- ambient sounds ----------
   Each sound uses a recording from /sounds if you add one (see SOUND_FILES), otherwise a generated version.
   Both loop through Web Audio, which repeats a buffer with no gap (unlike <audio loop>). */
const SNDL={rain:'Rain',waves:'Waves',river:'River',forest:'Forest',night:'Night',cave:'Cave water',chime:'Wind chime',fan:'Fan',white:'White noise',pink:'Pink noise',brown:'Brown noise'};
/* recordings (Pixabay / CC0), trimmed into gapless loops and levelled to the same loudness (-26 LUFS) */
const SOUND_FILES={rain:'sounds/rain.mp3',waves:'sounds/waves.mp3',river:'sounds/river.mp3',forest:'sounds/forest.mp3',night:'sounds/night.mp3',cave:'sounds/cave.mp3',chime:'sounds/chime.mp3'};
/* sounds the app can also make by itself (used when a recording is missing or can't load) */
const SND_GENERATED=new Set(['white','pink','brown','rain','waves','fan']);
/* gain per generated sound so it matches the recordings (measured, all about -26 LUFS at full volume) */
const SND_LEVEL={white:.143,pink:.234,brown:.251,rain:.376,waves:.484,fan:.245};
const SND_EDGE=1e-4;/* below this a decoded sample counts as encoder padding */
const SND_CFG={SECONDS:12,XFADE_S:1.5,FADE_IN_S:0.6,VOL_DEFAULT:60,RAIN_DROPS_PER_S:55};
/* several sounds can play together (a mix); each has its own little graph so it can be turned off on its own */
const SND_MAX=3;/* more than three gets noisy */
const SND={ctx:null,master:null,voices:{},nodes:null,bufs:{},files:{}};
const sndOn=()=>Object.keys(SND.voices);
/* make the end of a buffer blend into its start, so the loop point can't be heard */
function seamless(raw,n,f){const out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=raw[i];for(let i=0;i<f;i++){const k=i/f;out[i]=raw[i]*Math.sqrt(k)+raw[n+i]*Math.sqrt(1-k)}return out}
function genNoise(kind,len,sr){const d=new Float32Array(len);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,last=0;
  for(let i=0;i<len;i++){const w=Math.random()*2-1;
    if(kind==='white')d[i]=w*.3;
    else if(kind==='pink'){b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.09;b6=w*.115926}
    else{last=(last+.02*w)/1.02;d[i]=last*3}}
  if(kind==='drops'){d.fill(0);const n=Math.round(len/sr*SND_CFG.RAIN_DROPS_PER_S);
    for(let k=0;k<n;k++){const at=Math.floor(Math.random()*len),dur=Math.floor(sr*(.004+Math.random()*.02)),amp=.08+Math.random()*Math.random()*.5,f=1800+Math.random()*3200;
      for(let j=0;j<dur&&at+j<len;j++){const env=Math.exp(-j/(dur/4));d[at+j]+=amp*env*(Math.random()*2-1)*.6+amp*env*Math.sin(2*Math.PI*f*j/sr)*.25}}}
  if(kind==='surf'){const base=genNoise('brown',len,sr),T=len/sr;for(let i=0;i<len;i++){const t=i/sr;const sw=.55+.3*Math.sin(2*Math.PI*3*t/T)+.15*Math.sin(2*Math.PI*5*t/T+1.3);d[i]=base[i]*Math.max(.12,sw)}}
  return d}
function sndBuf(kind){const ctx=SND.ctx;if(SND.bufs[kind])return SND.bufs[kind];const sr=ctx.sampleRate,n=Math.floor(sr*SND_CFG.SECONDS),f=Math.floor(sr*SND_CFG.XFADE_S);
  const b=ctx.createBuffer(1,n,sr);b.copyToChannel(seamless(genNoise(kind,n+f,sr),n,f),0);return SND.bufs[kind]=b}
/* two reads of the same buffer at different points, one per ear, so a mono buffer sounds wide */
function sndLoop(buf){const ctx=SND.ctx,m=ctx.createChannelMerger(2);[0,1].forEach(ch=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.connect(m,0,ch);s.start(0,(ch?buf.duration/2:0)+Math.random()*.5);SND.nodes.push(s)});SND.nodes.push(m);return m}
/* recordings are already stereo: play them as they are, skipping the silent padding MP3 adds at both ends */
function fileLoop(buf){const s=SND.ctx.createBufferSource(),d=buf.getChannelData(0);let a=0,b=d.length-1;while(a<b&&Math.abs(d[a])<SND_EDGE)a++;while(b>a&&Math.abs(d[b])<SND_EDGE)b--;
  s.buffer=buf;s.loop=true;s.loopStart=a/buf.sampleRate;s.loopEnd=(b+1)/buf.sampleRate;s.start(0,s.loopStart);SND.nodes.push(s);return s}
const sndSrc=kind=>sndLoop(sndBuf(kind));
function sndFilt(type,f,q){const x=SND.ctx.createBiquadFilter();x.type=type;x.frequency.value=f;if(q)x.Q.value=q;SND.nodes.push(x);return x}
function sndGain(v){const g=SND.ctx.createGain();g.gain.value=v;SND.nodes.push(g);return g}
async function sndFile(kind){const url=SOUND_FILES[kind];if(!url)return null;if(kind in SND.files)return SND.files[kind];
  try{const r=await fetch(url);if(!r.ok)throw 0;SND.files[kind]=await SND.ctx.decodeAudioData(await r.arrayBuffer())}catch(e){SND.files[kind]=null}return SND.files[kind]}
/* each sound in the mix is a bit quieter, so two or three together are about as loud as one */
const mixLevel=n=>n>1?1/Math.sqrt(n):1;
function sndBalance(){if(!SND.ctx)return;const n=sndOn().length,t=SND.ctx.currentTime;Object.values(SND.voices).forEach(v=>{v.out.gain.cancelScheduledValues(t);v.out.gain.setValueAtTime(v.out.gain.value,t);v.out.gain.linearRampToValueAtTime(mixLevel(n),t+.4)})}
function sndStopOne(kind){const v=SND.voices[kind];if(!v)return;v.dead=true;delete SND.voices[kind];
  const t=SND.ctx.currentTime;v.out.gain.cancelScheduledValues(t);v.out.gain.setValueAtTime(v.out.gain.value,t);v.out.gain.linearRampToValueAtTime(0,t+.35);
  setTimeout(()=>v.nodes.forEach(n=>{try{n.stop&&n.stop()}catch(e){}try{n.disconnect()}catch(e){}}),400);sndBalance();renderSnd()}
function sndStop(){sndOn().forEach(k=>{const v=SND.voices[k];v.dead=true;v.nodes.forEach(n=>{try{n.stop&&n.stop()}catch(e){}try{n.disconnect()}catch(e){}})});SND.voices={};renderSnd()}
/* add one sound to the mix (the mix itself isn't remembered) */
async function sndAdd(kind){track('sound');try{SND.ctx=SND.ctx||new (window.AudioContext||window.webkitAudioContext)();SND.ctx.resume()}catch(e){return}
  if(!SND.master){SND.master=SND.ctx.createGain();SND.master.gain.value=(S.soundVol??SND_CFG.VOL_DEFAULT)/100;SND.master.connect(SND.ctx.destination)}
  const v={nodes:[],out:SND.ctx.createGain(),dead:false},t=SND.ctx.currentTime;SND.voices[kind]=v;v.nodes.push(v.out);v.out.connect(SND.master);
  v.out.gain.setValueAtTime(0,t);v.out.gain.linearRampToValueAtTime(mixLevel(sndOn().length),t+SND_CFG.FADE_IN_S);sndBalance();renderSnd();
  const file=await sndFile(kind);if(v.dead)return;
  const build=()=>{SND.nodes=v.nodes;try{
    if(file){fileLoop(file).connect(v.out);return true}
    if(!SND_GENERATED.has(kind))return false;
    const L=sndGain(SND_LEVEL[kind]??1);L.connect(v.out);
    if(kind==='white'||kind==='pink'||kind==='brown')sndSrc(kind).connect(L);
    else if(kind==='rain'){sndSrc('pink').connect(sndFilt('highpass',500)).connect(sndFilt('lowpass',7000)).connect(sndGain(.55)).connect(L);
      sndSrc('drops').connect(sndFilt('highpass',900)).connect(sndFilt('lowpass',9000)).connect(sndGain(.7)).connect(L);
      sndSrc('brown').connect(sndFilt('lowpass',250)).connect(sndGain(.45)).connect(L)}
    else if(kind==='waves'){sndSrc('surf').connect(sndFilt('lowpass',900)).connect(sndGain(.9)).connect(L);sndSrc('pink').connect(sndFilt('highpass',2500)).connect(sndGain(.05)).connect(L)}
    else if(kind==='fan'){sndSrc('brown').connect(sndFilt('lowpass',380)).connect(sndGain(1.1)).connect(L);sndSrc('pink').connect(sndFilt('bandpass',180,1.2)).connect(sndGain(.25)).connect(L)}
    return true}finally{SND.nodes=null}};
  if(!build()){sndStopOne(kind);toast(`${SNDL[kind]} couldn't load. Check your connection and try again.`)}}
/* kept for other callers: play exactly this one sound */
async function sndPlay(kind){sndStop();if(kind)await sndAdd(kind)}
function soundRow(){const on=sndOn();return `<div class="snd"><div class="tog snds" aria-label="Sounds, up to ${SND_MAX} together"><button data-sk="" class="${on.length?'':'on'}">Off</button>${Object.entries(SNDL).map(([k,l])=>`<button data-sk="${k}" class="${on.includes(k)?'on':''}" aria-pressed="${on.includes(k)}">${l}</button>`).join('')}</div><label class="svol"><span class="vlab">${IC.wave}Sounds</span><input type="range" min="0" max="100" value="${S.soundVol??SND_CFG.VOL_DEFAULT}" data-svol aria-label="Sound volume"></label></div>`}
function renderSnd(){const f=document.getElementById('fSound');if(f)f.innerHTML=`<div class="mhead sh2"><h2>Sounds</h2></div>`+soundRow();const p=document.getElementById('pSound');if(p&&p.innerHTML)p.innerHTML=soundRow()}
/* tap to add a sound to the mix, tap again to take it out; Off stops them all */
document.addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(!b)return;const k=b.dataset.sk;
  if(!k)return sndStop();if(SND.voices[k])return sndStopOne(k);
  if(sndOn().length>=SND_MAX){toast(`Up to ${SND_MAX} sounds at once. Turn one off first.`);return}sndAdd(k)});
document.addEventListener('input',e=>{if(!e.target.matches('[data-svol]'))return;S.soundVol=+e.target.value;if(SND.master)SND.master.gain.setValueAtTime(S.soundVol/100,SND.ctx.currentTime);clearTimeout(SND.t);SND.t=setTimeout(save,400);document.querySelectorAll('[data-svol]').forEach(x=>{if(x!==e.target)x.value=S.soundVol})});
renderSnd();


/* smooth segmented controls */
/* only the segmented controls set up for the sliding pill (.segx) get one; others (like those in pop-ups) keep their own white button */
function segPos(sg){if(!sg.classList.contains('segx')){sg.querySelector(':scope>.segi')?.remove();return}const on=sg.querySelector('button.on');let i=sg.querySelector(':scope>.segi');if(!i){i=document.createElement('span');i.className='segi';sg.prepend(i)}if(!on||!sg.offsetWidth){i.style.opacity=0;return}const first=!i.dataset.ok;if(first)i.style.transition='none';i.style.opacity=1;i.style.left=on.offsetLeft+'px';i.style.top=on.offsetTop+'px';i.style.width=on.offsetWidth+'px';i.style.height=on.offsetHeight+'px';if(first){void i.offsetWidth;i.style.transition='';i.dataset.ok=1}}
const segAll=()=>document.querySelectorAll('.seg').forEach(segPos);
const segObs=new MutationObserver(ms=>{const set=new Set();ms.forEach(m=>{const sg=m.target.closest?.('.seg');if(sg)set.add(sg)});set.forEach(segPos)});
document.querySelectorAll('.seg').forEach(sg=>{sg.classList.add('segx');segObs.observe(sg,{subtree:true,attributes:true,attributeFilter:['class'],childList:true})});
addEventListener('resize',()=>{try{applyFbg()}catch(e){}document.querySelectorAll('.segi').forEach(i=>delete i.dataset.ok);segAll()});

/* single floating + button (mobile) */
const FABT={today:'addToday',routines:'addRoutine',todo:'addTodo',focus:'addSubj',calendar:'addCal'};
$('#fab').onclick=()=>{const b=document.getElementById(FABT[S.tab]);b&&b.click()};
/* bottom bar height for things that sit above it; on a wide screen the bar is a sidebar, so nothing needs to clear it */
const DESKTOP_MQ=matchMedia('(min-width:1024px)');
const navH=()=>document.documentElement.style.setProperty('--navh',DESKTOP_MQ.matches?'0px':$('nav.tabs').getBoundingClientRect().height+'px');navH();addEventListener('resize',navH);

/* keep the phone's status bar the same colour as the app */
/* the phone's status bar colour now comes from paintBars() in core.js */
function syncBarColor(){paintBars()}

/* shrink the page title into a small sticky bar after scrolling */
addEventListener('scroll',()=>{const y=scrollY,on=document.body.classList.contains('hdmini');if(!on&&y>64)document.body.classList.add('hdmini');else if(on&&y<8)document.body.classList.remove('hdmini')},{passive:true});
/* to-do filter resets to All when the app is opened again or after 5 minutes away */
S.filter='all';let hiddenAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(hiddenAt&&Date.now()-hiddenAt>5*60e3&&S.filter!=='all'){S.filter='all';if(S.tab==='todo')renderTodo()}});
/* to-do more menu */
/* task details you can hide one by one (Hide details) */
const TD_PARTS=[['date','Date and time'],['prio','Priority'],['sec','Section'],['dur','Duration'],['sync','Google Calendar mark']];
if(S.lite&&!S.tdHide)S.tdHide=Object.fromEntries(TD_PARTS.map(([k])=>[k,true]));delete S.lite;
const applyLite=()=>{const h=S.tdHide||{};TD_PARTS.forEach(([k])=>document.body.classList.toggle('hide-'+k,!!h[k]));
  const all=TD_PARTS.every(([k])=>h[k]);document.body.classList.toggle('lite',all);const b=document.getElementById('tmLite');if(b)b.textContent=TD_PARTS.some(([k])=>h[k])?'Details shown…':'Hide details…'};
function hideDetails(){const h=S.tdHide||(S.tdHide={});
  openSheet(`<h3>Task details</h3><p class="sub shint">Choose what shows under each task.</p><div class="setc" style="margin-top:0">${TD_PARTS.map(([k,l])=>`<label class="srx"><span>${l}</span><input type="checkbox" class="swi" data-td="${k}" ${h[k]?'':'checked'}></label>`).join('')}</div>
  <div class="act"><button class="ghost" id="tdAll">${TD_PARTS.every(([k])=>h[k])?'Show all':'Hide all'}</button><span class="grow"></span><button class="yb" id="tdOk">Done</button></div>`);
  sheet.querySelector('.setc').onchange=e=>{const k=e.target.dataset.td;if(!k)return;h[k]=!e.target.checked;save();applyLite()};
  $('#tdAll').onclick=()=>{const hideAll=!TD_PARTS.every(([k])=>h[k]);TD_PARTS.forEach(([k])=>h[k]=hideAll);save();applyLite();hideDetails()};$('#tdOk').onclick=closeSheet}
$('#todoMore').onclick=e=>{e.stopPropagation();const m=$('#todoMenu');m.hidden=!m.hidden};
document.addEventListener('click',e=>{if(!e.target.closest('#todoMenu,#todoMore'))$('#todoMenu').hidden=true});
/* completed tasks stay where they were, ticked; this switch hides them instead (shown by default) */
/* the ⋮ menu fits the view: task settings for Sections / By date / By priority, and one Archive entry that opens
   the archived sections there, or the archived notes in Notes */
const paintDoneMenu=()=>{const notes=S.todoView==='lists';$('#tmDone').textContent=S.hideDone?'Show completed':'Hide completed';
  ['[data-tm=sec]','#tmLite','#tmDone'].forEach(q=>$('#todoMenu').querySelector(q).hidden=notes);$('#tmClear').hidden=notes||!S.todos.some(x=>x.done&&!x.hideTodo);
  const tA=$('#tmArc');if(notes){const n=S.lists.filter(k=>k.archived).length;tA.hidden=false;tA.textContent=KARCH?'Back to notes':n?`Archived notes (${n})`:'Archived notes'}else{const n=arcCount();tA.hidden=!n;tA.textContent=`Archived sections (${n})`}};
$('#todoMore').addEventListener('click',paintDoneMenu);
$('#todoMenu').onclick=e=>{const b=e.target.closest('[data-tm]');if(!b)return;$('#todoMenu').hidden=true;const k=b.dataset.tm;
  if(k==='sec')sectionMenu(null);else if(k==='done'){S.hideDone=!S.hideDone;save();renderTodo();toast(S.hideDone?'Completed tasks hidden.':'Completed tasks show again.')}
  else if(k==='clear'){const n=S.todos.filter(x=>x.done&&!x.hideTodo).length;if(!n)return;const keep=S.todos.slice();S.todos=S.todos.filter(x=>!(x.done&&!x.hideTodo));save();renderTodo();toast(`Cleared ${n} completed task${n>1?'s':''}`,{action:'Undo',onAction:()=>{S.todos=keep;save();renderTodo()}})}
  else if(k==='arc'){if(S.todoView==='lists'){KARCH=!KARCH;KSEL.clear();renderLists()}else archivedSecs()}
  else hideDetails()};
applyLite();
setTimeout(()=>(S.musicLib||[]).forEach(m=>fillMeta(m)),1500);
applyUI();applyFbg();{let back='';try{back=sessionStorage.getItem(SESSION_TAB)||''}catch(e){}
  if(back)setTab(back);else{setTab(S.ui?.start==='focusmode'?'focus':S.ui?.start||'routines');if(S.ui?.start==='focusmode')openFM()}}applyTabs();renderAvatars();sbInit();syncBarColor();{const o=applyUI;applyUI=function(){o.apply(this,arguments);setTimeout(syncBarColor,30)}}try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>setTimeout(syncBarColor,50))}catch(e){}
