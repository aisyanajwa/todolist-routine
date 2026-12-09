/* ---------- to-do ---------- */
const tSort=(a,b)=>prank(a.prio)-prank(b.prio)||(a.date||'9999').localeCompare(b.date||'9999')||(a.time||'99').localeCompare(b.time||'99');
function taskRow(x,showSec,noPrio,o={}){const t=today(),c=cat(x.cat),late=x.date&&x.date<t&&!x.done,p=noPrio?null:PRIO[x.prio];
  return `<div class="task ${x.done?'done':''}" data-id="${x.id}"><button class="ck ${x.done?'on':''}" data-ck="${x.id}" aria-label="Mark done">${x.done?IC.check:''}</button><button class="tb" data-ed="${x.id}"><div class="tt">${esc(x.title)}</div><div class="tm">${p?`<span class="pr" style="color:${p.c}">${p.l}</span>`:''}${showSec?`<span class="tsec"><span class="cdot" style="background:${esc(c.color)}"></span>${esc(c.name)}</span>`:''}${x.date?(o.inToday&&x.date===t?(x.time&&!o.noTime?`<span class="tdate">${esc(x.time)}</span>`:''):`<span class="tdate ${late?'late':x.date===t?'tod':''}">${x.rep?IC.repeat:''}${dLabel(x.date)}${x.time?' '+esc(x.time):''}</span>`):''}${x.dur?`<span class="tdur">${short(x.dur*60000)}</span>`:''}</div></button>${x.gid?`<span class="gsync" title="Synced to Google Calendar" role="img" aria-label="Synced to Google Calendar">${IC.gcal}</span>`:''}</div>`}
function renderTodo(){
  const t=today(),V=S.todoView;
  document.querySelectorAll('#todoView button').forEach(b=>b.classList.toggle('on',b.dataset.v===V));
  if(V==='lists'){renderLists();return}
  const open=S.todos.filter(x=>!x.done&&!x.hideTodo),late=open.filter(x=>x.date&&x.date<t).length;
  $('#tSub').textContent=`${open.length} open${late?` · ${late} overdue`:''}`;
  const chips=$('#catChips');
  if(V==='sections'){chips.style.display='none'}else{chips.style.display='flex';const f=S.filter;
    chips.innerHTML=[`<button class="pill ${f==='all'?'on':''}" data-f="all">All</button>`,...S.cats.map(c=>`<button class="pill ${f===c.id?'on':''}" data-f="${c.id}"><span class="cdot" style="background:${esc(c.color)}"></span>${esc(c.name)}</button>`)].join('')}
  let h='';
  if(V==='sections'){
    h=S.cats.map(c=>{const items=open.filter(x=>x.cat===c.id);const col=S.collapsed[c.id];
      return `<div class="secw" data-cat="${c.id}"><div class="grp"><span class="sdot" style="background:${esc(c.color)}"></span><h2>${esc(c.name)}</h2><span class="c">${items.length}</span><span class="sp"></span><button class="tg" data-addsec="${c.id}" aria-label="Add task to ${esc(c.name)}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M12 5v14M5 12h14"/></svg></button><button class="tg ${col?'shut':''}" data-col="${c.id}" aria-label="${col?'Expand':'Collapse'}"><svg class="ico" viewBox="0 0 24 24" style="stroke-width:2.4"><path d="M6 9l6 6 6-6"/></svg></button><button class="more" data-sec="${c.id}" aria-label="Section options">${IC.more}</button></div>
      ${col?'':`<div class="tlist" data-cat="${c.id}">${items.map(x=>taskRow(x,false)).join('')}</div>${items.length?'':`<button class="empty2" data-addsec="${c.id}">No tasks yet · tap + to add</button>`}`}</div>`}).join('');
    h+=`<div style="margin-top:14px"><button class="ghost" id="newSec">+ New section</button></div>`;
  }else{
    const list=open.filter(x=>S.filter==='all'||x.cat===S.filter);
    const G=V==='timeline'?[['Overdue',list.filter(x=>x.date&&x.date<t),1],['Today',list.filter(x=>x.date===t)],['Upcoming',list.filter(x=>x.date>t)],['No date',list.filter(x=>!x.date)]]
      :[['High',list.filter(x=>x.prio==='asap')],['Medium',list.filter(x=>x.prio==='soon')],['Low',list.filter(x=>x.prio==='chill')],['No priority',list.filter(x=>!PRIO[x.prio])]];
    const srt=V==='timeline'?(a,b)=>(a.date||'9').localeCompare(b.date||'9')||(a.time||'99').localeCompare(b.time||'99')||prank(a.prio)-prank(b.prio):tSort;
    h=G.filter(g=>g[1].length).map(([n,arr,o])=>`<div class="grp ${o?'over':''}"><h2>${n}</h2><span class="c">${arr.length}</span></div>${arr.sort(srt).map(x=>taskRow(x,S.filter==='all',V==='priority')).join('')}`).join('')||'<div class="empty">All clear here.</div>';
  }
  const done=S.todos.filter(x=>x.done&&!x.hideTodo&&(V==='sections'||S.filter==='all'||x.cat===S.filter));
  if(done.length)h+=`<details class="donebox"><summary>Completed (${done.length})</summary>${done.map(x=>taskRow(x,true)).join('')}<button class="lk" id="clrDone" style="margin:6px 2px">Clear completed</button></details>`;
  $('#todoList').innerHTML=h;
}
$('#todoView').onclick=e=>{const b=e.target.closest('[data-v]');if(b){S.todoView=b.dataset.v;save();renderTodo()}};
$('#catChips').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){S.filter=b.dataset.f;save();renderTodo()}});
$('#todoList').addEventListener('click',e=>{const as=e.target.closest('[data-addsec]');if(as){editTodo(null,{cat:as.dataset.addsec});return}const c=e.target.closest('[data-ck]'),ed=e.target.closest('[data-ed]'),col=e.target.closest('[data-col]'),sec=e.target.closest('[data-sec]');
  if(c){const x=S.todos.find(y=>y.id===c.dataset.ck);if(x.rep&&x.date&&!x.done){rollTask(x);save();gPushTask(x);render();return}x.done=!x.done;x.doneAt=x.done?today():'';logActivity('task',x.done?1:-1);if(x.done)chime(990);save();gPushTask(x);const row=c.closest('.task');if(x.done&&row){c.classList.add('on');c.innerHTML=IC.check;row.style.height=row.offsetHeight+'px';row.classList.add('leaving');setTimeout(()=>{row.classList.add('gone')},260);setTimeout(render,520)}else render()}
  if(ed)editTodo(ed.dataset.ed);
  if(col){const id=col.dataset.col,body=()=>document.querySelectorAll(`#todoList .secw[data-cat="${id}"]>.tlist,#todoList .secw[data-cat="${id}"]>.empty2`);
    toggleBlock(body,!S.collapsed[id],()=>{S.collapsed[id]=!S.collapsed[id];save();renderTodo()})}
  if(sec)sectionMenu(sec.dataset.sec);
  if(e.target.id==='newSec')sectionMenu(null);
  if(e.target.id==='clrDone'){S.todos=S.todos.filter(x=>!x.done);save();renderTodo()}});
