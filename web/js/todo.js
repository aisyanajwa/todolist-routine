/* the round plus Todoist uses for "Add task" */
const PLUS_C='<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>';
/* ---------- to-do ---------- */
const tSort=(a,b)=>prank(a.prio)-prank(b.prio)||(a.date||'9999').localeCompare(b.date||'9999')||(a.time||'99').localeCompare(b.time||'99');
function taskRow(x,showSec,noPrio,o={}){const t=today(),c=cat(x.cat),late=x.date&&x.date<t&&!x.done,p=noPrio?null:PRIO[x.prio];
  return `<div class="task ${x.done?'done':''}" data-id="${x.id}"><button class="ck ${x.done?'on':''}" data-ck="${x.id}" aria-label="Mark done">${x.done?IC.check:''}</button><button class="tb" data-ed="${x.id}"><div class="tt">${esc(x.title)}</div><div class="tm">${p?`<span class="pr" style="color:${p.c}">${p.l}</span>`:''}${showSec?`<span class="tsec"><span class="cdot" style="background:${esc(c.color)}"></span>${esc(c.name)}</span>`:''}${x.date?(o.inToday&&x.date===t?(x.time&&!o.noTime?`<span class="tdate">${esc(x.time)}</span>`:''):`<span class="tdate ${late?'late':x.date===t?'tod':''}">${x.rep?IC.repeat:''}${dLabel(x.date)}${x.time?' '+esc(x.time):''}</span>`):''}${x.dur?`<span class="tdur">${short(x.dur*60000)}</span>`:''}</div></button>${x.gid?`<span class="gsync" title="Synced to Google Calendar" role="img" aria-label="Synced to Google Calendar">${IC.gcal}</span>`:''}</div>`}
/* on a computer, Lists is its own page in the sidebar: its own title and New button, no To-do view switch */
function paintTodoHead(){const page=S.todoView==='lists'&&isDesk(),v=$('#v-todo');v.classList.toggle('listpage',page);
  v.querySelector('header h1').textContent=page?'Notes':'To-do';$('#addTodo').lastChild.textContent=page?'New':'Task';$('#addTodo').setAttribute('aria-label',page?'New note or list':'New task')}
