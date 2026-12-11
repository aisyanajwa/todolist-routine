/* ---------- Google Calendar ---------- */
let gToken=null,gExp=0,gClient=null,gEvents=[],gLast=0,gErr='',gBusy=false;
const gReady=()=>!!gToken&&Date.now()<gExp;
/* auto-renew Google access via Supabase Edge Function "google-token" */
const gRtKey=()=>'rutinku-grt-'+(sbUser?.id||'');
const gHasRt=()=>{try{return !!sbUser&&localStorage.getItem(gRtKey())==='1'}catch(e){return false}};
const gCan=()=>gReady()||gHasRt();
let gRenewing=null;
async function gEnsure(){if(gReady())return true;if(!sb||!gHasRt())return false;
  if(!gRenewing)gRenewing=(async()=>{try{const {data,error}=await sb.functions.invoke('google-token',{body:{action:'refresh'}});
      if(error||!data?.access_token){let reauth=false;try{const b=await error?.context?.json?.();reauth=b?.error==='reauth'}catch(e){}if(reauth){try{localStorage.removeItem(gRtKey())}catch(e){}gErr='Google access expired, sign in again'}return false}
      gToken=data.access_token;gExp=Date.now()+((+data.expires_in||3600)-120)*1000;try{localStorage.setItem('rutinku-gtok',JSON.stringify({t:gToken,e:gExp}))}catch(e){}return true}
    catch(e){return false}finally{setTimeout(()=>gRenewing=null,0)}})();
  return gRenewing}
async function gStoreRt(rt){try{const {data,error}=await sb.functions.invoke('google-token',{body:{action:'store',refresh_token:rt}});if(!error&&data?.ok){localStorage.setItem(gRtKey(),'1');renderGStatus()}}catch(e){}}
const GAPI='https://www.googleapis.com/calendar/v3/calendars/primary/events';
function loadGis(){return new Promise((res,rej)=>{if(window.google?.accounts?.oauth2)return res();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=()=>res();s.onerror=()=>rej(new Error('Could not load Google sign-in'));document.head.appendChild(s)})}
async function gConnect(){gErr='';
  if(location.protocol==='file:'){gErr='Google sign-in needs a web address (Vercel or localhost).';renderGStatus();gSettings();return}
  if(sb){sbSignIn();return}
  if(!S.gClientId){gSettings();return}
  try{await loadGis();
    gClient=gClient||google.accounts.oauth2.initTokenClient({client_id:S.gClientId,scope:'https://www.googleapis.com/auth/calendar.events',callback:r=>{if(r.error){gErr=r.error;renderGStatus();return}gToken=r.access_token;gExp=Date.now()+(+r.expires_in||3600)*1000-60000;gPull()}});
    gClient.requestAccessToken({prompt:''})}catch(e){gErr=e.message||'Sign-in failed';renderGStatus()}}