/* moving a section: its tasks fold away while you drag, then slide back open */
dragSort($('#todoList'),{rowSel:'.secw',skip:'.task,.tlist,.empty2,.donebox',canStart:()=>S.todoView==='sections',findList:()=>$('#todoList'),
  before:row=>row.classList.add('secdrag'),/* only the header moves; its tasks fold away */
  onDrop:()=>{const moved=document.querySelector('#todoList .secw.secdrag')?.dataset.cat;const ids=[...document.querySelectorAll('#todoList .secw')].map(e=>e.dataset.cat);S.cats.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));save();renderTodo();if(moved)slide(document.querySelectorAll(`#todoList .secw[data-cat="${moved}"]>.tlist,#todoList .secw[data-cat="${moved}"]>.empty2`),true)}});
dragSort($('#todoList'),{rowSel:'.task',canStart:()=>S.todoView==='sections',findList:y=>{const secs=[...document.querySelectorAll('#todoList .secw')];if(!secs.length)return null;let s=secs.find(x=>{const b=x.getBoundingClientRect();return y>=b.top&&y<=b.bottom});if(!s)s=y<secs[0].getBoundingClientRect().top?secs[0]:secs[secs.length-1];return s.querySelector('.tlist')},
  onDrop:()=>{const order=[];document.querySelectorAll('#todoList .tlist').forEach(tl=>tl.querySelectorAll('.task').forEach(r=>{const t=S.todos.find(x=>x.id===r.dataset.id);if(t){t.cat=tl.dataset.cat;order.push(t)}}));S.todos=[...order,...S.todos.filter(t=>!order.includes(t))];save();renderTodo()}});