matchMedia('(min-width:1024px)').addEventListener?.('change',()=>{if(S.tab==='todo')renderTodo()});
function renderTodo(){paintTodoHead();$('#todoList').dataset.v=S.todoView;if(S.todoView!=='lists'&&typeof paintSelK==='function'&&document.getElementById('kSelBar')){KSEL.clear();paintSelK()}
  const t=today(),V=S.todoView;
  document.querySelectorAll('#todoView button').forEach(b=>b.classList.toggle('on',b.dataset.v===V));
  if(V==='lists'){renderLists();return}
  const open=S.todos.filter(x=>liveT(x)&&!x.done&&!x.hideTodo),late=open.filter(x=>x.date&&x.date<t).length;
  /* what each group shows: open tasks, plus completed ones in their place unless hidden */
  const shown=S.todos.filter(x=>liveT(x)&&!x.hideTodo&&(!x.done||!S.hideDone));
  $('#tSub').textContent=`${open.length} open${late?` · ${late} need attention`:''}`;
  const chips=$('#catChips');
  if(V==='sections'){chips.style.display='none'}else{chips.style.display='flex';const f=S.filter;
    chips.innerHTML=[`<button class="pill ${f==='all'?'on':''}" data-f="all">All</button>`,...liveCats().map(c=>`<button class="pill ${f===c.id?'on':''}" data-f="${c.id}"><span class="cdot" style="background:${esc(c.color)}"></span>${esc(c.name)}</button>`)].join('')}
  /* on a computer every group is a column of a board you can scroll sideways, like Todoist */
  const board=isDesk();$('#todoList').dataset.board=board?'1':'';
  let h='';
  if(V==='sections'){
    const live=liveCats(),secHtml=live.map(c=>{const items=shown.filter(x=>x.cat===c.id),nOpen=items.filter(x=>!x.done).length;const col=S.collapsed[c.id];
      return `<div class="secw" data-cat="${c.id}"><div class="grp"><span class="sdot" style="background:${esc(c.color)}"></span><h2>${esc(c.name)}</h2><span class="c">${nOpen}</span><span class="sp"></span><button class="tg" data-addsec="${c.id}" aria-label="Add task to ${esc(c.name)}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M12 5v14M5 12h14"/></svg></button><button class="tg ${col?'shut':''}" data-col="${c.id}" aria-label="${col?'Expand':'Collapse'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><button class="more" data-sec="${c.id}" aria-label="Section options">${IC.more}</button></div>
      ${col?'':`<div class="tlist" data-cat="${c.id}">${items.map(x=>taskRow(x,false)).join('')}</div>${board?`<button class="badt" data-addsec="${c.id}">${PLUS_C}<span>Add task</span></button>`:items.length?'':`<button class="empty2" data-addsec="${c.id}">No tasks yet · tap + to add</button>`}`}</div>`});
    /* between two columns: hover shows a line with "Add section", click names a new section right there (like Todoist) */
    const gap=i=>`<button class="badd" data-addat="${i}" aria-label="Add a section here"><span>Add section</span></button>`;
    h=board?`<div class="board">${secHtml.map((x,i)=>(i?gap(S.cats.indexOf(live[i])):'')+x).join('')}<button class="bnew" id="newSec">+ New section</button>${arcCount()?`<button class="bnew" id="arcSecs">Archived (${arcCount()})</button>`:''}</div>`:secHtml.join('')+`<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="ghost" id="newSec">+ New section</button>${arcCount()?`<button class="ghost" id="arcSecs">Archived sections (${arcCount()})</button>`:''}</div>`;
  }else{
    /* a completed task with a past date shows under Today if it was done today, otherwise only in Sections and By priority */
    const list=shown.filter(x=>(S.filter==='all'||x.cat===S.filter)&&!(V==='timeline'&&x.done&&x.date&&x.date<t&&x.doneAt!==t));
    const when=x=>x.done&&x.date&&x.date<t?t:x.date;
    const G=V==='timeline'?[['Needs attention',list.filter(x=>when(x)&&when(x)<t),1],['Today',list.filter(x=>when(x)===t)],['Upcoming',list.filter(x=>when(x)>t)],['No date',list.filter(x=>!x.date)]]
      :[['High',list.filter(x=>x.prio==='asap')],['Medium',list.filter(x=>x.prio==='soon')],['Low',list.filter(x=>x.prio==='chill')],['No priority',list.filter(x=>!PRIO[x.prio])]];
    const srt=V==='timeline'?(a,b)=>(a.date||'9').localeCompare(b.date||'9')||(a.time||'99').localeCompare(b.time||'99')||prank(a.prio)-prank(b.prio):tSort;
    if(board)h=`<div class="board">${G.map(([n,arr,o],gi)=>`<div class="bcol" data-g="${gi}"><div class="grp ${o?'over':''}"><h2>${n}</h2><span class="c">${arr.filter(x=>!x.done).length}</span>${o&&arr.some(x=>!x.done)?'<button class="lk mvtoday" data-mvtoday>Move to today</button>':''}</div><div class="tlist" data-g="${gi}">${arr.sort(srt).map(x=>taskRow(x,S.filter==='all',V==='priority')).join('')}</div>${arr.length?'':'<p class="bempty">Nothing here</p>'}${(V==='timeline'&&gi===0)?'':`<button class="badt" data-addg="${gi}">${PLUS_C}<span>Add task</span></button>`}</div>`).join('')}</div>`;
    else h=G.filter(g=>g[1].length).map(([n,arr,o])=>`<div class="grp ${o?'over':''}"><h2>${n}</h2><span class="c">${arr.filter(x=>!x.done).length}</span>${o&&arr.some(x=>!x.done)?'<button class="lk mvtoday" data-mvtoday>Move to today</button>':''}</div>${arr.sort(srt).map(x=>taskRow(x,S.filter==='all',V==='priority')).join('')}`).join('')||'<div class="empty">All clear here.</div>';
  }
  $('#todoList').innerHTML=h;fitBoard();
}
$('#todoView').onclick=e=>{const b=e.target.closest('[data-v]');if(b){S.todoView=b.dataset.v;if(b.dataset.v!=='lists')S.todoLast=b.dataset.v;save();renderTodo();paintNav()}};
$('#catChips').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){S.filter=b.dataset.f;save();renderTodo()}});
$('#todoList').addEventListener('click',e=>{const as=e.target.closest('[data-addsec]');if(as){editTodo(null,{cat:as.dataset.addsec});return}const c=e.target.closest('[data-ck]'),ed=e.target.closest('[data-ed]'),col=e.target.closest('[data-col]'),sec=e.target.closest('[data-sec]');
  if(c){const x=S.todos.find(y=>y.id===c.dataset.ck);if(x.rep&&x.date&&!x.done){rollTask(x);save();gPushTask(x);render();return}x.done=!x.done;x.doneAt=x.done?today():'';logActivity('task',x.done?1:-1);if(x.done)chime(990);save();gPushTask(x);const row=c.closest('.task');if(x.done&&row&&S.hideDone){c.classList.add('on');c.innerHTML=IC.check;row.style.height=row.offsetHeight+'px';row.classList.add('leaving');setTimeout(()=>{row.classList.add('gone')},260);setTimeout(render,520)}else render()}
  if(ed)editTodo(ed.dataset.ed);
  if(col){const id=col.dataset.col,body=()=>document.querySelectorAll(`#todoList .secw[data-cat="${id}"]>.tlist,#todoList .secw[data-cat="${id}"]>.empty2`);
    toggleBlock(body,!S.collapsed[id],()=>{S.collapsed[id]=!S.collapsed[id];save();renderTodo()})}
  if(sec)sectionMenu(sec.dataset.sec);
  if(e.target.id==='newSec')sectionMenu(null);
  const ad=e.target.closest('[data-addat]');if(ad)inlineSection(ad,+ad.dataset.addat);
  const ag=e.target.closest('[data-addg]');if(ag){const g=+ag.dataset.addg;editTodo(null,S.todoView==='priority'?{prio:BOARD_PRIO[g]}:{date:g===1?today():g===2?addDays(today(),1):''})}
  if(e.target.id==='clrDone'){S.todos=S.todos.filter(x=>!x.done);save();renderTodo()}});
