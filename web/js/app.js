/* ---------- backup ---------- */
function doExport(){const name=`MyRoutine-backup-${today()}.json`;
  try{const blob=new Blob([JSON.stringify(S)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
    openSheet(`<h3>Backup downloaded</h3><p class="sub">Saved as <b>${name}</b> in your Downloads. Use "Restore" in Settings to bring it back.</p><div class="act"><span class="grow"></span><button class="yb" id="bOk2">Done</button></div>`);$('#bOk2').onclick=closeSheet}
  catch(e){openSheet(`<h3>Backup</h3><p class="sub">Download didn't work here, so copy this text and keep it somewhere safe.</p><textarea readonly id="bx">${esc(JSON.stringify(S))}</textarea><div class="act"><span class="grow"></span><button class="yb" id="bCopy">Copy</button></div>`);
    $('#bCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#bx').value);$('#bCopy').textContent='Copied'}catch(e){$('#bx').select()}}}}
function doImport(){openSheet(`<h3>Restore</h3><p class="sub">Choose a backup file. Your current data will be replaced.</p><div class="act" style="margin-top:0"><label class="ghost" style="cursor:pointer">Choose backup file<input type="file" id="bFile" accept=".json,application/json,text/plain" hidden></label></div><p class="sub danger" id="bErr"></p><div class="act"><span class="grow"></span><button class="ghost" id="bNo">Cancel</button></div>`);
  const apply=txt=>{try{const o=migrate(JSON.parse(txt));if(!o||!Array.isArray(o.todos))throw 0;S=o;save();closeSheet();applyUI();applyFbg();setTab(S.tab)}catch(e){$('#bErr').textContent='That file is not a MyRoutine backup.'}};
  $('#bNo').onclick=closeSheet;$('#bFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>apply(r.result);r.onerror=()=>{$('#bErr').textContent='Could not read that file.'};r.readAsText(f)}}

/* ---------- loop ---------- */
function render(){if(S.tab==='today')renderToday();if(S.tab==='routines')renderRoutines();if(S.tab==='todo')renderTodo();if(S.tab==='focus')renderFocus();if(S.tab==='calendar')renderCal();tickFocus()}
let lastDay=today(),lastMin=new Date().getMinutes();
setInterval(()=>{tickPlayer();focusTick();tickFocus();const m=new Date().getMinutes();if(today()!==lastDay){lastDay=today();render()}else if(m!==lastMin&&S.tab==='calendar'&&!scrim.classList.contains('show')){const sc=$('#cgs'),st=sc?sc.scrollTop:0;renderCal();const s2=$('#cgs');if(s2)s2.scrollTop=st}lastMin=m},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&P&&!P.over)keepAwake(true)});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{S=migrate(JSON.parse(e.newValue))||S;render()}catch(x){}}});

/* ---------- ambient sounds (generated, no files) ---------- */
const SNDL={white:'White noise',pink:'Pink noise',brown:'Brown noise',rain:'Rain',waves:'Waves',fan:'Fan'};
const SND={ctx:null,master:null,nodes:[],cur:'',bufs:{}};
function sndBuf(kind){const ctx=SND.ctx;if(SND.bufs[kind])return SND.bufs[kind];const n=ctx.sampleRate*8,b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,last=0;
    for(let i=0;i<n;i++){const w=Math.random()*2-1;if(kind==='white')d[i]=w*.35;else if(kind==='pink'){b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.09;b6=w*.115926}else{last=(last+.02*w)/1.02;d[i]=last*3}}
    const drift=d[n-1]-d[0];for(let i=0;i<n;i++)d[i]-=drift*i/n;const fade=Math.min(2000,n/4);for(let i=0;i<fade;i++){const k=i/fade;d[i]*=k;d[n-1-i]*=k}}
  return SND.bufs[kind]=b}
function sndSrc(kind){const s=SND.ctx.createBufferSource();s.buffer=sndBuf(kind);s.loop=true;s.start(0,Math.random()*4);SND.nodes.push(s);return s}
function sndFilt(type,f,q){const x=SND.ctx.createBiquadFilter();x.type=type;x.frequency.value=f;if(q)x.Q.value=q;SND.nodes.push(x);return x}
function sndGain(v){const g=SND.ctx.createGain();g.gain.value=v;SND.nodes.push(g);return g}
function sndStop(){SND.nodes.forEach(n=>{try{n.stop&&n.stop()}catch(e){}try{n.disconnect()}catch(e){}});SND.nodes=[];SND.cur='';renderSnd()}
function sndPlay(kind){sndStop();if(!kind)return;try{SND.ctx=SND.ctx||new (window.AudioContext||window.webkitAudioContext)();SND.ctx.resume()}catch(e){return}
  if(!SND.master){SND.master=SND.ctx.createGain();SND.master.connect(SND.ctx.destination)}SND.master.gain.value=(S.soundVol??60)/100;const M=SND.master;
  if(kind==='white'||kind==='pink'||kind==='brown')sndSrc(kind).connect(M);
  else if(kind==='rain'){sndSrc('white').connect(sndFilt('highpass',700)).connect(sndFilt('lowpass',6000)).connect(sndGain(.55)).connect(M);sndSrc('pink').connect(sndFilt('lowpass',1200)).connect(sndGain(.5)).connect(M)}
  else if(kind==='waves'){const g=sndGain(.55);sndSrc('brown').connect(sndFilt('lowpass',700)).connect(g).connect(M);const l=SND.ctx.createOscillator();l.frequency.value=.09;const d=sndGain(.45);l.connect(d).connect(g.gain);l.start();SND.nodes.push(l)}
  else if(kind==='fan'){sndSrc('brown').connect(sndFilt('lowpass',380)).connect(sndGain(1.1)).connect(M);sndSrc('pink').connect(sndFilt('bandpass',180,1.2)).connect(sndGain(.25)).connect(M)}
  SND.cur=kind;S.sound=kind;save();renderSnd()}