$('#todoList').addEventListener('keydown',e=>{const i=e.target.closest('[data-qadd]');if(!i||e.key!=='Enter')return;const v=i.value.trim();if(!v)return;S.todos.push({id:nid(),title:v,cat:i.dataset.qadd,prio:'',date:'',time:'',dur:0,done:false,doneAt:'',gid:''});save();renderTodo();const n=document.querySelector(`[data-qadd="${i.dataset.qadd}"]`);n&&n.focus()});
$('#addTodo').onclick=()=>{if(S.todoView!=='lists')return editTodo(null);addChooserK()};
function sectionMenu(id,after){const s=S.cats.find(x=>x.id===id);const isNew=!s;const d=s?{...s}:{id:nid(),name:'',color:PAL[S.cats.length%PAL.length]};const n=s?S.todos.filter(x=>x.cat===s.id).length:0;
  const target=after?SH2:SH;
  target.open(`<h3>${isNew?'New section':'Edit section'}</h3><label class="fld">Name<input id="cName" value="${esc(d.name)}" placeholder="e.g. Side project" data-focus></label>
  <div class="fld">Colour<div style="display:flex;gap:8px;flex-wrap:wrap">${PAL.map(c=>`<button data-c="${c}" aria-label="Colour ${c}" style="width:40px;height:40px;border-radius:12px;background:${c};outline:${c===d.color?'3px solid var(--ink)':'0'};outline-offset:2px"></button>`).join('')}</div></div>
  ${isNew?'':`<div class="act"><button class="ghost" id="cUp">Move up</button><button class="ghost" id="cDown">Move down</button></div>`}
  <div class="act">${isNew?'':`<button class="ghost danger" id="cDel">Delete${n?` (+${n} tasks)`:''}</button>`}<span class="grow"></span><button class="yb" id="cOk">Save</button></div>`);
  const root=after?sheet2:sheet;
  root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{d.color=b.dataset.c;root.querySelectorAll('[data-c]').forEach(x=>x.style.outline=x===b?'3px solid var(--ink)':'0')});
  const mv=k=>{const i=S.cats.findIndex(x=>x.id===id),j=i+k;if(j<0||j>=S.cats.length)return;[S.cats[i],S.cats[j]]=[S.cats[j],S.cats[i]];save();render()};
  if(!isNew){$('#cUp').onclick=()=>mv(-1);$('#cDown').onclick=()=>mv(1);
    $('#cDel').onclick=e=>{if(e.currentTarget.dataset.sure){S.cats=S.cats.filter(x=>x.id!==id);S.todos=S.todos.filter(x=>x.cat!==id);save();target.close();render()}else{e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Tap again to delete'}}}
  root.querySelector('#cOk').onclick=()=>{d.name=root.querySelector('#cName').value.trim();if(!d.name)return;if(isNew)S.cats.push(d);else Object.assign(s,d);save();target.close();render();after&&after(d)}}
function editTodo(id,preset){const x=S.todos.find(y=>y.id===id);const d=x?{...x}:{id:nid(),title:'',cat:S.todoView!=='sections'&&S.filter!=='all'?S.filter:S.cats[0]?.id||'',prio:'',date:'',time:'',dur:0,done:false,doneAt:'',gid:'',...(preset||{})};
  const draw=()=>{openSheet(`<h3>${x?'Edit task':'New task'}</h3><label class="fld">Title<input id="tTitle" value="${esc(d.title)}" placeholder="e.g. Revise chapter 4" ${x?'':'data-focus'}></label>
  <label class="fld">Section<select id="tCat">${S.cats.map(c=>`<option value="${c.id}" ${c.id===d.cat?'selected':''}>${esc(c.name)}</option>`).join('')}<option value="__new">+ New section…</option></select></label>
  <div class="fld">Priority<div class="tog" id="tPrio">${[['','None'],['chill','Low'],['soon','Medium'],['asap','High']].map(([k,l])=>`<button data-p="${k}" class="${d.prio===k?'on':''}">${l}</button>`).join('')}</div></div>
  <div class="two"><label class="fld">Due date<input id="tDate" type="date" value="${esc(d.date)}"></label><label class="fld">Time (optional)<input id="tTime" type="time" value="${esc(d.time)}"></label></div>
  ${repField(d.rep,d.date||today())}
  <label class="fld">Duration on calendar (min)<input id="tDur" type="number" min="0" step="15" value="${d.dur||''}" placeholder="30"></label>
  <div class="setc" style="margin-top:4px"><label class="srx"><span>Show in To-do list<small>Turn off to keep it on the calendar only</small></span><input type="checkbox" class="swi" id="tShow" ${d.hideTodo?'':'checked'}></label></div>
  ${gCan()?'<p class="note" style="margin-top:0">Tasks with a date are synced to Google Calendar.</p>':''}
  <div class="act">${x?'<button class="ghost danger" id="tDel">Delete</button>':''}<span class="grow"></span><button class="ghost" id="tNoDate">No date</button><button class="yb" id="tSave">Save</button></div>`);
  const repPaint=bindRep(d,()=>$('#tDate').value||today());$('#tDate').addEventListener('change',()=>repPaint&&repPaint());
  const grab=()=>{d.title=$('#tTitle').value;d.date=$('#tDate').value;d.time=$('#tTime').value;d.dur=+$('#tDur').value||0;d.hideTodo=!$('#tShow').checked};
  $('#tCat').onchange=e=>{if(e.target.value==='__new'){grab();sectionMenu(null,c=>{d.cat=c.id;draw()});e.target.value=d.cat}else d.cat=e.target.value};
  $('#tPrio').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;d.prio=b.dataset.p;$('#tPrio').querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===b))};
  $('#tNoDate').onclick=()=>{$('#tDate').value='';$('#tTime').value='';d.rep=null;repPaint&&repPaint()};
  if(x)$('#tDel').onclick=()=>{S.todos=S.todos.filter(y=>y.id!==x.id);save();closeSheet();render();if(x.gid)gDelete(x.gid)};
  $('#tSave').onclick=()=>{grab();d.title=d.title.trim();if(!d.title){$('#tTitle').focus();return}if(d.rep&&!d.date)d.date=today();if(!d.date)d.time='';
    const i=S.todos.findIndex(y=>y.id===d.id);let obj;if(i<0){obj={...d};S.todos.push(obj)}else{Object.assign(S.todos[i],d);obj=S.todos[i]}save();closeSheet();render();gPushTask(obj)}};
  draw()}