/* moving a section: its tasks fold away while you drag, then slide back open */
dragSort($('#todoList'),{rowSel:'.secw',skip:'.task,.tlist,.empty2,.donebox,.bnew',canStart:()=>S.todoView==='sections',findList:()=>$('#todoList .board')||$('#todoList'),
  before:row=>row.classList.add('secdrag'),/* only the header moves; its tasks fold away */
  onDrop:()=>{const moved=isDesk()?null:document.querySelector('#todoList .secw.secdrag')?.dataset.cat;const ids=[...document.querySelectorAll('#todoList .secw')].map(e=>e.dataset.cat);S.cats.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));save();renderTodo();if(moved)slide(document.querySelectorAll(`#todoList .secw[data-cat="${moved}"]>.tlist,#todoList .secw[data-cat="${moved}"]>.empty2`),true)}});
dragSort($('#todoList'),{rowSel:'.task',canStart:()=>S.todoView==='sections',findList:(y,row,x)=>{const secs=[...document.querySelectorAll('#todoList .secw')];if(!secs.length)return null;return nearestEl(secs,x,y).querySelector('.tlist')},
  onDrop:()=>{const order=[];document.querySelectorAll('#todoList .tlist').forEach(tl=>tl.querySelectorAll('.task').forEach(r=>{const t=S.todos.find(x=>x.id===r.dataset.id);if(t){t.cat=tl.dataset.cat;order.push(t)}}));S.todos=[...order,...S.todos.filter(t=>!order.includes(t))];save();renderTodo()}});