async function gApi(method,url,body,retried){if(!(await gEnsure()))throw new Error('not connected');
  const r=await fetch(url,{method,headers:{Authorization:'Bearer '+gToken,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  if(r.status===401){gToken=null;gExp=0;if(!retried&&gHasRt()&&await gEnsure())return gApi(method,url,body,true);renderGStatus();throw new Error('Session expired, reconnect')}
  if(r.status===204||r.status===410)return null;if(!r.ok)throw new Error('Google error '+r.status);return r.json()}
function visRange(){const v=S.calView,sel=S.calSel||today();
  if(v==='month'){const f=pd(sel);f.setDate(1);const s=monday(ymd(f));return[s,addDays(s,42)]}
  if(v==='list')return[sel,addDays(sel,14)];const a=calAnchor||addDays(sel,-21);return[a,addDays(a,63)]}
async function gPull(){if(!(await gEnsure())){renderGStatus();return}gBusy=true;renderGStatus();
  const[a,b]=visRange();
  try{const q=`?singleEvents=true&orderBy=startTime&maxResults=500&timeMin=${encodeURIComponent(pd(a).toISOString())}&timeMax=${encodeURIComponent(pd(b).toISOString())}`;
    const j=await gApi('GET',GAPI+q);
    gEvents=(j.items||[]).filter(it=>it.status!=='cancelled').map(it=>{const all=!!it.start.date;let date,st=0,en=0;
      if(all){date=it.start.date}else{const s=new Date(it.start.dateTime),e=new Date(it.end.dateTime);date=ymd(s);st=s.getHours()*60+s.getMinutes();en=ymd(e)===date?e.getHours()*60+e.getMinutes():1440;if(en<=st)en=st+15}
      return{gid:it.id,base:it.recurringEventId||'',title:it.summary||'(no title)',date,allDay:all,start:st,end:en,link:it.htmlLink||'',endDate:all?it.end.date:''}});
    gLast=Date.now();gErr=''}catch(e){gErr=e.message}
  gBusy=false;if(S.tab==='calendar'){const later=()=>{if(Date.now()-calScrollAt<900||document.querySelector('.csel')){setTimeout(later,500);return}renderCal()};later()}renderGStatus()}
let gpT=null;const gPullSoon=()=>{if(!gCan())return;clearTimeout(gpT);gpT=setTimeout(gPull,400)};
const exDates=e=>(e.skip||[]).map(s=>e.allDay?`EXDATE;VALUE=DATE:${s.replace(/-/g,'')}`:`EXDATE;TZID=${TZ}:${s.replace(/-/g,'')}T${e.start.replace(':','')}00`);
const withRep=(b,x)=>{const r=repRule(x.rep,x.date);b.recurrence=r?[...r,...exDates(x)]:[];return b};
const evBody=e=>withRep(e.allDay?{summary:e.title,start:{date:e.date},end:{date:addDays(e.date,1)}}:{summary:e.title,start:{dateTime:`${e.date}T${e.start}:00`,timeZone:TZ},end:{dateTime:`${e.date}T${e.end}:00`,timeZone:TZ}},e);
async function gPushEvent(e){if(!gCan())return;try{if(e.gid)await gApi('PATCH',`${GAPI}/${encodeURIComponent(e.gid)}`,evBody(e));else{const r=await gApi('POST',GAPI,evBody(e));e.gid=r.id;save()}gPullSoon()}catch(x){gErr=x.message;renderGStatus()}}
async function gPushTask(t){if(!gCan()||!S.gSyncTasks)return;if(!t.date){if(t.gid){await gDelete(t.gid);t.gid='';save()}return}
  const st=t.time||'',dur=t.dur||30;const body=st?{summary:(t.done?'Done: ':'')+t.title,description:'MyRoutine task · '+cat(t.cat).name,start:{dateTime:`${t.date}T${st}:00`,timeZone:TZ},end:{dateTime:`${t.date}T${fromMin(Math.min(1439,toMin(st)+dur))}:00`,timeZone:TZ}}
    :{summary:(t.done?'Done: ':'')+t.title,description:'MyRoutine task · '+cat(t.cat).name,start:{date:t.date},end:{date:addDays(t.date,1)}};
  withRep(body,{...t,start:st,allDay:!st});
  try{if(t.gid)await gApi('PATCH',`${GAPI}/${encodeURIComponent(t.gid)}`,body);else{const r=await gApi('POST',GAPI,body);t.gid=r.id;save()}gPullSoon()}catch(x){gErr=x.message;renderGStatus()}}
async function gDelete(gid){if(!gCan()||!gid)return;try{await gApi('DELETE',`${GAPI}/${encodeURIComponent(gid)}`);gPullSoon()}catch(x){gErr=x.message;renderGStatus()}}
function renderGStatus(){const el=$('#gStatus');if(!el)return;const on=gCan();el.classList.toggle('on',on);
  el.innerHTML=`<span class="dotc"></span><span>${on?(gBusy?'Google syncing…':'Google synced'+(gLast?' '+hhmm(gLast):'')):'Google not connected'}</span>${gErr?`<span class="danger">· ${esc(gErr)}</span>`:''}${on?'<button class="lk" id="gRef">Refresh</button>':'<button class="lk" id="gCon">Connect</button>'}`;
  const a=$('#gRef'),b=$('#gCon');if(a)a.onclick=gPull;if(b)b.onclick=gConnect}
function gSettings(){const fileMode=location.protocol==='file:';
  openSheet(`<h3>Google Calendar sync</h3>
  ${fileMode?'<p class="sub danger" style="margin:-4px 0 10px">You opened this as a file. Google sign-in only works from http://localhost, so start a local server first (step 5).</p>':''}
  <label class="fld">OAuth Client ID<input id="gcid" value="${esc(S.gClientId)}" placeholder="1234-abc.apps.googleusercontent.com"></label>
  <label class="sw" style="font-size:15px">Also sync tasks that have a date<input type="checkbox" id="gst" ${S.gSyncTasks?'checked':''}></label>
  <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600;min-height:40px">How to get a Client ID (free, once)</summary>
  <ol class="howto"><li>Open <a href="https://console.cloud.google.com/" target="_blank" rel="noopener">console.cloud.google.com</a>, create a project, then enable <b>Google Calendar API</b>.</li>
  <li><b>OAuth consent screen</b>: choose External, fill the app name, and add your own Gmail under <b>Test users</b>.</li>
  <li><b>Credentials → Create credentials → OAuth client ID → Web application</b>.</li>
  <li>Under <b>Authorized JavaScript origins</b> add <code>http://localhost:5500</code> and <code>http://127.0.0.1:5500</code>. Copy the Client ID into the box above.</li>
  <li>In the MyRoutine folder, run <code>python -m http.server 5500</code> (or VS Code "Live Server"), then open <code>http://localhost:5500/Rutinku.html</code>.</li>
  <li>Data in the browser is stored per address: before switching, use "Download backup" here and "Restore" on the localhost page.</li></ol></details>
  <div class="act"><span class="grow"></span><button class="ghost" id="gNo">Close</button><button class="yb" id="gOk">Save and connect</button></div>`);
  $('#gNo').onclick=closeSheet;
  $('#gOk').onclick=()=>{const v=$('#gcid').value.trim();if(v!==S.gClientId){S.gClientId=v;gClient=null}S.gSyncTasks=$('#gst').checked;save();closeSheet();if(v)gConnect()}}


/* ---------- Supabase: login + cloud sync ---------- */
const CFG_KEY='rutinku-cfg',CFG_DEFAULT={url:'https://rigaggdlrqmlelmdwmzs.supabase.co',key:'sb_publishable_sKXcOfF50sE5qCPPIN3NEg_0VHvdX9C'};let CFG={...CFG_DEFAULT};try{const c=JSON.parse(localStorage.getItem(CFG_KEY));if(c&&c.url&&c.key)CFG=c}catch(e){}
let sb=null,sbUser=null,sbState='off',sbErr='',sbBusy=false,sbDirty=false,sbT=null,sbLast=0,sbStarted=false,sbApplying=false;
/* saving transfer quota:
   - every minute only the row's updated_at is checked; the full data is downloaded only when it changed
   - the timer background photo lives in its own columns (photo, photo_v) and is downloaded only when photo_v changes.
     Needs supabase-photo.sql once; without those columns the photo simply stays inside data as before. */
const SB_TABLE='rutinku_state';
let sbSeen='',sbPhotoCols=null,sbPhotoSent=null;
/* give a photo without a version one, so devices can tell photos apart */
if(S.fbg?.type==='photo'&&S.fbg.img&&!S.fbg.v)S.fbg.v=Date.now();
const photoV=o=>o?.fbg?.type==='photo'&&o.fbg.img?(o.fbg.v||1):0;
/* what goes to the cloud: the app data, without the photo when it has its own columns */
function cloudState(){if(!sbPhotoCols||S.fbg?.type!=='photo')return S;const c={...S,fbg:{...S.fbg}};delete c.fbg.img;return c}
async function sbHasPhotoCols(){if(sbPhotoCols!==null)return sbPhotoCols;const {error}=await sb.from(SB_TABLE).select('photo_v').limit(1);sbPhotoCols=!error;return sbPhotoCols}
async function sbFetchPhoto(){const {data,error}=await sb.from(SB_TABLE).select('photo,photo_v').eq('user_id',sbUser.id).maybeSingle();if(error)throw error;return data}
try{const gt=JSON.parse(localStorage.getItem('rutinku-gtok')||'null');if(gt&&gt.e>Date.now()){gToken=gt.t;gExp=gt.e}}catch(e){}
function loadSb(){return new Promise((res,rej)=>{if(window.supabase?.createClient)return res();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';s.onload=()=>res();s.onerror=()=>rej(new Error('Could not load Supabase. Check your internet.'));document.head.appendChild(s)})}
async function sbInit(){if(!CFG.url||!CFG.key){sbState='off';renderSync();return}
  if(location.protocol==='file:'){sbState='file';renderSync();return}
  try{await loadSb();sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
    sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>onSession(s),0));
    const {data:{session}}=await sb.auth.getSession();onSession(session);
    if(/[?&](code|error)=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash)}
  catch(e){sbState='error';sbErr=e.message;renderSync()}}
function onSession(s){if(!s){sbUser=null;sbState=sb?'signedout':'off';renderSync();return}
  sbUser=s.user;sbState='on';
  if(s.provider_refresh_token)gStoreRt(s.provider_refresh_token);
  if(s.provider_token){gToken=s.provider_token;gExp=Date.now()+55*60000;try{localStorage.setItem('rutinku-gtok',JSON.stringify({t:gToken,e:gExp}))}catch(e){}gPull()}
  else if(gHasRt()&&!gReady())gPullSoon();
  if(!sbStarted){sbStarted=true;sbFirstSync()}renderSync();renderGStatus()}
async function sbFetch(){const cols=await sbHasPhotoCols();const {data,error}=await sb.from(SB_TABLE).select('data,updated_at'+(cols?',photo_v':'')).eq('user_id',sbUser.id).maybeSingle();if(error)throw error;if(data&&cols&&sbPhotoSent===null)sbPhotoSent=data.photo_v||0;return data}
/* ---------- merging, so a change made on one device is not wiped by another ----------
   Three versions: the last one both sides agreed on (base), this device's, and the cloud's.
   Whatever changed on only one side is kept; added items from both sides are kept; an item removed on one side
   stays removed unless the other side changed it. Only when the very same thing changed on both does the newer save win. */
/* the cloud writes times as +00:00, we keep them as Z: compare the moments, not the text */
const sameTime=(a,b)=>!!a&&!!b&&Date.parse(a)===Date.parse(b);
const SB_RETRIES=3;/* merge-and-retry rounds when another device saved at the same moment */
const SYNC_LOCAL_KEYS=['savedAt','tab','filter'];/* per-device, never merged */
const syncStrip=o=>{const c=JSON.parse(JSON.stringify(o||{}));SYNC_LOCAL_KEYS.forEach(k=>delete c[k]);if(c.fbg)delete c.fbg.img;return c};
const sameJ=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const itemKey=v=>v&&typeof v==='object'?String(v.id??v.url??JSON.stringify(v)):JSON.stringify(v);
function merge3(b,l,r,preferL){
  if(sameJ(l,r))return l;if(sameJ(b,l))return r;if(sameJ(b,r))return l;
  if(isObj(l)&&isObj(r)){const bb=isObj(b)?b:{},out={};
    for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const inL=k in l,inR=k in r,inB=k in bb;
      if(inL&&inR)out[k]=merge3(bb[k],l[k],r[k],preferL);
      else if(inL){if(!(inB&&sameJ(bb[k],l[k])))out[k]=l[k]}/* else: removed on the other device */
      else if(!(inB&&sameJ(bb[k],r[k])))out[k]=r[k]}
    return out}
  if(Array.isArray(l)&&Array.isArray(r)){const ba=Array.isArray(b)?b:[];
    const bm=new Map(ba.map(x=>[itemKey(x),x])),lm=new Map(l.map(x=>[itemKey(x),x])),rm=new Map(r.map(x=>[itemKey(x),x]));
    const out=[],seen=new Set();
    for(const x of preferL?[...l,...r]:[...r,...l]){const k=itemKey(x);if(seen.has(k))continue;seen.add(k);
      const inL=lm.has(k),inR=rm.has(k),inB=bm.has(k);
      if(inL&&inR)out.push(merge3(bm.get(k),lm.get(k),rm.get(k),preferL));
      else if(inL){if(!(inB&&sameJ(bm.get(k),lm.get(k))))out.push(lm.get(k))}
      else if(!(inB&&sameJ(bm.get(k),rm.get(k))))out.push(rm.get(k))}
    return out}
  return preferL?l:r}
/* the last state both sides agreed on, kept per account on this device */
const baseKey=()=>'rutinku-base-'+(sbUser?.id||'');
const getBase=()=>{try{return JSON.parse(localStorage.getItem(baseKey())||'null')}catch(e){return null}};
const setBase=o=>{try{localStorage.setItem(baseKey(),JSON.stringify(syncStrip(o)))}catch(e){}};
const unsynced=()=>{const b=getBase();return !b||!sameJ(b,syncStrip(S))};
/* fold the cloud's copy into this device's data */
async function mergeRemote(remote){const rem=migrate(JSON.parse(JSON.stringify(remote)));if(!rem)return;
  const lImg=S.fbg?.img,lV=S.fbg?.v,rImg=rem.fbg?.img;
  const m=merge3(getBase(),syncStrip(S),syncStrip(rem),(S.savedAt||0)>=(rem.savedAt||0));
  SYNC_LOCAL_KEYS.forEach(k=>{if(k in S)m[k]=S[k]});m.savedAt=Math.max(S.savedAt||0,rem.savedAt||0);
  if(m.fbg?.type==='photo')m.fbg.img=m.fbg.v===lV&&lImg?lImg:rImg||undefined;
  await applyRemote(m)}
async function applyRemote(d){const m=migrate(JSON.parse(JSON.stringify(d)));if(!m)return;
  /* the cloud copy has no photo: reuse ours when it's the same version, otherwise download it once */
  const rf=m.fbg;if(rf?.type==='photo'&&!rf.img){if(S.fbg?.type==='photo'&&S.fbg.v===rf.v&&S.fbg.img)rf.img=S.fbg.img;else{try{const p=await sbFetchPhoto();if(p?.photo)rf.img=p.photo}catch(e){}}}m.filter=S.filter||'all';m.tab=S.tab||m.tab;sbApplying=true;S=m;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}applyUI();applyFbg();setTab(S.tab);try{render()}catch(e){}sbApplying=false}
async function sbFirstSync(){try{const row=await sbFetch();const mark='rutinku-sync-'+sbUser.id;
    /* signing in: example to-dos you never touched go away; a device with only examples just takes the account's data */
    const fresh=pristine();if(dropDemoTodos()){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}render()}
    if(fresh&&row){await applyRemote(row.data);setBase(S);sbSeen=row.updated_at;try{localStorage.setItem(mark,'1')}catch(e){}return}
    if(!row){await sbPush();try{localStorage.setItem(mark,'1')}catch(e){}return}
    const known=localStorage.getItem(mark)==='1';const rs=row.data?.savedAt||0,ls=S.savedAt||0;
    if(!known&&ls>0){const when=t=>{if(!t)return'unknown';const d=new Date(t);return (ymd(d)===today()?'today':dLabel(ymd(d)))+' '+hhmm(t)},locNew=ls>rs;openSheet(`<h3>Which data should we keep?</h3><p class="sub shint">This device has data, and your account already has data in the cloud.</p><button class="opt ${locNew?'':'rec'}" id="sbUseCloud">${locNew?'':'<span class="rtag">Recommended</span>'}Use the cloud data<br><span class="sub">Your account data · last changed ${when(rs)}</span></button><button class="opt ${locNew?'rec':''}" id="sbUseLocal">${locNew?'<span class="rtag">Newer</span>':''}Keep this device's data<br><span class="sub">Last changed ${when(ls)} · replaces the cloud data</span></button>`);
      $('#sbUseCloud').onclick=async()=>{await applyRemote(row.data);setBase(S);sbSeen=row.updated_at;try{localStorage.setItem(mark,'1')}catch(e){}closeSheet()};
      $('#sbUseLocal').onclick=()=>{SH2.open(`<h3>Overwrite cloud data?</h3><p class="sub shint">Your account data in the cloud will be replaced with this device's data. This can't be undone.</p><div class="act"><button class="ghost grow" id="owNo">Cancel</button><button class="yb grow danger-b" id="owYes" style="justify-content:center">Yes, overwrite</button></div>`);
        $('#owNo').onclick=()=>SH2.close();$('#owYes').onclick=async()=>{SH2.close();try{localStorage.setItem(mark,'1')}catch(e){}closeSheet();await sbPush()}};return}
    try{localStorage.setItem(mark,'1')}catch(e){}
    /* a device seen before: merge both sides, then send the result if it holds anything new */
    sbSeen=row.updated_at;if(sameJ(syncStrip(row.data),syncStrip(S))){setBase(S);sbLast=Date.now();renderSync();return}
    await mergeRemote(row.data);if(sameJ(syncStrip(row.data),syncStrip(S)))setBase(S);else await sbPush()}
  catch(e){sbErr=e.message||String(e);renderSync()}}
async function sbPush(){if(!sb||!sbUser)return;if(sbBusy){sbDirty=true;return}sbBusy=true;renderSync();
  /* someone else saved since we last looked: fold that in first, so their change isn't overwritten */
  try{const {data:h}=await sb.from(SB_TABLE).select('updated_at').eq('user_id',sbUser.id).maybeSingle();
    if(h&&!sameTime(h.updated_at,sbSeen)){const cur=await sbFetch();if(cur){await mergeRemote(cur.data);sbSeen=cur.updated_at}}}catch(e){}
  const cols=await sbHasPhotoCols().catch(()=>false),at=new Date().toISOString(),row={user_id:sbUser.id,data:cloudState(),updated_at:at};
  /* the photo is sent only when it changed (or was removed) */
  const pv=photoV(S);if(cols&&pv!==sbPhotoSent){row.photo=pv?S.fbg.img:null;row.photo_v=pv}
  /* write only if the cloud is still the version we merged with; if another device saved in between,
     fetch it, merge again and retry, so two devices saving at the same moment can't erase each other */
  let error=null;
  for(let tries=0;;tries++){
    if(!sbSeen){({error}=await sb.from(SB_TABLE).upsert(row));break}
    const {user_id,...upd}=row;const res=await sb.from(SB_TABLE).update(upd).eq('user_id',sbUser.id).eq('updated_at',sbSeen).select('updated_at');error=res.error;
    if(error||(res.data&&res.data.length)||tries>=SB_RETRIES)break;
    const cur=await sbFetch().catch(()=>null);if(!cur){sbSeen='';continue}
    await mergeRemote(cur.data);sbSeen=cur.updated_at;row.data=cloudState();row.updated_at=new Date().toISOString()}
  const at2=row.updated_at;
  sbBusy=false;if(error){sbErr=error.message;sbDirty=true}else{sbErr='';sbLast=Date.now();sbSeen=at2;setBase(row.data);if('photo_v' in row)sbPhotoSent=pv}renderSync();
  if(sbDirty&&!error){sbDirty=false;sbPush()}}
function sbQueue(){if(sbApplying||!sbUser)return;clearTimeout(sbT);sbT=setTimeout(sbPush,1500)}
async function sbPull(){if(!sbUser||sbBusy||sbT&&sbDirty)return;try{
  /* cheap check first: has the row changed since we last saw it? */
  const {data:h,error}=await sb.from(SB_TABLE).select('updated_at').eq('user_id',sbUser.id).maybeSingle();if(error)throw error;
  if(h&&!sameTime(h.updated_at,sbSeen)&&!scrim.classList.contains('show')&&!P){const row=await sbFetch();
    if(row){sbSeen=row.updated_at;if(unsynced()){await mergeRemote(row.data);sbQueue()}else{await applyRemote(row.data);setBase(S)}}}
  sbLast=Date.now();renderSync()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sbPull()});
window.addEventListener('online',()=>{if(sbDirty||sbErr)sbPush()});
/* while the app is open, look for changes from other devices every few seconds (only a tiny timestamp is fetched) */
const SB_POLL_MS=10000;
setInterval(()=>{if(!document.hidden)sbPull()},SB_POLL_MS);
addEventListener('focus',()=>sbPull());addEventListener('pageshow',()=>sbPull());
function sbSignIn(){if(!sb)return;sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,scopes:'https://www.googleapis.com/auth/calendar.events',queryParams:{access_type:'offline',prompt:'consent'}}})}
async function sbSignOut(){const uid=sbUser?.id;clearTimeout(sbT);try{for(let i=0;i<20&&sbBusy;i++)await new Promise(r=>setTimeout(r,150));await sbPush()}catch(e){}
  try{await sb.auth.signOut()}catch(e){}gToken=null;gExp=0;
  try{localStorage.removeItem('rutinku-gtok');localStorage.removeItem(KEY);if(uid)localStorage.removeItem('rutinku-sync-'+uid)}catch(e){}
  sbUser=null;sbStarted=false;sbState='signedout';sbSeen='';sbPhotoCols=null;sbPhotoSent=null;
  sbApplying=true;S=seed();sbApplying=false;try{closeSheet()}catch(e){}applyUI();applyFbg();setTab('routines');try{applyLite();renderSnd()}catch(e){}
  renderSync();renderGStatus()}
