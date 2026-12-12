/* ---------- lists and notes (To-do › Lists), Keep-style ----------
   Cards in a grid. Tap one to open it full screen: a big title, then free text (note) or a checklist (list).
   Everything saves as you type. Lists never show in Today, Calendar or Progress and are not sent to Google Calendar. */
const KIND_NAMES={note:'Note',list:'List'};
const CARD_ITEMS=10;         /* checklist lines shown on a card */
const SAVE_DELAY_MS=400;
/* Google Keep's own note colours: a light and a dark shade each, picked by the theme (see .kc in style.css).
   Older notes may hold a plain hex colour from before; those still show as a tint. */
const KEEP_COLORS=[['','Default'],['coral','Coral'],['peach','Peach'],['sand','Sand'],['mint','Mint'],['sage','Sage'],['fog','Fog'],['storm','Storm'],['dusk','Dusk'],['blossom','Blossom'],['clay','Clay'],['chalk','Chalk']];
const kTint=k=>!k.color?{cls:'',attr:''}:k.color[0]==='#'?{cls:'tint',attr:`style="--kc:${esc(k.color)}"`}:{cls:'kc',attr:`data-kc="${esc(k.color)}"`};
const K_SORTS=[['custom','Custom order','Hold a note and drag it to move it'],['modified','Date modified','Most recently edited first'],['created','Date created','Newest first']];
const KHOLD_MS=450;       /* press and hold a note to select it (like Keep) */
let KQ='';                /* search text, not saved */
let KARCH=false;          /* showing the archive instead of the notes */
const ARC_IC='<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>';
const KSEL=new Set();     /* selected notes */

const findK=id=>S.lists.find(l=>l.id===id);
/* older entries used "name"; keep them working */
S.lists.forEach(l=>{if(l.title===undefined){l.title=l.name||'';delete l.name}l.items=l.items||[];l.text=l.text||''});
const isEmptyK=k=>!k.title.trim()&&!k.text.trim()&&!k.items.some(i=>i.title.trim());

/* ----- grid ----- */
function kCard(k){const open=k.items.filter(i=>!i.done),done=k.items.length-open.length;
  const body=k.kind==='note'?(k.text?`<p class="kx">${esc(k.text)}</p>`:'')
    :`<ul class="kl">${open.slice(0,CARD_ITEMS).map(i=>`<li><span class="kb" aria-hidden="true"></span>${esc(i.title)}</li>`).join('')}</ul>${open.length>CARD_ITEMS?`<span class="kmore">+ ${open.length-CARD_ITEMS} more</span>`:''}${done?`<span class="kmore">+ ${done} ticked item${done>1?"s":""}</span>`:''}`;
  const t=kTint(k);
  return `<button class="kcard ${t.cls} ${KSEL.has(k.id)?'sel':''}" data-kopen="${k.id}" data-dragok ${t.attr}><span class="kchk" data-ksel aria-label="Select note">${IC.check}</span>${k.title?`<b class="kt">${esc(k.title)}</b>`:''}${body||'<span class="kmore">Empty</span>'}</button>`}
