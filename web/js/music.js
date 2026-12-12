/* ---------- music: library, play order, loop, volume ----------
   Songs and playlists are kept in one library (S.musicLib), shown in two groups.
   Each group plays top to bottom: when one item ends, the next one in the same group starts.
   YouTube is controlled with its IFrame API (volume, end of video).
   Spotify is controlled with its iFrame API (end of track); Spotify does not allow volume control. */

const MUSIC={
  LIB_MAX:60,            // saved links
  DUCK_LEVEL:0.35,       // music volume while the voice speaks (share of the normal level)
  END_SLACK_MS:1500,     // Spotify: how close to the end counts as "finished"
  FRAME_H:{yt:200,sp:152},
  YT_API:'https://www.youtube.com/iframe_api',
  YT_HOST:'https://www.youtube-nocookie.com',
  SP_API:'https://open.spotify.com/embed/iframe-api/v1'};
/* [key, chip label, what happens when a song ends] */
const LOOP_MODES=[['off','Off','Plays the next song, and stops after the last one'],['all','Repeat all','Plays the next song, and starts the list again after the last one'],['one','Repeat one','Plays the same song again']];
const MGROUPS=[['song','Songs'],['playlist','Playlists']];
const NAME_LOOKUP_MS=600;
/* YouTube player error codes, in plain words */
const YT_ERRORS={2:'This link doesn\'t look like a valid video or playlist.',5:'This video can\'t play in a browser player.',100:'This video or playlist is private or was removed. Make the playlist Unlisted or Public.',101:'The owner doesn\'t allow this to play in other apps.',150:'The owner doesn\'t allow this to play in other apps.',153:'YouTube needs the app opened from a web address to play.',other:'YouTube couldn\'t play this.'};/* wait after pasting before looking up the title */

/* ----- link helpers ----- */
const ytId=u=>{try{const x=new URL(u);if(x.hostname.includes('youtu.be'))return x.pathname.slice(1);return x.searchParams.get('v')||(x.pathname.match(/^\/(shorts|live|embed)\/([\w-]+)/)||[])[2]||''}catch(e){return''}};
const isMix=u=>{try{return /^RD/.test(new URL(u).searchParams.get('list')||'')}catch(e){return false}};
function mSource(u){try{const x=new URL(u);
  if(/spotify\.com$/.test(x.hostname)){const m=x.pathname.match(/\/(playlist|album|track|show|episode)\/([A-Za-z0-9]+)/);if(m)return{type:'sp',kind:m[1],uri:`spotify:${m[1]}:${m[2]}`}}
  if(/youtube\.com$|youtu\.be$/.test(x.hostname)){const l=x.searchParams.get('list');const list=l&&!/^RD/.test(l)?l:'';const v=ytId(u);if(v||list)return{type:'yt',v,list}}}catch(e){}return null}
/* 'playlist' for Spotify playlists/albums/shows and YouTube playlists, 'song' for everything else */
function mType(u){const s=mSource(u);if(!s)return'song';if(s.type==='sp')return['playlist','album','show'].includes(s.kind)?'playlist':'song';return s.list?'playlist':'song'}
const mKind=u=>{const s=mSource(u);if(!s)return'Link';if(s.type==='sp')return'Spotify '+s.kind;return s.list?'YouTube playlist':'YouTube video'};
const mItem=u=>(S.musicLib||[]).find(x=>x.url===u);
const mThumb=u=>mItem(u)?.thumb||'';
const mName=u=>mItem(u)?.name||mKind(u);
const mthumbHtml=(u,cls='mth')=>{const t=mThumb(u);return `<span class="${cls}">${t?`<img src="${esc(t)}" alt="" loading="lazy">`:IC.note}</span>`};
const mixNote='<p class="note">This is a YouTube Mix, which can\'t play inside the app. Open it in YouTube, or save your own playlist instead.</p>';
/* Spotify plays full songs inside other sites only on a computer with Premium signed in in that browser.
   On phones it is always a 30-second preview, so there we open Spotify itself instead. */
