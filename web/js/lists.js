/* ---------- lists and notes (To-do › Lists), Keep-style ----------
   Cards in a grid. Tap one to open it full screen: a big title, then free text (note) or a checklist (list).
   Everything saves as you type. Lists never show in Today, Calendar or Progress and are not sent to Google Calendar. */
const KIND_NAMES={note:'Note',list:'List'};
const CARD_ITEMS=10;         /* checklist lines shown on a card */
const SAVE_DELAY_MS=400;
const KCOLORS=['',...PAL];   /* '' = plain card */

const findK=id=>S.lists.find(l=>l.id===id);
/* older entries used "name"; keep them working */
S.lists.forEach(l=>{if(l.title===undefined){l.title=l.name||'';delete l.name}l.items=l.items||[];l.text=l.text||''});
const isEmptyK=k=>!k.title.trim()&&!k.text.trim()&&!k.items.some(i=>i.title.trim());

/* ----- grid ----- */
function kCard(k){const open=k.items.filter(i=>!i.done),done=k.items.length-open.length;
  const body=k.kind==='note'?(k.text?`<p class="kx">${esc(k.text)}</p>`:'')
    :`<ul class="kl">${open.slice(0,CARD_ITEMS).map(i=>`<li><span class="kb" aria-hidden="true"></span>${esc(i.title)}</li>`).join('')}</ul>${open.length>CARD_ITEMS?`<span class="kmore">+ ${open.length-CARD_ITEMS} more</span>`:''}${done?`<span class="kmore">+ ${done} ticked item${done>1?"s":""}</span>`:''}`;
  return `<button class="kcard ${k.color?'tint':''}" data-kopen="${k.id}" style="${k.color?`--kc:${esc(k.color)}`:''}">${k.title?`<b class="kt">${esc(k.title)}</b>`:''}${body||'<span class="kmore">Empty</span>'}</button>`}
function renderLists(){const L=$('#todoList');$('#catChips').style.display='none';
  const n=S.lists.length;$('#tSub').textContent=n?`${n} note${n>1?'s':''} and list${n>1?'s':''}`:'Notes and lists';
  if(!n){L.innerHTML=`<div class="empty lempty2"><b>Notes and lists</b><span>Books to read, anime to watch, ideas. No dates, so they never crowd your to-do.</span><div class="act" style="margin:4px 0 0"><button class="yb" data-knew="note">+ Note</button><button class="ghost" data-knew="list">+ List</button></div></div>`;return}
  const pin=S.lists.filter(k=>k.pinned),rest=S.lists.filter(k=>!k.pinned);
  L.innerHTML=(pin.length?`<div class="k2 kh">Pinned</div>${kGrid(pin)}${rest.length?'<div class="k2 kh">Others</div>':''}`:'')+kGrid(rest)}
/* Keep-style masonry: each card goes to the shortest column, so reading order runs left to right */
const kCols=()=>matchMedia('(min-width:1600px)').matches?5:matchMedia('(min-width:1200px)').matches?4:matchMedia('(min-width:760px)').matches?3:2;
const kWeight=k=>2+(k.kind==='note'?Math.min(String(k.text||'').split('\n').length,10):Math.min(k.items.filter(i=>!i.done).length,CARD_ITEMS)+1);
function kGrid(arr){const n=kCols(),cols=Array.from({length:n},()=>({h:0,html:''}));
  arr.forEach(k=>{const c=cols.reduce((a,b)=>b.h<a.h?b:a);c.h+=kWeight(k);c.html+=kCard(k)});
  return `<div class="kgrid">${cols.map(c=>`<div class="kcol">${c.html}</div>`).join('')}</div>`}
addEventListener('resize',()=>{if(S.todoView==='lists'&&document.querySelector('.kgrid')&&document.querySelectorAll('.kgrid>.kcol').length!==kCols())renderLists()});
function newK(kind){const k={id:nid(),title:'',kind,color:'',text:'',items:[],pinned:false,updated:Date.now()};S.lists.unshift(k);openK(k.id,true)}
function addChooserK(){openSheet(`<h3>New</h3><button class="opt" data-knew="note">Note<br><span class="sub">Free text, like ideas or a journal</span></button><button class="opt" data-knew="list">List<br><span class="sub">Items you tick off, like books to read</span></button>`)}