function renderLists(){const L=$('#todoList');$('#catChips').style.display='none';
  const live=S.lists.filter(k=>!k.archived),na=S.lists.length-live.length,n=live.length;
  $('#tSub').textContent=KARCH?`${na} archived`:n?`${n} note${n>1?'s':''} and list${n>1?'s':''}`:'Notes and lists';
  if(!n&&!na){L.innerHTML=`<div class="empty lempty2"><b>Notes and lists</b><span>Books to read, anime to watch, ideas. No dates, so they never crowd your to-do.</span><div class="act" style="margin:4px 0 0"><button class="yb" data-knew="note">+ Note</button><button class="ghost" data-knew="list">+ List</button></div></div>`;return}
  const sort=K_SORTS.find(x=>x[0]===(S.ui.kSort||'custom'));
  /* the search box stays as it is when the notes redraw (a sync, a new day…), so typing and the keyboard aren't interrupted */
  const sb=$('#kSortBtn');if(sb&&$('#kQ')&&$('#kWrap')&&L.dataset.karch===String(KARCH)){sb.setAttribute('aria-label','Sort: '+sort[1]);sb.title='Sort: '+sort[1];
    const ah=L.querySelector('.kah small');if(ah)ah.textContent=`${na} note${na===1?'':'s'}`;paintK();return}
  L.dataset.karch=String(KARCH);
  L.innerHTML=`<div class="kbar"><label class="ksearch"><svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input id="kQ" type="search" placeholder="Search notes" value="${esc(KQ)}" autocomplete="off" aria-label="Search notes"></label><button class="ksort" id="kSortBtn" aria-label="Sort: ${sort[1]}" title="Sort: ${sort[1]}">${IC.sort}</button></div>${KARCH?`<div class="karch-h"><button class="ib" id="kArcBack" aria-label="Back to notes">${IC.chevL}</button><div class="kah"><b>Archive</b><small>${na} note${na===1?'':'s'}</small></div></div>`:''}<div id="kWrap"></div>`;
  $('#kQ').oninput=e=>{KQ=e.target.value;paintK()};$('#kSortBtn').onclick=sortSheetK;
  const bk=$('#kArcBack');if(bk)bk.onclick=()=>{KARCH=false;KSEL.clear();renderLists()};paintK()}
/* the cards only (so typing in search doesn't redraw the search box) */
function paintK(){const W=$('#kWrap');if(!W)return;const q=KQ.trim().toLowerCase(),sort=S.ui.kSort||'custom';
  /* searching looks through the archive too (like Keep); otherwise the archive shows only in its own view */
  let arr=S.lists.filter(k=>(q||!!k.archived===KARCH)&&(!q||[k.title,k.text,...k.items.map(i=>i.title)].join('\n').toLowerCase().includes(q)));
  if(sort!=='custom'){const key=sort==='created'?(k=>k.created||k.updated||0):(k=>k.updated||0);arr=arr.slice().sort((a,b)=>key(b)-key(a))}
  if(!arr.length){W.innerHTML=`<div class="empty" style="padding:28px 8px">${q?`No notes match “${esc(KQ.trim())}”.`:KARCH?'Nothing archived.':'No notes yet. Archived ones are in ⋮ › Archived notes.'}</div>`;paintSelK();return}
  const arc=arr.filter(k=>k.archived),liv=arr.filter(k=>!k.archived),pin=liv.filter(k=>k.pinned),rest=liv.filter(k=>!k.pinned);
  W.innerHTML=(pin.length?`<div class="k2 kh">Pinned</div>${kGrid(pin)}${rest.length?'<div class="k2 kh">Others</div>':''}`:'')+(rest.length?kGrid(rest):'')+(arc.length?`${liv.length?'<div class="k2 kh">Archive</div>':''}${kGrid(arc)}`:'');paintSelK()}
/* archive or unarchive notes (archiving unpins, like Keep), with Undo */
function archiveK(ks){if(!ks.length)return;const to=!ks.every(k=>k.archived),was=ks.map(k=>({k,a:!!k.archived,p:!!k.pinned}));
  ks.forEach(k=>{k.archived=to;if(to)k.pinned=false;k.updated=Date.now()});save();KSEL.clear();renderLists();
  toast(`${to?'Archived':'Unarchived'} ${ks.length>1?ks.length+' notes':'note'}`,{action:'Undo',onAction:()=>{was.forEach(x=>{x.k.archived=x.a;x.k.pinned=x.p});save();renderLists()}})}