function renderSync(){try{renderAvatars()}catch(e){}const el=$('#syncBox');if(!el)return;let x='';
  if(sbState==='off')x=`<p class="sub" style="margin:0 0 8px">Sign in once and your data stays the same on your phone and laptop.</p><input id="sbUrl" placeholder="Supabase Project URL (https://xxxx.supabase.co)" value="${esc(CFG.url||'')}"><input id="sbKey" placeholder="Supabase publishable key (sb_publishable_…)" value="${esc(CFG.key||'')}" style="margin-top:8px"><div class="act" style="margin-top:10px"><span class="grow"></span><button class="yb" id="sbSave">Save</button></div>`;
  else if(sbState==='file')x=`<p class="sub" style="margin:0">Sign-in only works on the web version (your Vercel link), not on a file opened from the laptop.</p><button class="lk" id="sbEdit" style="margin-top:6px">Edit keys</button>`;
  else if(sbState==='error')x=`<p class="sub danger" style="margin:0">${esc(sbErr)}</p><button class="lk" id="sbEdit" style="margin-top:6px">Edit keys</button>`;
  else if(sbState==='signedout')x=`<p class="sub" style="margin:0 0 10px">Not signed in. Your data is only on this device.</p><div class="act" style="margin-top:0"><button class="yb" id="sbIn">Sign in with Google</button><span class="grow"></span><button class="lk" id="sbEdit">Edit keys</button></div>`;
  else x=`<div class="srx" style="min-height:0;cursor:default"><span>${esc(sbUser?.email||'Signed in')}<small>${sbBusy?'Syncing…':sbErr?'Sync problem: '+esc(sbErr):sbLast?'Synced '+hhmm(sbLast):'Connected'}</small></span><button class="edb" id="sbNow">Sync now</button></div><div class="act" style="margin-top:6px"><span class="grow"></span><button class="lk danger" id="sbOut">Sign out</button></div>`;
  el.innerHTML=x;
  const sv=$('#sbSave');if(sv)sv.onclick=()=>{const u=$('#sbUrl').value.trim().replace(/\/+$/,''),k=$('#sbKey').value.trim();if(!/^https:\/\//.test(u)||k.length<20){$('#sbUrl').focus();return}CFG={url:u,key:k};try{localStorage.setItem(CFG_KEY,JSON.stringify(CFG))}catch(e){}sbState='loading';el.innerHTML='<p class="sub" style="margin:0">Connecting…</p>';sbInit()};
  const ed=$('#sbEdit');if(ed)ed.onclick=()=>{sbState='off';renderSync()};
  const si=$('#sbIn');if(si)si.onclick=sbSignIn;
  const sn=$('#sbNow');if(sn)sn.onclick=async()=>{await sbPush();await sbPull()};
  const so=$('#sbOut');if(so)so.onclick=sbSignOut}