$('#todoList').addEventListener('keydown',e=>{const i=e.target.closest('[data-qadd]');if(!i||e.key!=='Enter')return;const v=i.value.trim();if(!v)return;S.todos.push({id:nid(),title:v,cat:i.dataset.qadd,prio:'',date:'',time:'',dur:0,done:false,doneAt:'',gid:''});save();renderTodo();const n=document.querySelector(`[data-qadd="${i.dataset.qadd}"]`);n&&n.focus()});
$('#addTodo').onclick=()=>{if(S.todoView!=='lists')return editTodo(null);addChooserK()};
function sectionMenu(id,after){const s=S.cats.find(x=>x.id===id);const isNew=!s;const d=s?{...s}:{id:nid(),name:'',color:PAL[S.cats.length%PAL.length]};const n=s?S.todos.filter(x=>x.cat===s.id).length:0;
  const target=after?SH2:SH;
  target.open(`<h3>${isNew?'New section':'Edit section'}</h3><label class="fld">Name<input id="cName" value="${esc(d.name)}" placeholder="e.g. Side project" data-focus></label>
  <div class="fld">Colour<div style="display:flex;gap:8px;flex-wrap:wrap">${PAL.map(c=>`<button data-c="${c}" aria-label="Colour ${c}" style="width:40px;height:40px;border-radius:12px;background:${c};outline:${c===d.color?'3px solid var(--ink)':'0'};outline-offset:2px"></button>`).join('')}</div></div>
  ${!isNew&&S.subjects.length?`<label class="fld">Add to Focus goes to<select id="cSubj"><option value="">Ask each time</option>${S.subjects.map(u=>`<option value="${u.id}" ${S.secSubj?.[id]===u.id?'selected':''}>${esc(u.name)}</option>`).join('')}</select></label>`:''}
  ${isNew?'':`<div class="act secacts"><button class="ghost" id="cUp">Move up</button><button class="ghost" id="cDown">Move down</button><button class="ghost" id="cArc">Archive</button></div>`}
  <div class="act">${isNew?'':`<button class="ghost danger" id="cDel">Delete${n?` (+${n} tasks)`:''}</button>`}<span class="grow"></span><button class="yb" id="cOk">Save</button></div>`);
  const root=after?sheet2:sheet;
  root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{d.color=b.dataset.c;root.querySelectorAll('[data-c]').forEach(x=>x.style.outline=x===b?'3px solid var(--ink)':'0')});
  const mv=k=>{const i=S.cats.findIndex(x=>x.id===id),j=i+k;if(j<0||j>=S.cats.length)return;[S.cats[i],S.cats[j]]=[S.cats[j],S.cats[i]];save();render()};
  if(!isNew){$('#cUp').onclick=()=>mv(-1);$('#cDown').onclick=()=>mv(1);root.querySelector('#cArc').onclick=()=>{target.close();archiveSec(id,true)};
    $('#cDel').onclick=e=>{if(e.currentTarget.dataset.sure){S.cats=S.cats.filter(x=>x.id!==id);S.todos=S.todos.filter(x=>x.cat!==id);save();target.close();render()}else{e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete'}}}
  root.querySelector('#cOk').onclick=()=>{d.name=root.querySelector('#cName').value.trim();if(!d.name)return;const cs=root.querySelector('#cSubj');if(cs){S.secSubj=S.secSubj||{};if(cs.value)S.secSubj[id]=cs.value;else delete S.secSubj[id]}if(isNew)S.cats.push(d);else Object.assign(s,d);save();target.close();render();after&&after(d)}}
function editTodo(id,preset){const x=S.todos.find(y=>y.id===id);const d=x?{...x}:{id:nid(),title:'',cat:S.todoView!=='sections'&&S.filter!=='all'?S.filter:S.cats[0]?.id||'',prio:'',date:'',time:'',dur:0,done:false,doneAt:'',gid:'',...(preset||{})};
  const draw=()=>{openSheet(`<h3>${x?'Edit task':'New task'}</h3><label class="fld">Title<input id="tTitle" value="${esc(d.title)}" placeholder="e.g. Revise chapter 4" ${x?'':'data-focus'}></label>
  <label class="fld">Section<select id="tCat">${S.cats.filter(c=>!c.archived||c.id===d.cat).map(c=>`<option value="${c.id}" ${c.id===d.cat?'selected':''}>${esc(c.name)}</option>`).join('')}<option value="__new">+ New section…</option></select></label>
  <div class="fld">Priority<div class="tog" id="tPrio">${[['','None'],['chill','Low'],['soon','Medium'],['asap','High']].map(([k,l])=>`<button data-p="${k}" class="${d.prio===k?'on':''}">${l}</button>`).join('')}</div></div>
  <div class="two"><label class="fld">Due date<input id="tDate" type="date" value="${esc(d.date)}"></label><label class="fld">Time (optional)<input id="tTime" type="time" value="${esc(d.time)}"></label></div>
  ${repField(d.rep,d.date||today())}
  <label class="fld">Duration on calendar (min)<input id="tDur" type="number" min="0" step="15" value="${d.dur||''}" placeholder="30"></label>
  <div class="setc" style="margin-top:4px"><label class="srx"><span>Show in To-do list<small>Turn off to keep it on the calendar only</small></span><input type="checkbox" class="swi" id="tShow" ${d.hideTodo?'':'checked'}></label></div>
  ${gCan()?'<p class="note" style="margin-top:0">Tasks with a date are synced to Google Calendar.</p>':''}
  <div class="act">${x?'<button class="ghost danger" id="tDel">Delete</button>':''}${x&&!x.rep?'<button class="ghost" id="tFocus">Add to Focus</button>':''}<span class="grow"></span><button class="ghost" id="tNoDate">No date</button><button class="yb" id="tSave">Save</button></div>`);
  const repPaint=bindRep(d,()=>$('#tDate').value||today());$('#tDate').addEventListener('change',()=>repPaint&&repPaint());
  const grab=()=>{d.title=$('#tTitle').value;d.date=$('#tDate').value;d.time=$('#tTime').value;d.dur=+$('#tDur').value||0;d.hideTodo=!$('#tShow').checked};
  $('#tCat').onchange=e=>{if(e.target.value==='__new'){grab();sectionMenu(null,c=>{d.cat=c.id;draw()});e.target.value=d.cat}else d.cat=e.target.value};
  $('#tPrio').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;d.prio=b.dataset.p;$('#tPrio').querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===b))};
  $('#tNoDate').onclick=()=>{$('#tDate').value='';$('#tTime').value='';d.rep=null;repPaint&&repPaint()};
  if(x&&!x.rep)$('#tFocus').onclick=()=>addToFocus(x);
  if(x)$('#tDel').onclick=()=>{S.todos=S.todos.filter(y=>y.id!==x.id);save();closeSheet();render();if(x.gid)gDelete(x.gid)};
  $('#tSave').onclick=()=>{grab();d.title=d.title.trim();if(!d.title){$('#tTitle').focus();return}if(d.rep&&!d.date)d.date=today();if(!d.date)d.time='';
    const i=S.todos.findIndex(y=>y.id===d.id);let obj;if(i<0){obj={...d};S.todos.push(obj)}else{Object.assign(S.todos[i],d);obj=S.todos[i]}save();closeSheet();render();gPushTask(obj)}};
  draw()}