function sortSheetK(){const cur=S.ui.kSort||'custom';
  openSheet(`<h3>Sort notes</h3>${K_SORTS.map(([v,l])=>`<button class="opt kso ${v===cur?'on':''}" data-ks="${v}">${l}${v===cur?IC.check:''}</button>`).join('')}`);
  sheet.querySelectorAll('[data-ks]').forEach(b=>b.onclick=()=>{S.ui.kSort=b.dataset.ks;save();closeSheet();renderLists()})}
/* Keep-style masonry: each card goes to the shortest column, so reading order runs left to right */
const kCols=()=>matchMedia('(min-width:1600px)').matches?5:matchMedia('(min-width:1200px)').matches?4:matchMedia('(min-width:760px)').matches?3:2;
const kWeight=k=>2+(k.kind==='note'?Math.min(String(k.text||'').split('\n').length,10):Math.min(k.items.filter(i=>!i.done).length,CARD_ITEMS)+1);
function kGrid(arr){const n=kCols(),cols=Array.from({length:n},()=>({h:0,html:''}));
  arr.forEach(k=>{const c=cols.reduce((a,b)=>b.h<a.h?b:a);c.h+=kWeight(k);c.html+=kCard(k)});
  return `<div class="kgrid">${cols.map(c=>`<div class="kcol">${c.html}</div>`).join('')}</div>`}
addEventListener('resize',()=>{if(S.todoView==='lists'&&document.querySelector('.kgrid')&&document.querySelectorAll('.kgrid>.kcol').length!==kCols())renderLists()});
function newK(kind){track('note');const k={id:nid(),title:'',kind,color:'',text:'',items:[],pinned:false,created:Date.now(),updated:Date.now()};S.lists.unshift(k);openK(k.id,true)}
function addChooserK(){openSheet(`<h3>New</h3><button class="opt" data-knew="note">Note<br><span class="sub">Free text, like ideas or a journal</span></button><button class="opt" data-knew="list">List<br><span class="sub">Items you tick off, like books to read</span></button>`)}

/* ----- full-screen editor ----- */
let KE=null;/* {id,isNew} */
function edEl(){let e=document.getElementById('noteEd');if(e)return e;e=document.createElement('div');e.id='noteEd';e.className='noteed';e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label','Note');
  e.innerHTML=`<div class="ned-top"><button class="ib" id="nedBack" aria-label="Back">${IC.chevL}</button><span class="grow"></span><button class="ib" id="nedSort" aria-label="Reorder items">${IC.sort}</button><button class="ib" id="nedPin" aria-label="Pin"></button><button class="ib" id="nedMore" aria-label="More options"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/></svg></button></div>
  <div class="ned-body"><input id="nedTitle" class="ned-title" placeholder="Title" aria-label="Title" autocomplete="off"><div id="nedMain"></div></div>
  <div class="ned-foot" id="nedFoot"><span id="nedEdited"></span><button class="ghost ned-close" id="nedClose">Close</button></div>`;document.body.appendChild(e);
  $('#nedClose').onclick=()=>closeK();
  /* on a computer the note is a window over the page: clicking outside it closes it, like Keep */
  document.addEventListener('pointerdown',ev=>{if(!KE||!isDesk()||!e.classList.contains('show')||e.contains(ev.target))return;if(ev.target.closest('.scrim,.sheet,#toasts,.toast,.menu'))return;closeK()},true);
  $('#nedBack').onclick=()=>closeK();$('#nedMore').onclick=moreK;$('#nedPin').onclick=()=>{const k=findK(KE.id);k.pinned=!k.pinned;touchK(k);paintTop()};
  $('#nedSort').onclick=()=>{KE.reorder=!KE.reorder;paintTop();paintMain()};
  /* reorder only while reorder mode is on, so a scroll or a long press never moves an item by accident */
  dragSort($('#nedMain'),{rowSel:'.ned-list .ned-row',canStart:()=>!!KE?.reorder,findList:()=>$('#nedMain .ned-list'),
    onDrop:()=>{const k=findK(KE.id),order=[...document.querySelectorAll('#nedMain .ned-list .ned-row')].map(r=>r.dataset.iid);
      k.items=[...order.map(id=>k.items.find(x=>x.id===id)).filter(Boolean),...k.items.filter(x=>x.done)];touchK(k)}});
  $('#nedTitle').oninput=ev=>{const k=findK(KE.id);k.title=ev.target.value;touchK(k)};
  $('#nedTitle').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();const f=e.querySelector('#nedText,.ned-row input');f&&f.focus()}};
  return e}