/* ----- full-screen editor ----- */
let KE=null;/* {id,isNew} */
function edEl(){let e=document.getElementById('noteEd');if(e)return e;e=document.createElement('div');e.id='noteEd';e.className='noteed';e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label','Note');
  e.innerHTML=`<div class="ned-top"><button class="ib" id="nedBack" aria-label="Back">${IC.chevL}</button><span class="grow"></span><button class="ib" id="nedSort" aria-label="Reorder items">${IC.sort}</button><button class="ib" id="nedPin" aria-label="Pin"></button><button class="ib" id="nedMore" aria-label="More options"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="19" r="1.3" fill="currentColor"/></svg></button></div>
  <div class="ned-body"><input id="nedTitle" class="ned-title" placeholder="Title" aria-label="Title" autocomplete="off"><div id="nedMain"></div></div>
  <div class="ned-foot" id="nedFoot"></div>`;document.body.appendChild(e);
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
function paintTop(){const k=findK(KE.id),e=edEl();e.style.setProperty('--kc',k.color||'transparent');e.classList.toggle('tint',!!k.color);
  $('#nedPin').innerHTML=`<svg class="ico" viewBox="0 0 24 24" ${k.pinned?'style="fill:currentColor"':''}><path d="M9 4h6l-1 6 3 3H7l3-3-1-6zM12 13v7"/></svg>`;$('#nedPin').setAttribute('aria-pressed',!!k.pinned);$('#nedPin').setAttribute('aria-label',k.pinned?'Unpin':'Pin');
  const sb=$('#nedSort'),isList=k.kind==='list';sb.hidden=!isList;sb.classList.toggle('on',!!KE.reorder);sb.setAttribute('aria-pressed',!!KE.reorder);sb.setAttribute('aria-label',KE.reorder?'Done reordering':'Reorder items');sb.innerHTML=KE.reorder?IC.check:IC.sort;e.classList.toggle('reorder',!!KE.reorder&&isList);
  $('#nedFoot').textContent=KE.reorder&&isList?'Drag ⠿ to reorder, then tap ✓':!k.updated?'':`Edited ${new Date(k.updated).toLocaleString([], {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`}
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
function moreK(){const k=findK(KE.id),other=k.kind==='note'?'list':'note';
  openSheet(`<h3>${KIND_NAMES[k.kind]}</h3><div class="fld">Colour<div class="lcols">${KCOLORS.map(c=>`<button type="button" class="cdotb ${c===k.color?'on':''} ${c?'':'plain'}" data-c="${c}" style="${c?`background:${c}`:''}" aria-label="${c?'Colour':'No colour'}"></button>`).join('')}</div></div>
  <button class="opt" id="kSwap">Change to ${KIND_NAMES[other].toLowerCase()}<br><span class="sub">${other==='list'?'Each line becomes an item':'Items become lines of text'}</span></button>
  <div class="act"><button class="ghost danger" id="kDel">Delete</button><span class="grow"></span><button class="yb" id="kOk">Done</button></div>`);
  sheet.querySelector('.lcols').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;k.color=b.dataset.c;sheet.querySelectorAll('.lcols [data-c]').forEach(x=>x.classList.toggle('on',x===b));touchK(k);paintTop()};
  $('#kSwap').onclick=()=>{if(other==='list'){k.items=k.text.split('\n').map(s=>s.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean).map(t=>({id:nid(),title:t,done:false}));k.text=''}else{k.text=k.items.map(i=>i.title).join('\n');k.items=[]}k.kind=other;touchK(k);closeSheet();paintMain()};
  $('#kDel').onclick=e=>{if(!e.currentTarget.dataset.sure){e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete';return}S.lists=S.lists.filter(x=>x!==k);save();closeSheet();const ed=document.getElementById('noteEd');ed.classList.remove('show');document.body.classList.remove('noscroll');KE=null;histPop();renderTodo()};
  $('#kOk').onclick=closeSheet}

/* ----- clicks ----- */
document.addEventListener('click',e=>{const nb=e.target.closest('[data-knew]');if(nb){if(scrim.classList.contains('show'))closeSheet();newK(nb.dataset.knew)}});
$('#todoList').addEventListener('click',e=>{if(S.todoView!=='lists')return;const c=e.target.closest('[data-kopen]');if(c)openK(c.dataset.kopen)});

addEventListener('resize',()=>{const t=document.getElementById('nedText');if(t&&t.offsetParent)grow(t)});