function soundRow(){return `<div class="snd"><div class="tog snds"><button data-sk="" class="${SND.cur?'':'on'}">Off</button>${Object.entries(SNDL).map(([k,l])=>`<button data-sk="${k}" class="${SND.cur===k?'on':''}">${l}</button>`).join('')}</div><label class="svol"><svg class="ico" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg><input type="range" min="0" max="100" value="${S.soundVol??60}" data-svol aria-label="Sound volume"></label></div>`}
function renderSnd(){const f=document.getElementById('fSound');if(f)f.innerHTML=`<div class="grp" style="margin:12px 0 0"><h2 style="font-size:15px">Sounds</h2></div>`+soundRow();if(typeof P!=='undefined'&&P&&typeof drawPlayer==='function')drawPlayer()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(!b)return;const k=b.dataset.sk;if(k===SND.cur)return;sndPlay(k)});
document.addEventListener('input',e=>{if(!e.target.matches('[data-svol]'))return;S.soundVol=+e.target.value;if(SND.master)SND.master.gain.value=S.soundVol/100;clearTimeout(SND.t);SND.t=setTimeout(save,400);document.querySelectorAll('[data-svol]').forEach(x=>{if(x!==e.target)x.value=S.soundVol})});
renderSnd();


/* smooth segmented controls */
function segPos(sg){const on=sg.querySelector('button.on');let i=sg.querySelector(':scope>.segi');if(!i){i=document.createElement('span');i.className='segi';sg.prepend(i)}if(!on||!sg.offsetWidth){i.style.opacity=0;return}const first=!i.dataset.ok;if(first)i.style.transition='none';i.style.opacity=1;i.style.left=on.offsetLeft+'px';i.style.top=on.offsetTop+'px';i.style.width=on.offsetWidth+'px';i.style.height=on.offsetHeight+'px';if(first){void i.offsetWidth;i.style.transition='';i.dataset.ok=1}}
const segAll=()=>document.querySelectorAll('.seg').forEach(segPos);
const segObs=new MutationObserver(ms=>{const set=new Set();ms.forEach(m=>{const sg=m.target.closest?.('.seg');if(sg)set.add(sg)});set.forEach(segPos)});
document.querySelectorAll('.seg').forEach(sg=>{sg.classList.add('segx');segObs.observe(sg,{subtree:true,attributes:true,attributeFilter:['class'],childList:true})});
addEventListener('resize',()=>{try{applyFbg()}catch(e){}document.querySelectorAll('.segi').forEach(i=>delete i.dataset.ok);segAll()});

/* single floating + button (mobile) */
const FABT={today:'addToday',routines:'addRoutine',todo:'addTodo',focus:'addSubj',calendar:'addCal'};
$('#fab').onclick=()=>{const b=document.getElementById(FABT[S.tab]);b&&b.click()};
const navH=()=>document.documentElement.style.setProperty('--navh',$('nav.tabs').getBoundingClientRect().height+'px');navH();addEventListener('resize',navH);

/* keep the phone's status bar the same colour as the app */
function syncBarColor(){try{const c=getComputedStyle(document.body).backgroundColor;let m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}m.content=c}catch(e){}}

/* shrink the page title into a small sticky bar after scrolling */
addEventListener('scroll',()=>{const y=scrollY,on=document.body.classList.contains('hdmini');if(!on&&y>64)document.body.classList.add('hdmini');else if(on&&y<8)document.body.classList.remove('hdmini')},{passive:true});
/* to-do filter resets to All when the app is opened again or after 5 minutes away */
S.filter='all';let hiddenAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(hiddenAt&&Date.now()-hiddenAt>5*60e3&&S.filter!=='all'){S.filter='all';if(S.tab==='todo')renderTodo()}});
/* to-do more menu */
const applyLite=()=>{document.body.classList.toggle('lite',!!S.lite);const b=document.getElementById('tmLite');if(b)b.textContent=S.lite?'Show details':'Hide details'};
$('#todoMore').onclick=e=>{e.stopPropagation();const m=$('#todoMenu');m.hidden=!m.hidden};
document.addEventListener('click',e=>{if(!e.target.closest('#todoMenu,#todoMore'))$('#todoMenu').hidden=true});
$('#todoMenu').onclick=e=>{const b=e.target.closest('[data-tm]');if(!b)return;$('#todoMenu').hidden=true;if(b.dataset.tm==='sec')sectionMenu(null);else{S.lite=!S.lite;save();applyLite()}};
applyLite();
setTimeout(()=>(S.musicLib||[]).forEach(m=>fillMeta(m)),1500);
applyUI();applyFbg();setTab(S.ui?.start||'routines');renderAvatars();sbInit();syncBarColor();{const o=applyUI;applyUI=function(){o.apply(this,arguments);setTimeout(syncBarColor,30)}}try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>setTimeout(syncBarColor,50))}catch(e){}