let kSaveT=null;
function touchK(k){k.updated=Date.now();clearTimeout(kSaveT);kSaveT=setTimeout(save,SAVE_DELAY_MS)}
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function paintTop(){const k=findK(KE.id),e=edEl(),t=kTint(k);e.style.setProperty('--kc',t.cls==='tint'?k.color:'transparent');e.classList.toggle('tint',t.cls==='tint');e.classList.toggle('kc',t.cls==='kc');if(t.cls==='kc')e.dataset.kc=k.color;else delete e.dataset.kc;
  $('#nedPin').innerHTML=`<svg class="ico" viewBox="0 0 24 24" ${k.pinned?'style="fill:currentColor"':''}><path d="M9 4h6l-1 6 3 3H7l3-3-1-6zM12 13v7"/></svg>`;$('#nedPin').setAttribute('aria-pressed',!!k.pinned);$('#nedPin').setAttribute('aria-label',k.pinned?'Unpin':'Pin');
  const sb=$('#nedSort'),isList=k.kind==='list';sb.hidden=!isList;sb.classList.toggle('on',!!KE.reorder);sb.setAttribute('aria-pressed',!!KE.reorder);sb.setAttribute('aria-label',KE.reorder?'Done reordering':'Reorder items');sb.innerHTML=KE.reorder?IC.check:IC.sort;e.classList.toggle('reorder',!!KE.reorder&&isList);
  $('#nedEdited').textContent=KE.reorder&&isList?'Drag ⠿ to reorder, then tap ✓':!k.updated?'':`Edited ${new Date(k.updated).toLocaleString([], {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`}
function paintMain(focusId){const k=findK(KE.id),M=$('#nedMain');
  if(k.kind==='note'){M.innerHTML=`<textarea id="nedText" class="ned-text" placeholder="Note" aria-label="Note">${esc(k.text)}</textarea>`;const t=$('#nedText');grow(t);t.oninput=()=>{k.text=t.value;grow(t);touchK(k)};return}
  const open=k.items.filter(i=>!i.done),done=k.items.filter(i=>i.done);
  const row=i=>`<div class="ned-row ${i.done?'done':''}" data-iid="${i.id}"><button class="ck ${i.done?'on':''}" data-nck aria-label="${i.done?'Untick':'Tick'}">${i.done?IC.check:''}</button><input value="${esc(i.title)}" aria-label="List item" autocomplete="off" ${KE.reorder?'readonly tabindex="-1"':''}>${KE.reorder&&!i.done?`<span class="grip" aria-hidden="true">${IC.grip}</span>`:`<button class="ib nmore" data-nmenu aria-label="Item options">${IC.more}</button>`}</div>`;
  M.innerHTML=`<div class="ned-list">${open.map(row).join('')}</div><button class="ned-add" data-nadd>${IC.plus||'+'} List item</button>${done.length?`<details class="donebox ned-done" ${S.ui.kDoneOpen?'open':''}><summary>${done.length} ticked item${done.length>1?'s':''}</summary>${done.map(row).join('')}</details>`:''}`;
  if(focusId){const i=M.querySelector(`[data-iid="${focusId}"] input`);if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}}
function addItemAfter(k,afterId){const it={id:nid(),title:'',done:false};const i=afterId?k.items.findIndex(x=>x.id===afterId):-1;
  if(i<0){const lastOpen=k.items.map(x=>!x.done).lastIndexOf(true);k.items.splice(lastOpen+1,0,it)}else k.items.splice(i+1,0,it);touchK(k);paintMain(it.id)}