/* board (computer): drag a task to another column to change its date or priority */
const BOARD_DATE=[/* Overdue */null,/* Today */()=>today(),/* Upcoming */x=>x.date&&x.date>today()?x.date:addDays(today(),1),/* No date */()=>''];
const BOARD_PRIO=['asap','soon','chill',''];
dragSort($('#todoList'),{rowSel:'.task',canStart:()=>isDesk()&&(S.todoView==='timeline'||S.todoView==='priority'),
  findList:(y,row,x)=>{const cols=[...document.querySelectorAll('#todoList .bcol')];if(!cols.length)return null;return nearestEl(cols,x,y).querySelector('.tlist')},
  onDrop:()=>{const pushed=[];document.querySelectorAll('#todoList .bcol .tlist').forEach(tl=>{const g=+tl.dataset.g;tl.querySelectorAll('.task').forEach(r=>{const t=S.todos.find(x=>x.id===r.dataset.id);if(!t)return;
      if(S.todoView==='priority'){if((t.prio||'')!==BOARD_PRIO[g]){t.prio=BOARD_PRIO[g];pushed.push(t)}return}
      const f=BOARD_DATE[g];if(!f)return;/* Overdue only keeps what is already late */
      const nd=f(t);if(nd!==t.date){t.date=nd;if(!nd)t.time='';pushed.push(t)}})});
    if(pushed.length){save();pushed.forEach(t=>{try{gPushTask(t)}catch(e){}})}renderTodo()}});

function inlineSection(at,idx){document.querySelector('#todoList .bform')?.remove();
  const f=document.createElement('div');f.className='bform';f.innerHTML=`<input placeholder="Name this section" aria-label="Section name" maxlength="60"><div class="act" style="margin-top:8px"><span class="grow"></span><button class="ib" data-bx aria-label="Cancel">${IC.x}</button><button class="yb" data-bok>Add</button></div>`;
  at.replaceWith(f);const inp=f.querySelector('input');inp.focus();
  const done=ok=>{const v=inp.value.trim();if(ok&&v){S.cats.splice(idx,0,{id:nid(),name:v,color:PAL[S.cats.length%PAL.length]});save()}renderTodo()};
  f.querySelector('[data-bok]').onclick=()=>done(true);f.querySelector('[data-bx]').onclick=()=>done(false);
  inp.onkeydown=e=>{if(e.key==='Enter')done(true);else if(e.key==='Escape')done(false)}}