const SP_FULL=!matchMedia('(pointer:coarse)').matches;
/* opened as a file (file://): YouTube and Spotify refuse to play and titles can't be looked up */
const AS_FILE=location.protocol==='file:';
const playsHere=u=>{const s=mSource(u);return !!s&&(s.type==='yt'||SP_FULL)};
const openLabel=u=>mSource(u)?.type==='sp'?'Open in Spotify':'Open in YouTube';
/* items that play one after another: the same group, in library order, skipping links that can't play here */
const mQueue=u=>(S.musicLib||[]).filter(m=>mType(m.url)===mType(u)&&(playsHere(m.url)||m.url===u));

/* a cover that fails to load falls back to the music icon */
document.addEventListener('error',e=>{const im=e.target;if(im?.tagName==='IMG'&&im.parentNode?.classList?.contains('mth'))im.parentNode.innerHTML=IC.note},true);
/* ----- title and cover ----- */
async function musicMeta(u){const tries=[/spotify\.com/.test(u)?'https://open.spotify.com/oembed?url='+encodeURIComponent(u):'https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(u),'https://noembed.com/embed?url='+encodeURIComponent(u)];
  for(const t of tries){try{const r=await fetch(t);if(!r.ok)continue;const j=await r.json();if(j.error)continue;if(j.title||j.thumbnail_url)return{title:j.title||'',thumb:j.thumbnail_url||''}}catch(e){}}
  const id=ytId(u);return id?{title:'',thumb:`https://i.ytimg.com/vi/${id}/mqdefault.jpg`}:null}
/* titles are looked up once per session; a link still showing its default name gets another try next time */
const metaTried=new Set();
async function fillMeta(m,force){if(!m||(metaTried.has(m.url)&&!force))return;metaTried.add(m.url);delete m.metaTried;if(AS_FILE)return;const r=await musicMeta(m.url);if(!r)return;
  if(r.thumb)m.thumb=r.thumb;if(r.title&&(m.auto!==false&&(m.auto||!m.name||m.name===mKind(m.url))))m.name=r.title;save();
  document.querySelectorAll('.mrow[data-u]').forEach(row=>{if(row.dataset.u!==m.url)return;const th=row.querySelector('.mth');if(th&&m.thumb)th.innerHTML=`<img src="${esc(m.thumb)}" alt="" loading="lazy">`;const b=row.querySelector('.mn b');if(b)b.textContent=m.name||mKind(m.url)});
  DECKS.forEach(d=>d.paint())}
function addMusic(url,name){url=url.trim();if(!mSource(url)&&!/^https:\/\//.test(url))return false;const old=mItem(url);S.musicLib=(S.musicLib||[]).filter(x=>x.url!==url);const typed=(name||'').trim();
  const m={url,name:typed||old?.name||mKind(url),auto:typed?false:(old?old.auto!==false:true),thumb:old?.thumb||''};S.musicLib.unshift(m);S.musicLib=S.musicLib.slice(0,MUSIC.LIB_MAX);save();if(!m.thumb||m.auto)fillMeta(m,true);return true}

/* ----- player APIs (loaded once, only when music is used) ----- */
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
let ytApi=null,spApi=null;
function loadYT(){if(window.YT?.Player)return Promise.resolve(window.YT);return ytApi||(ytApi=new Promise((res,rej)=>{const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res(window.YT)};loadScript(MUSIC.YT_API).catch(e=>{ytApi=null;rej(e)})}))}
function loadSP(){return spApi||(spApi=new Promise((res,rej)=>{window.onSpotifyIframeApiReady=api=>res(api);loadScript(MUSIC.SP_API).catch(e=>{spApi=null;rej(e)})}))}

/* ----- a music deck: one player in one place (Focus tab, routine player) ----- */
const DECKS=new Set();
class MusicDeck{
  /* el: {now, frame, ctl} containers; get/set: read and store the current link for this place */
  constructor(el,{get,set}){this.el=el;this.get=get;this.set=set;this.url='';this.yt=null;this.sp=null;this.duck=1;this.token=0;this.spPos=0;this.spDur=0;DECKS.add(this)}
  load(url,{autoplay=false}={}){if(autoplay&&url&&url!==this.url)track('music');if(url===this.url){this.paint();return}
    this.teardown();this.url=url;this.failed=false;const src=url&&mSource(url),tok=++this.token,frame=this.el.frame;
    if(!url){frame.innerHTML='';this.paint();return}
    if(!src||!playsHere(url)){frame.innerHTML=`<div class="mout"><a class="yb" href="${esc(url)}" target="_blank" rel="noopener">${openLabel(url)}</a>${infoBtn('moutInfo'+tok,'Why it opens outside')}<p class="note infot" id="moutInfo${tok}" hidden>${src?.type==='sp'?'On phones Spotify only plays 30-second previews inside other apps.':'This kind of link can\'t play inside the app.'}</p></div>`;this.paint();return}
    frame.innerHTML=`<div class="mslot" style="height:${MUSIC.FRAME_H[src.type]}px"><div></div></div>`;const slot=frame.querySelector('.mslot>div');
    const fail=why=>{if(tok!==this.token)return;this.failed=true;frame.innerHTML=`<p class="note mfail">${why||'The player didn\'t load. Check your connection, or turn off an ad blocker for this site.'}</p>`;this.paint()};
    if(AS_FILE){fail('Music can\'t play when the app is opened as a file. Open it from its web address (your Vercel link, or Live Server in VS Code).');return}
    if(src.type==='yt')loadYT().then(YT=>{if(tok!==this.token)return;
      const vars={playsinline:1,rel:0,autoplay:autoplay?1:0};if(src.list){vars.listType='playlist';vars.list=src.list}
      /* a playlist link without a video loads through 'videoseries', the same address YouTube's own playlist embed uses */
      this.yt=new YT.Player(slot,{host:MUSIC.YT_HOST,width:'100%',height:MUSIC.FRAME_H.yt,videoId:src.v||(src.list?'videoseries':undefined),playerVars:vars,
        events:{onReady:()=>{this.applyVolume();if(S.musicLoop==='one'&&src.list)this.yt.setLoop(true)},onStateChange:e=>{if(e.data===0)this.onEnded()},
          onError:e=>fail(YT_ERRORS[e.data]||YT_ERRORS.other)}})}).catch(()=>fail());
    else loadSP().then(api=>{if(tok!==this.token)return;
      api.createController(slot,{uri:src.uri,width:'100%',height:MUSIC.FRAME_H.sp},c=>{if(tok!==this.token){try{c.destroy()}catch(e){}return}this.sp=c;
        c.addListener('ready',()=>{if(autoplay)try{c.play()}catch(e){}});
        c.addListener('playback_update',e=>{const d=e.data||{};this.spPaused=!!d.isPaused;const near=this.spDur>0&&this.spPos>=this.spDur-MUSIC.END_SLACK_MS;
          if(d.isPaused&&near&&(d.position===0||d.position>=d.duration-MUSIC.END_SLACK_MS)){this.spPos=0;this.onEnded();return}this.spPos=d.position||0;this.spDur=d.duration||0})})}).catch(fail);
    this.paint()}
  teardown(){this.token++;try{this.yt?.destroy()}catch(e){}try{this.sp?.destroy()}catch(e){}this.yt=null;this.sp=null;this.spPos=this.spDur=0}
  destroy(){this.teardown();DECKS.delete(this)}
  /* what happens when a song or playlist finishes */
  onEnded(){const mode=S.musicLoop;
    if(mode==='one'){if(this.yt){const src=mSource(this.url);if(src?.list)return;this.yt.seekTo(0,true);this.yt.playVideo()}else if(this.sp){this.sp.seek(0);this.sp.resume?.()}return}
    if(this.yt&&mSource(this.url)?.list){const list=this.yt.getPlaylist?.()||[],i=this.yt.getPlaylistIndex?.()??-1;if(list.length&&i<list.length-1)return}
    this.step(1,mode==='all')}
  /* prev/next: inside a YouTube playlist first, then the next item in the library */
  step(dir,wrap=true){if(this.yt&&mSource(this.url)?.list&&this.yt.getPlaylist){const n=(this.yt.getPlaylist()||[]).length,i=this.yt.getPlaylistIndex();
      if(dir>0&&i<n-1){this.yt.nextVideo();return}if(dir<0&&i>0){this.yt.previousVideo();return}}
    const q=mQueue(this.url);if(!q.length)return;let i=q.findIndex(m=>m.url===this.url)+dir;
    if(i>=q.length||i<0){if(!wrap)return;i=(i+q.length)%q.length}const u=q[i].url;this.set(u);this.load(u,{autoplay:true})}
  applyVolume(){if(this.yt?.setVolume)this.yt.setVolume(Math.round((S.musicVol??MUSIC_VOL_DEFAULT)*this.duck))}
  setDuck(on){this.duck=on?MUSIC.DUCK_LEVEL:1;this.applyVolume()}
  /* the "now playing" line and the controls under the player */
  paint(){const u=this.url,{now,ctl}=this.el;if(!now||!ctl)return;
    if(!u){now.innerHTML='<p class="note mempty">Nothing playing. Open the library to pick a song or playlist.</p>';ctl.innerHTML='';return}
    const q=mQueue(u),i=q.findIndex(m=>m.url===u),grp=mType(u)==='playlist'?'Playlist':'Song',sp=mSource(u)?.type==='sp';
    now.innerHTML=`<div class="mnow">${mthumbHtml(u,'mth md')}<span class="mn"><b>${esc(mName(u))}</b><small>${grp}${q.length>1&&i>=0?` · ${i+1} of ${q.length}`:''}</small></span>${playsHere(u)?`<a class="lk mext" href="${esc(u)}" target="_blank" rel="noopener">${openLabel(u)}</a>`:''}</div>${isMix(u)?mixNote:''}`;
    if(!playsHere(u)||this.failed){ctl.innerHTML='';return}
    ctl.innerHTML=`<div class="mctl"><button class="ib" data-mc="prev" aria-label="Previous" ${q.length>1||mSource(u)?.list?'':'disabled'}>${IC.prev}</button><button class="ib" data-mc="next" aria-label="Next" ${q.length>1||mSource(u)?.list?'':'disabled'}>${IC.next}</button>
      <div class="mloop" role="group" aria-label="When a song ends">${LOOP_MODES.map(([k,l,t])=>`<button data-mloop="${k}" class="${S.musicLoop===k?'on':''}" title="${t}" aria-pressed="${S.musicLoop===k}">${l}</button>`).join('')}</div></div>
      <label class="svol"><span class="vlab">${IC.note}Music</span><input type="range" min="0" max="100" value="${S.musicVol??MUSIC_VOL_DEFAULT}" data-mvol aria-label="Music volume" ${sp?'disabled':''}>${sp?infoBtn('spInfo'+this.token,'About Spotify'):''}</label>
      ${sp?`<p class="note infot" id="spInfo${this.token}" hidden>Full songs need Spotify Premium signed in on this browser, otherwise 30-second previews. Volume is set in Spotify.</p>`:''}`;
    ctl.querySelectorAll('[data-mc]').forEach(b=>b.onclick=()=>this.step(b.dataset.mc==='next'?1:-1));
    ctl.querySelector('.mloop').onclick=e=>{const b=e.target.closest('[data-mloop]');if(!b)return;S.musicLoop=b.dataset.mloop;save();DECKS.forEach(d=>{d.paint();if(d.yt&&mSource(d.url)?.list)d.yt.setLoop?.(S.musicLoop==='one')})}}
}
/* music volume slider (shared by every deck) */
document.addEventListener('input',e=>{if(!e.target.matches('[data-mvol]'))return;S.musicVol=+e.target.value;DECKS.forEach(d=>d.applyVolume());document.querySelectorAll('[data-mvol]').forEach(x=>{if(x!==e.target)x.value=S.musicVol});clearTimeout(musicVolT);musicVolT=setTimeout(save,400)});
let musicVolT=null;
/* lower the music while the voice or a chime plays, so the timer is always easier to hear */
let duckT=null;
function duckFor(ms){DECKS.forEach(d=>d.setDuck(true));clearTimeout(duckT);duckT=setTimeout(()=>DECKS.forEach(d=>d.setDuck(false)),ms)}

/* ----- library sheet ----- */
function musicPicker(cur,cb){(S.musicLib||[]).forEach(m=>fillMeta(m));
  const row=m=>`<div class="mrow ${m.url===cur?'cur':''}" data-u="${esc(m.url)}"><span class="grip" aria-label="Hold and drag to reorder">${IC.grip}</span><button class="mplay" data-dragok data-play="${esc(m.url)}" aria-current="${m.url===cur}">${mthumbHtml(m.url)}<span class="mn"><b>${esc(m.name||mKind(m.url))}</b><small>${esc(mKind(m.url))}${playsHere(m.url)?'':' · opens in '+(mSource(m.url)?.type==='sp'?'Spotify':'YouTube')}</small></span>${m.url===cur?`<span class="mon">${playsHere(m.url)?'Playing':'Selected'}</span>`:''}</button><button class="xb" data-del="${esc(m.url)}" aria-label="Remove ${esc(m.name||mKind(m.url))}">${IC.x}</button></div>`;
  const draw=()=>{const L=S.musicLib||[];
    SH2.open(`<div class="dhead"><h3>Music</h3>${cur?'<button class="lk danger" id="mpOff">Stop music</button>':''}</div>
    <p class="sub shint">Plays top to bottom. Hold and drag to reorder.</p>
    ${MGROUPS.map(([k,l])=>{const g=L.filter(m=>mType(m.url)===k);return `<div class="k2 mgh">${l}<span>${g.length}</span></div>${g.length?`<div class="mlist" data-grp="${k}">${g.map(row).join('')}</div>`:`<p class="note mempty">No ${l.toLowerCase()} yet.</p>`}`}).join('')}
    <div class="k2 kinfo">Add a link${infoBtn('mpInfo','What can play here')}</div><p class="note infot" id="mpInfo" hidden>${SP_FULL?'YouTube songs and your own YouTube playlists play in full. Spotify plays in full only with Premium signed in on this browser. YouTube Mix can\'t play here.':'YouTube songs and your own YouTube playlists play in full. Spotify and YouTube Mix open in their own app.'}</p><div class="madd"><input id="mpUrl" placeholder="Spotify or YouTube link" inputmode="url" ${L.length?'':'data-focus'}><input id="mpName" placeholder="Name (optional)"><button class="yb" id="mpAdd">Add and play</button></div>
<p class="sub danger" id="mpErr" role="alert"></p>
    <div class="act"><span class="grow"></span><button class="yb" id="mpNo">Done</button></div>`);
    sheet2.querySelectorAll('.mlist').forEach(list=>{
      list.onclick=e=>{const d=e.target.closest('[data-del]');if(d){S.musicLib=S.musicLib.filter(x=>x.url!==d.dataset.del);save();if(d.dataset.del===cur){cur='';cb('')}draw();return}
        const p=e.target.closest('[data-play]');if(p){cur=p.dataset.play;cb(cur);SH2.close()}};
      dragSort(list,{rowSel:'.mrow',findList:()=>list,onDrop:()=>{const order=[...sheet2.querySelectorAll('.mlist .mrow')].map(r=>r.dataset.u);S.musicLib.sort((a,b)=>order.indexOf(a.url)-order.indexOf(b.url));save();DECKS.forEach(d=>d.paint())}})});
    $('#mpNo').onclick=()=>SH2.close();const off=$('#mpOff');if(off)off.onclick=()=>{cb('');SH2.close()};
    const add=()=>{const u=$('#mpUrl').value.trim();if(!mSource(u)){$('#mpErr').textContent='Paste a Spotify or YouTube link.';$('#mpUrl').focus();return}addMusic(u,$('#mpName').value);cb(u);SH2.close()};
    $('#mpAdd').onclick=add;$('#mpUrl').onkeydown=e=>{if(e.key==='Enter')add()};
    /* fill the name from the link's title after a short pause, unless you typed a name yourself */
    const nm=$('#mpName');let typed=false,tm=null,ask=0;nm.oninput=()=>{typed=!!nm.value.trim()};
    $('#mpUrl').oninput=()=>{clearTimeout(tm);$('#mpErr').textContent='';const u=$('#mpUrl').value.trim();if(!mSource(u)||typed)return;
      tm=setTimeout(async()=>{const n=++ask;nm.placeholder='Finding the title…';const r=await musicMeta(u);if(n!==ask||typed)return;nm.placeholder='Name (optional)';if(r?.title)nm.value=r.title},NAME_LOOKUP_MS)}};
  draw()}

/* ----- Focus tab deck ----- */
let focusDeck=null;
function renderMusic(){if(!focusDeck)focusDeck=new MusicDeck({now:$('#musicNow'),frame:$('#musicFrame'),ctl:$('#musicCtl')},{get:()=>S.music||'',set:u=>{S.music=u;save()}});
  $('#musicPick').textContent=S.music?'Library':'Choose';focusDeck.load(S.music||'')}
$('#musicPick').onclick=()=>musicPicker(S.music,u=>{S.music=u;save();if(focusDeck)focusDeck.load(u,{autoplay:!!u});renderMusic()});