function openK(id,isNew){const k=findK(id);if(!k)return;KE={id,isNew:!!isNew,reorder:false};const e=edEl();
  $('#nedTitle').value=k.title;paintTop();paintMain();
  if(!e.classList.contains('show')){histPush();e.classList.add('show');document.body.classList.add('noscroll')}
  /* measure the note only once the editor is visible; measured while hidden it came out 0 and long notes were cut off */
  requestAnimationFrame(()=>{const t=$('#nedText');if(t)grow(t)});
  if(isNew)(k.kind==='list'?addItemAfter(k,null):$('#nedText').focus());
  const M=$('#nedMain');
  M.oninput=ev=>{const r=ev.target.closest('.ned-row');if(!r)return;const it=k.items.find(x=>x.id===r.dataset.iid);if(it){it.title=ev.target.value;touchK(k)}};
  M.onkeydown=ev=>{const r=ev.target.closest('.ned-row');if(!r||ev.target.tagName!=='INPUT')return;
    if(ev.key==='Enter'){ev.preventDefault();addItemAfter(k,r.dataset.iid)}
    if(ev.key==='Backspace'&&!ev.target.value){ev.preventDefault();const idx=[...M.querySelectorAll('.ned-list .ned-row')].indexOf(r),prev=M.querySelectorAll('.ned-list .ned-row')[idx-1];k.items=k.items.filter(x=>x.id!==r.dataset.iid);touchK(k);paintMain(prev?.dataset.iid)}};
  M.onclick=ev=>{const r=ev.target.closest('.ned-row');
    if(ev.target.closest('[data-nadd]')){addItemAfter(k,null);return}
    if(r&&ev.target.closest('[data-nck]')){const it=k.items.find(x=>x.id===r.dataset.iid);it.done=!it.done;if(it.done)chime(990);touchK(k);paintMain();return}
    if(r&&ev.target.closest('[data-nmenu]'))itemMenuK(k,r.dataset.iid)};
  M.addEventListener('toggle',ev=>{if(ev.target.classList?.contains('ned-done')){S.ui.kDoneOpen=ev.target.open;save()}},true)}
function closeK(){const e=document.getElementById('noteEd');if(!e||!KE)return;const k=findK(KE.id);
  if(k){k.items=k.items.filter(i=>i.title.trim()||i.done);if(isEmptyK(k)){S.lists=S.lists.filter(x=>x!==k);if(!KE.isNew)toast('Empty note removed')}}
  clearTimeout(kSaveT);save();e.classList.remove('show');document.body.classList.remove('noscroll');KE=null;if(!backing)histPop();renderTodo()}
/* item ⋮: delete sits one tap deeper, with undo, so an old item is never lost by a stray tap */
function itemMenuK(k,iid){const it=k.items.find(x=>x.id===iid);if(!it)return;
  openSheet(`<h3>${esc(it.title||'Empty item')}</h3><button class="opt" id="kiTop">Move to top</button><button class="opt danger" id="kiDel">Delete item</button>`);
  $('#kiTop').onclick=()=>{k.items=[it,...k.items.filter(x=>x!==it)];touchK(k);closeSheet();paintMain()};
  $('#kiDel').onclick=()=>{const at=k.items.indexOf(it);k.items=k.items.filter(x=>x!==it);touchK(k);closeSheet();paintMain();
    toast(`Deleted “${esc(it.title||'item')}”`,{action:'Undo',onAction:()=>{if(!findK(k.id))return;k.items.splice(Math.min(at,k.items.length),0,it);touchK(k);if(KE?.id===k.id)paintMain()}})}}