/* the board reaches the bottom of the window, so the "Add section" line runs top to bottom with its label in the middle,
   whatever the text size (the page is scaled by --z, so window pixels are divided by it) */
function fitBoard(){const b=document.querySelector('#todoList .board');if(!b)return;const z=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z'))||1;
  const top=b.getBoundingClientRect().top+scrollY;b.style.minHeight=Math.max(200,(innerHeight-top)/z)+'px'}
addEventListener('resize',()=>{if(S.tab==='todo')fitBoard()});

/* ---------- archived sections: hidden with their tasks everywhere, kept until unarchived ---------- */
function liveCats(){return S.cats.filter(c=>!c.archived)}
function arcCount(){return S.cats.filter(c=>c.archived).length}
function archiveSec(id,on){const c=S.cats.find(x=>x.id===id);if(!c)return;c.archived=on;if(on&&S.filter===id)S.filter='all';save();render();
  toast(`${on?'Archived':'Restored'} <b>${esc(c.name)}</b>`,{action:'Undo',onAction:()=>{c.archived=!on;save();render()}})}
function archivedSecs(){const arc=S.cats.filter(c=>c.archived);if(!arc.length){closeSheet();return}
  openSheet(`<h3>Archived sections</h3><p class="sub" style="margin:-4px 0 10px">Their tasks are hidden from To-do, Today and Calendar until you unarchive them.</p>
  <div class="arcs">${arc.map(c=>{const n=S.todos.filter(t=>t.cat===c.id).length;return `<div class="arcrow"><span class="sdot" style="background:${esc(c.color)}"></span><span class="nm"><b>${esc(c.name)}</b><small>${n} task${n===1?'':'s'}</small></span><button class="ghost" data-unarc="${c.id}">Unarchive</button><button class="ghost danger" data-delarc="${c.id}">Delete</button></div>`}).join('')}</div>`);
  sheet.querySelector('.arcs').onclick=e=>{const u=e.target.closest('[data-unarc]'),d=e.target.closest('[data-delarc]');
    if(u){archiveSec(u.dataset.unarc,false);archivedSecs()}
    if(d){if(!d.dataset.sure){d.dataset.sure=1;d.textContent='Tap again';return}const id=d.dataset.delarc;S.cats=S.cats.filter(x=>x.id!==id);S.todos=S.todos.filter(t=>t.cat!==id);save();render();archivedSecs()}}}
document.addEventListener('click',e=>{if(e.target.closest('#arcSecs'))archivedSecs()});

/* Add to Focus: a to-do also becomes a subtask in a Focus subject (title and due date). It stays in To-do, and the two stay linked:
   ticking either one ticks the other. A section can remember its subject, so later tasks from it go straight there */
const linkedItem=t=>{for(const u of S.subjects)for(const i of u.items)if(i.todo===t.id)return[u,i];return[]};
function addToFocus(t){const[hu]=linkedItem(t);if(hu){toast(`Already in ${esc(hu.name)}`);return}
  const sec=S.cats.find(c=>c.id===t.cat),mapped=S.subjects.find(u=>u.id===S.secSubj?.[t.cat]);
  if(!S.subjects.length){toast('Add a subject in Focus first');return}
  if(mapped){doAddToFocus(t,mapped);return}
  SH2.open(`<h3>Add to Focus</h3><p class="sub" style="margin:-6px 0 12px">“${esc(t.title)}” also becomes a subtask of the subject you pick. Ticking one ticks the other.</p>
    <div class="mvsub">${S.subjects.map(u=>`<button data-mvs="${u.id}"><span class="dot" style="background:${esc(u.color)}"></span>${esc(u.name)}</button>`).join('')}</div>
    ${sec?`<label class="srx mvalways"><span>Always for “${esc(sec.name)}”<small>Next time, tasks from this section go straight to the subject you pick</small></span><input type="checkbox" class="swi" id="mvAlways"></label>`:''}`);
  sheet2.querySelector('.mvsub').onclick=e=>{const b=e.target.closest('[data-mvs]');if(!b)return;const u=S.subjects.find(x=>x.id===b.dataset.mvs);if(!u)return;
    if(sec&&$('#mvAlways')?.checked){S.secSubj=S.secSubj||{};S.secSubj[sec.id]=u.id}SH2.close();doAddToFocus(t,u)}}