/* ⋮ menu: colour, switch note/list, delete */
const kColorDots=cur=>`<div class="kdots">${KEEP_COLORS.map(([c,l])=>`<button type="button" class="kdot ${c===cur||(!c&&!cur)?'on':''} ${c?'':'plain'}" data-c="${c}" ${c?`data-kc="${c}"`:''} title="${l}" aria-label="${l}"></button>`).join('')}</div>`;
function moreK(){const k=findK(KE.id),other=k.kind==='note'?'list':'note';
  openSheet(`<h3>${KIND_NAMES[k.kind]}</h3><div class="fld">Background${kColorDots(k.color)}</div>
  <button class="opt" id="kSwap">Change to ${KIND_NAMES[other].toLowerCase()}<br><span class="sub">${other==='list'?'Each line becomes an item':'Items become lines of text'}</span></button>
  <button class="opt" id="kArc">${k.archived?'Unarchive':'Archive'}</button>
  <div class="act"><button class="ghost danger" id="kDel">Delete</button><span class="grow"></span><button class="yb" id="kOk">Done</button></div>`);
  $('#kArc').onclick=()=>{closeSheet();const kk=k;closeK();archiveK([kk])};
  sheet.querySelector('.kdots').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;k.color=b.dataset.c;sheet.querySelectorAll('.kdots [data-c]').forEach(x=>x.classList.toggle('on',x===b));touchK(k);paintTop()};
  $('#kSwap').onclick=()=>{if(other==='list'){k.items=k.text.split('\n').map(s=>s.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean).map(t=>({id:nid(),title:t,done:false}));k.text=''}else{k.text=k.items.map(i=>i.title).join('\n');k.items=[]}k.kind=other;touchK(k);closeSheet();paintMain()};
  $('#kDel').onclick=e=>{if(!e.currentTarget.dataset.sure){e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete';return}S.lists=S.lists.filter(x=>x!==k);save();closeSheet();const ed=document.getElementById('noteEd');ed.classList.remove('show');document.body.classList.remove('noscroll');KE=null;histPop();renderTodo()};
  $('#kOk').onclick=closeSheet}

/* ----- clicks ----- */
document.addEventListener('click',e=>{const nb=e.target.closest('[data-knew]');if(nb){if(scrim.classList.contains('show'))closeSheet();newK(nb.dataset.knew)}});
$('#todoList').addEventListener('click',e=>{if(S.todoView!=='lists')return;const c=e.target.closest('[data-kopen]');if(!c)return;
  if(kHeld){kHeld=false;return}/* the click that ends a long press */
  if(e.target.closest('[data-ksel]')||KSEL.size){toggleSelK(c.dataset.kopen);return}openK(c.dataset.kopen)});

/* ----- select notes (press and hold, or the tick on a computer) ----- */
let kHeld=false,kHoldT=null,kPtr='mouse';
$('#todoList').addEventListener('pointerdown',e=>{kPtr=e.pointerType;kHeld=false;if(S.todoView!=='lists'||e.pointerType==='mouse')return;const c=e.target.closest('.kcard');if(!c)return;
  const x=e.clientX,y=e.clientY;clearTimeout(kHoldT);
  const stop=()=>{clearTimeout(kHoldT);if(kHeld)setTimeout(()=>kHeld=false,400);removeEventListener('pointermove',mv);removeEventListener('pointerup',stop);removeEventListener('pointercancel',stop)};
  const mv=ev=>{if(Math.hypot(ev.clientX-x,ev.clientY-y)>8)stop()};
  addEventListener('pointermove',mv);addEventListener('pointerup',stop);addEventListener('pointercancel',stop);
  kHoldT=setTimeout(()=>{kHeld=true;addSelK(c.dataset.kopen);try{navigator.vibrate?.(12)}catch(x){}},KHOLD_MS)});
$('#todoList').addEventListener('contextmenu',e=>{if(S.todoView==='lists'&&e.target.closest('.kcard')&&kPtr!=='mouse')e.preventDefault()});
function addSelK(id){if(KSEL.has(id))return;KSEL.add(id);paintSelK()}
function toggleSelK(id){KSEL.has(id)?KSEL.delete(id):KSEL.add(id);paintSelK()}
function clearSelK(){if(!KSEL.size)return;KSEL.clear();paintSelK()}
/* the bar that replaces the header while notes are selected: ✕ count · pin · colour · ⋮ (make a copy, delete) */
function selBarK(){let b=document.getElementById('kSelBar');if(b)return b;b=document.createElement('div');b.id='kSelBar';b.className='kselbar';b.hidden=true;
  b.innerHTML=`<button class="ib" id="kSelX" aria-label="Clear selection">${IC.x}</button><b id="kSelN"></b><span class="grow"></span>
  <button class="ib" id="kSelPin" aria-label="Pin"><svg class="ico" viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3-1-6zM12 13v7"/></svg></button>
  <button class="ib" id="kSelCol" aria-label="Background colour"><svg class="ico" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.2-4-7.6-9-7.6z"/><circle cx="7.5" cy="11" r="1.1" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1.1" fill="currentColor"/><circle cx="15" cy="7.5" r="1.1" fill="currentColor"/></svg></button>
  <button class="ib" id="kSelArc" aria-label="Archive">${ARC_IC}</button>
  <button class="ib" id="kSelMore" aria-label="More">${IC.more}</button>
  <div class="menu" id="kSelMenu" hidden><button data-km="copy">Make a copy</button><button data-km="del" class="danger">Delete</button></div>`;
  document.body.appendChild(b);/* on the page itself, so it always spans the full width */
  $('#kSelX').onclick=clearSelK;
  $('#kSelPin').onclick=()=>{const ks=[...KSEL].map(findK).filter(Boolean),all=ks.every(k=>k.pinned);ks.forEach(k=>{k.pinned=!all});save();toast(all?`Unpinned ${ks.length>1?ks.length+' notes':'note'}`:`Pinned ${ks.length>1?ks.length+' notes':'note'}`);KSEL.clear();paintK()};
  $('#kSelArc').onclick=()=>archiveK([...KSEL].map(findK).filter(Boolean));
  $('#kSelCol').onclick=()=>{const ks=[...KSEL].map(findK).filter(Boolean),cur=ks.every(k=>k.color===ks[0].color)?ks[0].color:null;
    openSheet(`<h3>Background</h3>${kColorDots(cur)}<div class="act"><span class="grow"></span><button class="yb" id="kcOk">Done</button></div>`);
    sheet.querySelector('.kdots').onclick=e=>{const d=e.target.closest('[data-c]');if(!d)return;ks.forEach(k=>{k.color=d.dataset.c;k.updated=Date.now()});save();sheet.querySelectorAll('.kdots [data-c]').forEach(x=>x.classList.toggle('on',x===d));paintK()};
    $('#kcOk').onclick=()=>{closeSheet();clearSelK()}};
  const menu=$('#kSelMenu');$('#kSelMore').onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden};
  document.addEventListener('click',e=>{if(!menu.hidden&&!e.target.closest('#kSelMenu,#kSelMore'))menu.hidden=true});
  menu.onclick=e=>{const m=e.target.closest('[data-km]')?.dataset.km;if(!m)return;menu.hidden=true;const ks=[...KSEL].map(findK).filter(Boolean);
    if(m==='copy'){ks.forEach(k=>{const c=JSON.parse(JSON.stringify(k));c.id=nid();c.items.forEach(i=>i.id=nid());c.created=c.updated=Date.now();S.lists.splice(S.lists.indexOf(k)+1,0,c)});save();toast(ks.length>1?`Copied ${ks.length} notes`:'Note copied');KSEL.clear();renderLists()}
    if(m==='del'){const keep=S.lists.slice();S.lists=S.lists.filter(k=>!KSEL.has(k.id));save();KSEL.clear();renderLists();
      toast(ks.length>1?`Deleted ${ks.length} notes`:`Deleted “${esc(ks[0].title||'note')}”`,{action:'Undo',onAction:()=>{const gone=new Set(ks.map(k=>k.id)),now=new Set(S.lists.map(k=>k.id));S.lists=[...keep.filter(k=>now.has(k.id)||gone.has(k.id)),...S.lists.filter(k=>!keep.includes(k))];save();renderLists()}})}};
  addEventListener('keydown',e=>{if(e.key==='Escape'&&KSEL.size&&!scrim.classList.contains('show'))clearSelK()});
  return b}
function paintSelK(){const on=KSEL.size>0&&S.todoView==='lists';[...KSEL].forEach(id=>{if(!findK(id))KSEL.delete(id)});
  document.querySelectorAll('#todoList .kcard').forEach(c=>c.classList.toggle('sel',KSEL.has(c.dataset.kopen)));
  document.getElementById('todoList')?.classList.toggle('kselecting',on);const b=selBarK();b.hidden=!on;if(!on){$('#kSelMenu').hidden=true;return}
  $('#kSelN').textContent=KSEL.size;const ks=[...KSEL].map(findK).filter(Boolean);$('#kSelPin').setAttribute('aria-label',ks.every(k=>k.pinned)?'Unpin':'Pin');$('#kSelPin').classList.toggle('on',ks.every(k=>k.pinned));const allA=ks.every(k=>k.archived);$('#kSelArc').setAttribute('aria-label',allA?'Unarchive':'Archive');$('#kSelArc').classList.toggle('on',allA)}

/* ----- reorder notes: hold and drag (custom order only, not while searching) ----- */
dragSort($('#todoList'),{rowSel:'.kcard',canStart:()=>S.todoView==='lists'&&(S.ui.kSort||'custom')==='custom'&&!KQ.trim(),
  findList:(y,row)=>row.closest('.kgrid'),
  before:row=>{clearTimeout(kHoldT);if(kPtr!=='mouse'){kHeld=true;addSelK(row.dataset.kopen)}},
  onDrop:(row,gr)=>{/* reading order of what's on screen: top to bottom, then left to right, per group (pinned, others) */
    const order=g=>[...g.querySelectorAll('.kcard')].map(c=>({id:c.dataset.kopen,r:c.getBoundingClientRect()})).sort((a,b)=>Math.abs(a.r.top-b.r.top)>8?a.r.top-b.r.top:a.r.left-b.r.left).map(x=>x.id);
    const ids=[...document.querySelectorAll('#kWrap .kgrid')].flatMap(order);const seen=new Set(ids);
    S.lists=[...ids.map(findK).filter(Boolean),...S.lists.filter(k=>!seen.has(k.id))];save();
    /* the columns are rebuilt in the new order; every card glides from where it was (the dropped one from where you let go) */
    const was=new Map([...document.querySelectorAll('#kWrap .kcard')].map(c=>[c.dataset.kopen,c===row&&gr?gr:c.getBoundingClientRect()]));paintK();
    const cards=[...document.querySelectorAll('#kWrap .kcard')].filter(c=>{const b=was.get(c.dataset.kopen);if(!b)return false;const a=c.getBoundingClientRect(),dx=b.left-a.left,dy=b.top-a.top;
      if(Math.abs(dx)<1&&Math.abs(dy)<1)return false;c.style.transition='none';c.style.transform=`translate(${dx}px,${dy}px)`;return true});
    if(cards.length){document.body.offsetWidth;requestAnimationFrame(()=>cards.forEach(c=>{c.style.transition='transform .28s cubic-bezier(.2,.8,.2,1)';c.style.transform='';setTimeout(()=>c.style.transition='',320)}))}}});

addEventListener('resize',()=>{const t=document.getElementById('nedText');if(t&&t.offsetParent)grow(t)});