function doAddToFocus(t,u){const it={id:nid(),title:t.title.trim(),state:t.done?'done':'todo',doneDay:t.done?today():'',spent:0,due:t.date||'',est:0,todo:t.id,lk:!!t.done};
  u.items.push(it);save();closeSheet();render();
  toast(`Added to ${esc(u.name)}`,{action:'Undo',onAction:()=>{u.items=u.items.filter(y=>y.id!==it.id);save();render()}})}
/* keeps linked pairs in step on every save: whichever side changed since last time wins */
function linkSync(){for(const u of S.subjects||[])for(const i of u.items||[]){if(!i.todo)continue;const t=S.todos.find(x=>x.id===i.todo);if(!t){delete i.todo;delete i.lk;continue}
  const id=i.state==='done',td=!!t.done;if(id!==td){if(id!==!!i.lk){t.done=id;t.doneAt=id?today():''}else{i.state=td?'done':i.spent?'prog':'todo';i.doneDay=td?today():'';i.hidden=false}}i.lk=!!t.done}}

/* press and hold a task (right-click on a computer): Add to Focus, Edit, Delete */
function closeTaskMenu(){const m=document.querySelector('.tmenu');if(!m)return;m.classList.add('out');setTimeout(()=>m.remove(),150)}
function taskMenu(id,row,mx,my){closeTaskMenu();const t=S.todos.find(x=>x.id===id);if(!t)return;const[hu]=linkedItem(t);
  const m=document.createElement('div');m.className='menu rmenu tmenu';m.setAttribute('role','menu');
  m.innerHTML=`${t.rep?'':`<button data-tm="focus" ${hu?'disabled':''}><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>${hu?'In '+esc(hu.name):'Add to Focus'}</button>`}<button data-tm="edit"><svg class="ico" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Edit</button><button data-tm="del" class="danger"><svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>Delete</button>`;
  document.body.appendChild(m);const b=row.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight,pad=10;
  let x=mx!=null?mx:b.right-w,y=my!=null?my:b.bottom+6;if(y+h>innerHeight-pad)y=(my!=null?my:b.top-6)-h;if(y<pad)y=pad;x=Math.max(pad,Math.min(x,innerWidth-w-pad));m.style.left=x+'px';m.style.top=y+'px';
  m.onclick=e=>{const a=e.target.closest('[data-tm]')?.dataset.tm;if(!a)return;closeTaskMenu();
    if(a==='focus')addToFocus(t);if(a==='edit')editTodo(t.id);
    if(a==='del'){const at=S.todos.indexOf(t),gid=t.gid;S.todos=S.todos.filter(x=>x!==t);save();render();if(gid)try{gDelete(gid)}catch(e){}
      toast(`Deleted <b>${esc(t.title)}</b>`,{action:'Undo',onAction:()=>{const back={...t,gid:''};S.todos.splice(Math.min(at,S.todos.length),0,back);save();render();if(back.date)try{gPushTask(back)}catch(e){}}})}};
  setTimeout(()=>{const off=e=>{if(e.target.closest('.tmenu'))return;closeTaskMenu();removeEventListener('pointerdown',off,true)};addEventListener('pointerdown',off,true)},0)}
{let hold=null,start=null,fired=false;
  addEventListener('pointerdown',e=>{const r=e.target.closest('.task[data-id]');if(!r||e.target.closest('[data-ck]')||e.button>0||isDesk()&&e.pointerType==='mouse')return;fired=false;start={x:e.clientX,y:e.clientY};
    clearTimeout(hold);hold=setTimeout(()=>{fired=true;try{navigator.vibrate?.(10)}catch(x){}taskMenu(r.dataset.id,r)},480)},true);
  addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10){clearTimeout(hold);start=null}},{passive:true});
  addEventListener('pointerup',()=>{clearTimeout(hold);start=null},true);addEventListener('pointercancel',()=>{clearTimeout(hold);start=null},true);
  /* the tap that ends a hold doesn't also open the task */
  addEventListener('click',e=>{if(fired&&e.target.closest('.task[data-id]')){e.stopPropagation();e.preventDefault();fired=false}},true);
  addEventListener('contextmenu',e=>{const r=e.target.closest('.task[data-id]');if(!r)return;e.preventDefault();if(!isDesk())return;taskMenu(r.dataset.id,r,e.clientX,e.clientY)});
  addEventListener('scroll',()=>closeTaskMenu(),{passive:true,capture:true});addEventListener('keydown',e=>{if(e.key==='Escape')closeTaskMenu()})}
