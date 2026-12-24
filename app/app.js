'use strict';
{
const SB_URL='https://trickxjveaxtlothkdsy.supabase.co';
const SB_KEY='sb_publishable_UC6aeBz6-5DIaH2SkRvCoA_AEDRpjn2';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,flowType:'pkce',detectSessionInUrl:true}});

const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https:\/\//i.test(u||'')?u:'';
const fmt=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
const media=p=>p?sb.storage.from('media').getPublicUrl(p).data.publicUrl:'';
const ts=d=>d?Date.parse(d)||0:0;
const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const dstr=d=>new Date(ts(d)).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'});
const DEFAULT_FAQ=[{q:'Hoe krijg ik nieuwe nummers?',a:'Die verschijnen vanzelf als je de app opent. Klik onderaan op Vernieuwen als je net iets nieuws verwacht.'},{q:'Kan ik mijn eigen nummer insturen?',a:'Ja, als je de artiest bent of toestemming hebt. Stuur het via support, dan zetten wij het erop.'}];

let admin=false,loggedIn=false,loaded=false,offline=false;
let tracks=[],links=[],ups=[],cos=[],weeks=[],site={};
let profiles=ls.get('hm-profiles',null)||[{id:'p1',name:'Ik',photo:null,color:'#ffcf3d'}];
let prof=ls.get('hm-prof','p1');if(!profiles.some(p=>p.id===prof))prof=profiles[0].id;
const K=k=>prof==='p1'?k:k+'@'+prof;
const SYNCED=['hm-fav','hm-pl','hm-follow','hm-genres'];
const pget=(k,d)=>ls.get(K(k),d),pset=(k,v)=>{ls.set(K(k),v);if(prof==='p1'&&SYNCED.includes(k)&&typeof queueSync==='function')queueSync()};
let favs=new Set(pget('hm-fav',[]));
let queue=[],qi=-1,shuffle=ls.get('hm-sh',false),repeat=ls.get('hm-rp',false);
const au=$('au');
const dlSet=new Set();
const canPlay=t=>!!t.audio_path&&(!offline||dlSet.has(t.id))&&(typeof okExpl!=='function'||okExpl(t));
const ext=t=>safeUrl(t.url);
// Artiesten gescheiden door een komma (of & / feat.) zijn losse artiesten; dezelfde naam telt overal maar één keer
const splitArtists=a=>String(a||'').split(/\s*(?:,|&|\bfeat\.|\bfeat\b|\bft\.|\bft\b|\bfeaturing\b)\s*/i).map(x=>x.replace(/[()\[\]]/g,'').trim()).filter(x=>x.length>0);
const artKey=a=>a.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
const allArtists=list=>{const m=new Map();for(const t of list)for(const a of splitArtists(t.artist)){const k=artKey(a);if(!m.has(k))m.set(k,a)}return m};
const follows_has=t=>splitArtists(t.artist).some(a=>follows.some(f=>artKey(f)===artKey(a)));
const appLink=()=>{const l=links.find(x=>x.cat==='app');return l?safeUrl(l.url):''};

/* ---------- data ---------- */
async function loadAll(fill=true){
  try{
    const q=(t,o,a=false)=>sb.from(t).select(t==='tracks'&&!admin?'id,title,artist,genre,url,audio_path,cover_path,duration,added,explicit':'*').order(o,{ascending:a});
    if(navigator.onLine===false)throw new Error('offline');
    const to=new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),8000));
    const [a,b,c,d,e,f]=await Promise.race([to,Promise.all([q('tracks','added'),q('links','created',true),q('news','date'),q('collabs','created',true),q('weeks','date'),sb.from('settings').select('*').eq('id',1).maybeSingle()])]);
    for(const r of [a,b,c,d,e,f])if(r.error)throw r.error;
    tracks=a.data;links=b.data;ups=c.data;cos=d.data;weeks=e.data;site=f.data||{};
    offline=false;ls.set('hm-cache',{tracks,links,ups,weeks,site,at:Date.now()});
  }catch(err){offline=true;console.error(err);const c=ls.get('hm-cache',null);if(c){tracks=c.tracks||[];links=c.links||[];ups=c.ups||[];weeks=c.weeks||[];site=c.site||{};toast('Geen internet: je ziet je laatst geladen muziek')}else toast('Geen verbinding met HosselMusic')}
  if(typeof afterLoad==='function')afterLoad();
  loaded=true;if(fill)fillTexts();render();
  if(typeof resumeLast==='function')resumeLast();
  if(!offline&&typeof loadArtPics==='function'&&!loadAll._pics){loadAll._pics=1;loadArtPics()}
  if(typeof pingUsage==='function')pingUsage();
}
const run=async(p,msg='Opgeslagen')=>{const r=await p;if(r&&r.error)throw r.error;await loadAll();if(msg)toast(msg)};
async function upload(file,folder){
  const extn=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'');
  const path=`${folder}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${extn}`;
  const {error}=await sb.storage.from('media').upload(path,file,{contentType:file.type||undefined,upsert:false});
  if(error)throw error;
  return path;
}
const rmMedia=(...p)=>{const l=p.filter(Boolean);if(l.length)sb.storage.from('media').remove(l).catch(()=>{})};

/* ---------- auth ---------- */
async function checkAdmin(){
  try{const {data,error}=await sb.rpc('is_admin');
    if(error){return /PGRST202|function|not find/i.test((error.code||'')+' '+(error.message||''))} // oude opzet: alleen jij had een account
    return data===true}catch{return false}
}
async function setAuth(session){
  try{const nm=session?.user?.user_metadata?.full_name||session?.user?.user_metadata?.name;const p0=profiles.find(x=>x.id==='p1')||profiles[0];if(nm&&(!p0.name||p0.name==='Ik')){p0.name=String(nm).slice(0,30);ls.set('hm-profiles',profiles)}}catch{}
  const was=loggedIn;loggedIn=!!session;admin=loggedIn?await checkAdmin():false;
  document.body.classList.toggle('admin',admin);document.body.classList.toggle('user',loggedIn);
  document.body.classList.toggle('gated',!loggedIn);$('gateWait').hidden=true;if(!loggedIn){au.pause()}
  $('loginBtn').textContent=loggedIn?'Uitloggen':'Inloggen';route();render();
  if(admin)setTimeout(()=>loadUsage(),400);
  if(loggedIn&&!was){loadAll(false);setTimeout(()=>{pullSync();registerDevice().then(()=>{if(document.getElementById('sec-app').classList.contains('on'))renderDevices()})},300)}
}
sb.auth.getSession().then(({data})=>setAuth(data.session));
sb.auth.onAuthStateChange((_e,s)=>{setTimeout(()=>setAuth(s),0)});
let lgMode='in';
function setLgMode(m){lgMode=m;$('lgTitle').textContent=m==='up'?'Account maken':'Inloggen';$('lgNameRow').hidden=m!=='up';$('lgSub').textContent=m==='up'?'Met een account heb je op je pc en je telefoon dezelfde playlists, favorieten en profiel.':'Log in met je HosselMusic-account.';$('lgGo').textContent=m==='up'?'Account maken':'Inloggen';$('lgSwitch').innerHTML=m==='up'?'Heb je al een account? <b>Inloggen</b>':'Nog geen account? <b>Account maken</b>';$('lgP').autocomplete=m==='up'?'new-password':'current-password';$('lgErr').hidden=true}
/* inloggen met Google */
async function googleLogin(){
  try{
    if(window.hmDesktop?.oauthStart){
      const redirectTo=await window.hmDesktop.oauthStart();if(!redirectTo){toast('Inloggen met Google lukt nu niet');return}
      const {data,error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:true}});if(error)throw error;
      window.hmDesktop.oauthOpen(data.url);toast('Log in via je browser en kom daarna terug');$('login').close();
    }else{
      const redirectTo=location.origin+location.pathname;
      const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo}});if(error)throw error;
    }
  }catch(e){console.error(e);$('lgErr').hidden=false;$('lgErr').textContent=/provider is not enabled|Unsupported provider/i.test(e.message||'')?'Inloggen met Google staat nog niet aan.':'Inloggen met Google lukte niet.'}
}
window.hmDesktop?.onOAuthCode?.(async d=>{
  if(!d||!d.code){toast('Inloggen met Google lukte niet');return}
  const {error}=await sb.auth.exchangeCodeForSession(d.code);toast(error?'Inloggen met Google lukte niet':'Ingelogd met Google');
});
for(const id of ['lgGoogle','gateGoogle']){const b=document.getElementById(id);if(b)b.addEventListener('click',googleLogin)}
$('lgSwitch').addEventListener('click',()=>setLgMode(lgMode==='up'?'in':'up'));
$('lgForgot').addEventListener('click',async()=>{const em=$('lgE').value.trim();if(!em){$('lgErr').hidden=false;$('lgErr').textContent='Vul eerst je e-mailadres in.';return}const {error}=await sb.auth.resetPasswordForEmail(em);$('lgErr').hidden=false;$('lgErr').textContent=error?'Dat lukte niet: '+error.message:'Check je mail voor een link om een nieuw wachtwoord te kiezen.'});
$('loginBtn').addEventListener('click',async()=>{if(loggedIn){await sb.auth.signOut();toast('Uitgelogd');location.hash='#home'}else{setLgMode('in');$('login').showModal()}});
$('lgX').addEventListener('click',()=>$('login').close());
$('gateUp').addEventListener('click',()=>{setLgMode('up');$('login').showModal()});
$('gateIn').addEventListener('click',()=>{setLgMode('in');$('login').showModal()});
$('loginF').addEventListener('submit',async e=>{e.preventDefault();
  const email=$('lgE').value.trim(),password=$('lgP').value;
  if(lgMode==='up'){
    const name=$('lgN').value.trim();if(password.length<8){$('lgErr').hidden=false;$('lgErr').textContent='Kies een wachtwoord van minstens 8 tekens.';return}
    const {data,error}=await sb.auth.signUp({email,password});
    if(error){$('lgErr').hidden=false;$('lgErr').textContent=/registered|exists/i.test(error.message)?'Er is al een account met dit e-mailadres. Log in.':/signup.*disabled|not allowed/i.test(error.message)?'Account maken staat nu uit.':'Account maken lukte niet: '+error.message;return}
    if(name){const p=profiles.find(x=>x.id==='p1')||profiles[0];p.name=name;saveProfiles()}
    $('lgP').value='';
    if(!data.session){$('lgErr').hidden=false;$('lgErr').textContent='Bijna klaar! Check je mail en klik op de link om je account te bevestigen. Log daarna in.';setLgMode('in');$('lgErr').hidden=false;$('lgErr').textContent='Check je mail en klik op de bevestigingslink. Log daarna hier in.';return}
    $('login').close();toast('Welkom bij HosselMusic'+(name?', '+name:'')+'!');return}
  const {error}=await sb.auth.signInWithPassword({email,password});
  if(error){$('lgErr').hidden=false;$('lgErr').textContent=/confirm/i.test(error.message)?'Bevestig eerst je e-mailadres via de link in je mail.':'Inloggen lukte niet. Klopt je e-mail en wachtwoord?';return}
  $('lgP').value='';$('login').close();toast('Ingelogd');setTimeout(()=>{if(admin)location.hash='#beheer'},600)});
$('refresh').addEventListener('click',()=>{loadAll();toast('Vernieuwd')});

/* ---------- routing ---------- */
const views=['home','muziek','artiest','playlists','stats','instellingen','profiel','week','info','beheer'];
function route(){
  let v=(location.hash||'#home').slice(1);
  if(!views.includes(v))v='home';
  if(v==='beheer'&&!admin)v='home';
  for(const x of views)$('v-'+x).classList.toggle('on',x===v);
  for(const a of $('nav').querySelectorAll('a'))if(a.getAttribute('href')!=='#'+v)a.removeAttribute('aria-current');else a.setAttribute('aria-current','page');
  window.scrollTo(0,0);
}
addEventListener('online',()=>{if(offline)loadAll(false)});
addEventListener('hashchange',()=>{route();if(location.hash==='#artiest'&&typeof renderArtist==='function')renderArtist()});

/* ---------- rendering ---------- */
const initial=t=>esc((t.artist||t.title||'H').trim().charAt(0).toUpperCase());
const cover=(t,cls='cv')=>t.cover_path&&!(typeof settings!=='undefined'&&settings.save)?`<img class="${cls}" src="${esc(media(t.cover_path))}" alt="">`:`<div class="${cls}" aria-hidden="true">${initial(t)}</div>`;
const curId=()=>queue[qi]?.id;
function row(t,list,pre=''){
  const playing=curId()===t.id&&!au.paused;
  return `<li class="tr${curId()===t.id?' cur':''}" data-id="${esc(t.id)}" data-list="${list}">
    ${canPlay(t)?`<button class="pb" data-act="play" aria-label="${playing?'Pauzeer':'Speel'} ${esc(t.title)}">${playing?'❚❚':'▶'}</button>`:ext(t)?`<a class="pb" href="${esc(ext(t))}" target="_blank" rel="noopener" aria-label="Luister ${esc(t.title)} (opent link)" style="color:inherit;text-decoration:none">↗</a>`:`<span class="pb" style="opacity:.4">♪</span>`}
    ${cover(t)}
    <div style="min-width:0">${pre}<div class="tt">${t.explicit?'<span class="ex" title="Expliciet">E</span>':''}${esc(t.title)}</div><div class="ta">${artLinks(t.artist)}</div></div>
    ${t.genre?`<span class="gn">${esc(t.genre)}</span>`:'<span></span>'}
    <div style="display:flex;align-items:center;gap:4px"><span class="du">${t.duration?fmt(t.duration):''}</span><button class="fav${favs.has(t.id)?' on':''}" data-act="fav" aria-label="Favoriet">${favs.has(t.id)?'★':'☆'}</button><button class="fav" data-act="add" aria-label="Toevoegen aan playlist" title="Toevoegen aan playlist">＋</button>${t.audio_path?`<button class="fav${dlSet.has(t.id)?' dl':''}" data-act="dl" aria-label="${dlSet.has(t.id)?'Gedownload':'Downloaden'}" title="${dlSet.has(t.id)?'Gedownload (klik om te verwijderen)':'Downloaden voor offline'}">${dlSet.has(t.id)?'✓':'⤓'}</button>`:''}${list==='pl'?`<button class="mv" data-act="up" aria-label="Omhoog">↑</button><button class="mv" data-act="down" aria-label="Omlaag">↓</button><button class="mv" data-act="out" aria-label="Uit playlist halen">✕</button>`:''}${ext(t)&&canPlay(t)?`<a class="fav" href="${esc(ext(t))}" target="_blank" rel="noopener" aria-label="Open link" style="text-decoration:none;display:grid;place-items:center">↗</a>`:''}</div>
  </li>`;
}
const okExpl=t=>!t.explicit||(typeof allowExplicit==='function'?allowExplicit():true);
const artLinks=a=>{const l=splitArtists(a);return l.length?l.map(x=>`<button type="button" class="al-a" data-artist="${esc(x)}">${esc(x)}</button>`).join(', '):'Onbekende artiest'};
const vis=()=>((typeof settings!=='undefined'&&settings.offOnly)?tracks.filter(t=>dlSet.has(t.id)):admin?tracks:tracks.filter(t=>canPlay(t)||ext(t))).filter(okExpl);
/* zoeken: precieze artiest gaat voor, daarna woorden die met je zoekterm beginnen */
const sNorm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function searchScore(t,q){
  const arts=splitArtists(t.artist).map(sNorm),title=sNorm(t.title);
  if(arts.includes(q))return 100;
  if(arts.some(a=>a.startsWith(q)))return 80;
  if(title===q)return 70;
  if(arts.some(a=>a.split(' ').some(w=>w.startsWith(q))))return 60;
  if(title.startsWith(q))return 50;
  if(q.includes(' ')?title.includes(q):title.split(' ').some(w=>w.startsWith(q)))return 40;
  return 0;
}
function libList(){
  const q=sNorm($('q').value),g=$('fg').value,s=$('so').value;
  let l=vis().filter(t=>!g||t.genre===g);
  if(s==='fav')l=l.filter(t=>favs.has(t.id));
  const c=(a,b)=>String(a||'').localeCompare(String(b||''),'nl');
  l.sort(s==='az'?(a,b)=>c(a.title,b.title):s==='art'?(a,b)=>c(a.artist,b.artist):(a,b)=>ts(b.added)-ts(a.added));
  if(q){
    const sc=new Map(l.map(t=>[t.id,searchScore(t,q)]));
    const top=Math.max(0,...sc.values());
    // zoek je precies een artiest, dan alleen zijn/haar nummers
    l=l.filter(t=>top>=100?sc.get(t.id)>=100:sc.get(t.id)>0);
    l.sort((a,b)=>sc.get(b.id)-sc.get(a.id));
  }
  return l;
}
function emptyState(msg){
  if(!loaded)return `<div class="empty"><h3>Muziek laden…</h3></div>`;
  if(offline)return `<div class="empty"><h3>Geen verbinding</h3><p class="mut">Check je internet en klik onderaan op Vernieuwen.</p></div>`;
  return `<div class="empty"><h3>${msg}</h3>${admin?'<p class="mut">Ga naar Beheer om je eerste mp3\'s toe te voegen.</p><a class="btn" href="#beheer">Naar beheer</a>':'<p class="mut">Kom snel terug, er komt muziek aan.</p>'}</div>`;
}
let _rq=false;function render(){if(_rq)return;_rq=true;Promise.resolve().then(()=>{_rq=false;renderNow()})}
function renderNow(){
  const v=vis();
  $('sN').textContent=v.length;
  if($('sA'))$('sA').textContent=allArtists(v).size;
  $('sT').textContent=fmt(v.reduce((a,t)=>a+(t.duration||0),0));
  const gs=[...new Set(v.map(t=>t.genre).filter(Boolean))].sort();
  const fg=$('fg'),cur=fg.value;
  fg.innerHTML='<option value="">Alle genres</option>'+gs.map(g=>`<option${g===cur?' selected':''}>${esc(g)}</option>`).join('');
  const nw=[...v].sort((a,b)=>ts(b.added)-ts(a.added)).slice(0,5);
  $('newList').innerHTML=nw.length?nw.map(t=>row(t,'new')).join(''):emptyState('Nog geen nummers');
  const l=libList();
  $('lib').innerHTML=l.length?l.map(t=>row(t,'lib')).join(''):(v.length?'<div class="empty"><h3>Niks gevonden</h3><p class="mut">Probeer een andere zoekterm of filter.</p></div>':emptyState('De bibliotheek is nog leeg'));
  $('upList').innerHTML=ups.length?ups.slice(0,6).map(u=>`<div class="up">${u.tag?`<span class="gn">${esc(u.tag)}</span> `:''}<b>${esc(u.title)}</b> <span class="mut small">${dstr(u.date)}</span><p>${esc(u.text)}</p></div>`).join(''):`<p class="mut">${loaded?'Nog geen nieuws.':'Laden…'}</p>`;
  renderWeek();
  if(site.welcome)$('welcome').textContent=site.welcome;
  if(site.about)$('about').textContent=site.about;
  if(site.support)$('support').textContent=site.support;
  const ct=[];
  if(site.email)ct.push(`<a class="lk" href="mailto:${esc(site.email)}"><div><b>E-mail</b><span class="mut small">${esc(site.email)}</span></div><span class="ar">↗</span></a>`);
  if(safeUrl(site.chat))ct.push(`<a class="lk" href="${esc(site.chat)}" target="_blank" rel="noopener"><div><b>Stuur ons een bericht</b><span class="mut small">Opent de supportchat</span></div><span class="ar">↗</span></a>`);
  $('contact').innerHTML=ct.join('');
  const fq=(site.faq&&site.faq.length)?site.faq:DEFAULT_FAQ;
  $('faq').innerHTML=fq.map(f=>`<details class="card"><summary>${esc(f.q)}</summary><p style="white-space:pre-line">${esc(f.a)}</p></details>`).join('');
  {const pd=$('pcDl');if(pd){const l=appLink();pd.hidden=!l;if(l)pd.href=l}}
  renderPl();
  renderProfile();
  renderForYou();
  renderMusicPrefs();
  if(document.getElementById('v-artiest').classList.contains('on'))renderArtist();
  renderArtSug();
  renderAccount();
  renderKids();
  renderHomeExtra();
  renderAdmin();
}
function renderWeek(){
  const byId=id=>tracks.find(t=>t.id===id);
  const w=weeks[0],t=w&&byId(w.track);
  if(!t)$('wkNow').innerHTML=`<div class="empty"><h3>${loaded?'Nog geen Track van de week':'Laden…'}</h3>${admin?'<a class="btn" href="#beheer">Kies er een in Beheer</a>':''}</div>`;
  else $('wkNow').innerHTML=`<div class="wk"><div>${t.cover_path?`<img class="big" src="${esc(media(t.cover_path))}" alt="">`:`<div class="big" aria-hidden="true">${initial(t)}</div>`}</div>
    <div><p class="mut">Week van ${new Date(ts(w.date)).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}</p><h3>${esc(t.title)}</h3><p style="font-size:20px">${esc(t.artist||'')}</p>
    <div class="info"><div><span>Artiest</span>${esc(t.artist||'–')}</div><div><span>Genre</span>${esc(t.genre||'–')}</div><div><span>Lengte</span>${t.duration?fmt(t.duration):'–'}</div><div><span>Toegevoegd</span>${new Date(ts(t.added)).toLocaleDateString('nl-NL')}</div></div>
    ${w.note?`<p style="white-space:pre-line">${esc(w.note)}</p>`:''}
    <button class="btn" data-wk="${esc(t.id)}">${canPlay(t)?'▶ Speel de Track van de week':'↗ Luister de Track van de week'}</button></div></div>`;
  const arc=weeks.slice(1).map(x=>({w:x,t:byId(x.track)})).filter(x=>x.t);
  $('wkArc').innerHTML=arc.length?arc.map(x=>row(x.t,'arc',`<div class="ta">${new Date(ts(x.w.date)).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'})}</div>`)).join(''):'<p class="mut">Vorige weken komen hier te staan.</p>';
}

/* ---------- playlists (privé, op deze pc) ---------- */
let pls=pget('hm-pl',[]),plSel=pget('hm-plsel',null);
const savePl=()=>pset('hm-pl',pls);
const curPl=()=>pls.find(p=>p.id===plSel)||null;
const plTracks=p=>p?p.tracks.map(id=>tracks.find(t=>t.id===id)).filter(Boolean):[];
const plLetter=p=>p.cover?`<img src="${esc(p.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`:esc((p.name||'P').trim().charAt(0).toUpperCase());
const shrinkCover=f=>new Promise((res,rej)=>{const u=URL.createObjectURL(f);const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=300;const x=c.getContext('2d');const m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,300,300);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82))};im.onerror=rej;im.src=u});
function newPl(name){const p={id:'pl'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:name||'Nieuwe playlist',tracks:[],created:Date.now()};pls.push(p);savePl();return p}
function renderPl(){
  if(plSel&&!curPl())plSel=null;
  if(!plSel&&pls.length)plSel=pls[0].id;
  const fav={id:'__fav',name:'Mijn favorieten',tracks:[...favs]};
  $('plList').innerHTML=[fav,...pls].map(p=>`<li><button data-pl="${esc(p.id)}" aria-current="${p.id===plSel}"><span class="plc" ${p.id==='__fav'?'style="background:var(--glow)"':''}>${p.id==='__fav'?'★':plLetter(p)}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</span><small>${plTracks(p).length}</small></button></li>`).join('');
  const p=plSel==='__fav'?fav:curPl();
  if(!p){$('plView').innerHTML='<div class="empty"><h3>Nog geen playlists</h3><p class="mut">Maak je eerste playlist en zet er nummers in met de + bij een nummer.</p></div>';return}
  const l=plTracks(p),dur=l.reduce((a,t)=>a+(t.duration||0),0),isFav=p.id==='__fav';
  $('plView').innerHTML=`<div class="plhd"><span class="plc" ${isFav?'style="background:var(--glow)"':''}>${isFav?'★':plLetter(p)}</span><div style="flex:1;min-width:0"><h3>${esc(p.name)}</h3>${p.desc?`<p style="margin:4px 0 6px;white-space:pre-line">${esc(p.desc)}</p>`:''}<span class="mut">${l.length} nummers${dur?' · '+fmt(dur):''}</span></div>
    <div class="cta"><button class="btn" data-plact="play" ${l.some(canPlay)?'':'disabled'}>▶ Afspelen</button><button class="btn ghost" data-plact="shuffle" ${l.some(canPlay)?'':'disabled'}>Shuffle</button>${isFav?'':'<button class="btn ghost sm" data-plact="rename">Bewerken</button><button class="btn ghost sm" data-plact="del">Verwijderen</button>'}</div></div>
    <ul class="tl">${l.length?l.map(t=>row(t,isFav?'favpl':'pl')).join(''):`<div class="empty"><h3>Deze playlist is nog leeg</h3><p class="mut">Ga naar Muziek en klik op de + bij een nummer.</p><a class="btn" href="#muziek">Naar muziek</a></div>`}</ul>`;
}
function addToPl(id){
  const t=tracks.find(x=>x.id===id);if(!t)return;
  ask('Toevoegen',`<p class="mut">${esc(t.title)}</p>${canPlay(t)?'<div class="row" style="margin-bottom:8px"><button type="button" class="btn ghost sm" data-qnext>Speel hierna</button><button type="button" class="btn ghost sm" data-qadd>Aan wachtrij toevoegen</button><button type="button" class="btn ghost sm" data-share>Delen</button></div>':''}<h3 style="font-size:16px;margin:8px 0">Playlist</h3><div class="pick">${pls.map(p=>`<button type="button" data-pick="${esc(p.id)}">${esc(p.name)}${p.tracks.includes(id)?' ✓':''}</button>`).join('')}</div><label>Of maak een nieuwe playlist<input id="plNm" placeholder="Naam van je playlist"></label>`,()=>{const n=$('plNm').value.trim();if(!n){toast('Kies een playlist of typ een naam');return}const p=newPl(n);p.tracks.push(id);savePl();toast('Toegevoegd aan '+p.name);render()});
}
document.addEventListener('click',e=>{
  const pk=e.target.closest('[data-pick]');
  if(pk){const p=pls.find(x=>x.id===pk.dataset.pick),id=$('dlgB').querySelector('p')&&addId;if(p&&addId){if(!p.tracks.includes(addId)){p.tracks.push(addId);savePl();toast('Toegevoegd aan '+p.name)}else toast('Staat al in '+p.name)}$('dlg').close();render();return}
  const pb=e.target.closest('[data-pl]');
  if(pb){plSel=pb.dataset.pl;pset('hm-plsel',plSel);renderPl();return}
  const a=e.target.closest('[data-plact]');if(!a)return;
  const p=curPl(),isFav=plSel==='__fav',l=isFav?plTracks({tracks:[...favs]}):plTracks(p);
  if(a.dataset.plact==='play'||a.dataset.plact==='shuffle'){const pl=l.filter(canPlay);const old=shuffle;shuffle=a.dataset.plact==='shuffle';playList(pl,0);shuffle=old}
  if(a.dataset.plact==='rename'&&p){form('Playlist bewerken',[{k:'name',l:'Naam',v:p.name},{k:'desc',l:'Beschrijving (mag leeg)',t:'area',v:p.desc||''},{k:'cover',l:'Cover van je playlist',t:'file'}].concat(p.cover?[{k:'rmc',l:'Cover weghalen',t:'chk',v:false}]:[]),async o=>{p.name=o.name||p.name;p.desc=o.desc.slice(0,300);if(o.cover){try{p.cover=await shrinkCover(o.cover)}catch{toast('Die foto lukt niet')}}if(o.rmc)delete p.cover;savePl();render();toast('Playlist opgeslagen')})}
  if(a.dataset.plact==='del'&&p)ask('Playlist verwijderen?',`<p class="mut">"${esc(p.name)}" wordt van deze pc verwijderd. De nummers blijven gewoon in HosselMusic.</p>`,()=>{pls=pls.filter(x=>x!==p);savePl();plSel=null;render()});
});
let addId=null;
$('plNew').addEventListener('click',()=>form('Nieuwe playlist',[{k:'name',l:'Naam'}],o=>{const p=newPl(o.name);plSel=p.id;pset('hm-plsel',plSel);render()}));

/* ---------- extra's: wachtrij, recent, stats, slaaptimer, nu aan het spelen ---------- */
let days=pget('hm-days',{}),recent=pget('hm-recent',[]),plays=pget('hm-plays',{}),listenSec=pget('hm-sec',0),lastT=null,counted=false;
function queueNext(t){if(!queue.length||qi<0){playList([t],0);return}queue.splice(qi+1,0,t);toast('Speelt hierna: '+t.title);renderQ()}
function queueAdd(t){if(!queue.length||qi<0){playList([t],0);return}queue.push(t);toast('Aan wachtrij toegevoegd');renderQ()}
function share(t){const txt=`🎧 ${t.title}${t.artist?' – '+t.artist:''} op HosselMusic${ext(t)?'\n'+ext(t):''}`;navigator.clipboard.writeText(txt).then(()=>toast('Gekopieerd, plak het in je chat'),()=>toast('Kopiëren lukte niet'))}
function renderQ(){
  const up=queue.slice(qi+1);
  const cur=queue[qi];
  $('qBody').innerHTML=(cur?`<p class="mut small">Nu</p><ul class="tl">${row(cur,'q')}</ul>`:'<p class="mut">Er speelt nog niks.</p>')+`<p class="mut small" style="margin-top:12px">Hierna (${up.length})</p><ul class="tl">${up.map((t,i)=>row(t,'q').replace('<li ',`<li data-qi="${qi+1+i}" `)).join('')||'<p class="mut small">Niks meer in de wachtrij.</p>'}</ul>`;
  $('npNextList').innerHTML=up.slice(0,5).map(t=>row(t,'q')).join('')||'<p class="mut">Niks meer in de wachtrij.</p>';
}
function renderNp(){
  const t=queue[qi];
  $('npT').textContent=t?t.title:'Niks aan het spelen';$('npA').textContent=t?(t.artist||''):'';
  $('npImg').setAttribute('href',t&&t.cover_path?media(t.cover_path):'icon.png');
  $('npPlay').textContent=au.paused?'▶ Afspelen':'❚❚ Pauze';
  renderQ();
}
const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let stRange=7;
function renderStats(){
  const pk=K('hm-pl-log');
  const byTrack=Object.entries(plays).map(([id,n])=>({t:tracks.find(x=>x.id===id),n})).filter(x=>x.t).sort((a,b)=>b.n-a.n);
  const totalPlays=byTrack.reduce((a,x)=>a+x.n,0);
  const n=stRange||Math.max(7,Math.min(60,Object.keys(days).length||7));
  const today=new Date();const list=[];
  for(let i=n-1;i>=0;i--){const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-i);list.push({d,s:days[dayKey(d)]||0})}
  const rangeSec=stRange?list.reduce((a,x)=>a+x.s,0):listenSec;
  let streak=0;for(let i=0;;i++){const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-i);if((days[dayKey(d)]||0)>=60)streak++;else if(i>0||streak>0)break;else continue;if(i>400)break}
  const arts={},gens={},artName={};for(const x of byTrack){for(const a of splitArtists(x.t.artist)){const k=artKey(a);artName[k]=artName[k]||a;arts[artName[k]]=(arts[artName[k]]||0)+x.n}if(x.t.genre)gens[x.t.genre]=(gens[x.t.genre]||0)+x.n}
  const top=(o)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const bars=(rows,lab)=>{const m=rows[0]?.[1]||1;return rows.length?rows.map(([k,v])=>`<div class="bar"><span class="tt">${esc(k)}</span><span class="du">${v}×</span><div class="tk"><i style="width:${Math.round(v/m*100)}%"></i></div></div>`).join(''):`<p class="mut small">${lab}</p>`};
  const maxDay=Math.max(60,...list.map(x=>x.s));
  const showDays=list.slice(-Math.min(list.length,stRange===30?30:14));
  const wd=['zo','ma','di','wo','do','vr','za'];
  $('stBody').innerHTML=`<div class="kpi"><div><b>${Math.round(rangeSec/60)}</b><span class="mut small">minuten geluisterd${stRange?` (${stRange} dagen)`:''}</span></div><div><b>${totalPlays}</b><span class="mut small">keer afgespeeld</span></div><div><b>${allArtists(byTrack.map(x=>x.t)).size}</b><span class="mut small">verschillende artiesten</span></div><div><b>${streak}</b><span class="mut small">dagen op rij geluisterd</span></div></div>
    <div class="card"><h3>Minuten per dag</h3><div class="days" style="--n:${showDays.length}">${showDays.map(x=>`<div class="${dayKey(x.d)===dayKey(today)?'today':''}" title="${Math.round(x.s/60)} min"><i style="height:${Math.round(x.s/maxDay*100)}%"></i><span>${showDays.length>14?x.d.getDate():wd[x.d.getDay()]}</span></div>`).join('')}</div></div>
    <div class="two" style="margin-top:16px"><div class="card"><h3>Meest gespeelde nummers</h3>${bars(byTrack.slice(0,10).map(x=>[x.t.title+(x.t.artist?' – '+x.t.artist:''),x.n]),'Luister wat nummers, dan zie je hier je toppers.')}</div>
    <div class="card"><h3>Top artiesten</h3>${bars(top(arts),'Nog geen artiesten.')}<h3 style="margin-top:20px">Top genres</h3>${bars(top(gens),'Nog geen genres.')}</div></div>`;
}
$('stRange').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;stRange=+b.dataset.r;for(const x of $('stRange').children)x.setAttribute('aria-pressed',x===b);renderStats()});
function invite(){
  const dl=appLink();
  const txt=`Yo! Download HosselMusic, dé app voor tunes van (inter)nationale artiesten 🎧${dl?'\n'+dl:''}`;
  ask('Vrienden uitnodigen',`<p class="mut">Stuur dit naar je vrienden:</p><div class="faqed" style="white-space:pre-line">${esc(txt)}</div>${dl?'':'<p class="note small">Er is nog geen downloadlink ingesteld. De beheerder zet die bij Beheer → Info &amp; support.</p>'}<div class="row"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Via WhatsApp</a><button type="button" class="btn ghost" id="invCopy">Kopiëren</button></div>`,null);
  $('invCopy').addEventListener('click',()=>navigator.clipboard.writeText(txt).then(()=>toast('Gekopieerd'),()=>toast('Kopiëren lukte niet')));
}
document.addEventListener('click',e=>{if(e.target.closest('[data-invite]'))invite();const rc=e.target.closest('[data-rc]');if(rc){const l=recent.map(id=>tracks.find(t=>t.id===id)).filter(t=>t&&canPlay(t));const k=l.findIndex(t=>t.id===rc.dataset.rc);if(k>=0){if(curId()===rc.dataset.rc)toggle();else playList(l,k)}}});
function renderHomeExtra(){
  const rl=recent.map(id=>tracks.find(t=>t.id===id)).filter(t=>t&&canPlay(t)).slice(0,6);
  $('recent').innerHTML=rl.length?rl.map(t=>`<button class="rcc" data-rc="${esc(t.id)}">${cover(t)}<span class="pp">${curId()===t.id&&!au.paused?'❚❚':'▶'}</span><span style="min-width:0"><span class="tt" style="display:block">${esc(t.title)}</span><span class="ta" style="display:block">${esc(t.artist||'')}</span></span></button>`).join(''):'<p class="mut">Nummers die je afspeelt komen hier te staan.</p>';
  renderStats();
  const top=Object.entries(plays).map(([id,n])=>({t:tracks.find(x=>x.id===id),n})).filter(x=>x.t).sort((a,b)=>b.n-a.n).slice(0,5);
  const arts={},an={};for(const x of top)for(const a of splitArtists(x.t.artist)){const k=artKey(a);an[k]=an[k]||a;arts[an[k]]=(arts[an[k]]||0)+x.n}
  const topArt=Object.entries(arts).sort((a,b)=>b[1]-a[1])[0];
  const max=top[0]?.n||1;
  $('stats').innerHTML=`<div class="stt"><div><b>${Math.round(listenSec/60)}</b><span class="mut small">minuten geluisterd</span></div><div><b>${Object.values(plays).reduce((a,b)=>a+b,0)}</b><span class="mut small">keer afgespeeld</span></div><div><b style="font-size:20px;margin-top:6px">${topArt?esc(topArt[0]):'–'}</b><span class="mut small">top artiest</span></div></div>`+
    (top.length?'<p class="mut small">Jouw meest gespeelde nummers</p>'+top.map(x=>`<div class="bar"><span class="tt">${esc(x.t.title)}</span><span class="du">${x.n}×</span><div class="tk"><i style="width:${Math.round(x.n/max*100)}%"></i></div></div>`).join(''):'<p class="mut">Luister wat nummers, dan zie je hier jouw toppers. Alleen jij ziet dit.</p>');
}
au.addEventListener('timeupdate',()=>{
  if(au.paused||settings.privateSession){lastT=au.currentTime;return}const now=au.currentTime;
  if(lastT!==null&&now>lastT&&now-lastT<2){const dt=now-lastT;listenSec+=dt;const dk=dayKey(new Date());days[dk]=(days[dk]||0)+dt;if(Math.floor(listenSec)%15===0)pset('hm-days',days);if(Math.floor(listenSec)%15===0)pset('hm-sec',listenSec)}
  lastT=now;
  const t=queue[qi];if(t&&!counted&&now>30){counted=true;plays[t.id]=(plays[t.id]||0)+1;pset('hm-plays',plays);pset('hm-sec',listenSec)}
});
au.addEventListener('seeking',()=>{lastT=null});
/* slaaptimer */
let sleepT=null,sleepEnd=false;
function setSleep(min){clearTimeout(sleepT);sleepT=null;sleepEnd=false;$('bSl').classList.remove('timer');
  if(min==='end'){sleepEnd=true;$('bSl').classList.add('timer');toast('Stopt na dit nummer');return}
  if(min){sleepT=setTimeout(()=>{fadeOut();sleepT=null;$('bSl').classList.remove('timer')},min*60000);$('bSl').classList.add('timer');toast(`Slaaptimer: ${min} minuten`)}else toast('Slaaptimer uit')}
function fadeOut(){const v=au.volume;let i=0;const f=setInterval(()=>{i++;au.volume=Math.max(0,v*(1-i/20));if(i>=20){clearInterval(f);au.pause();au.volume=v;toast('Slaaptimer: welterusten')}},150)}
$('bSl').addEventListener('click',()=>ask('Slaaptimer','<p class="mut">De muziek stopt vanzelf.</p><div class="pick">'+[[15,'15 minuten'],[30,'30 minuten'],[45,'45 minuten'],[60,'1 uur'],['end','Na dit nummer'],[0,'Uit']].map(x=>`<button type="button" data-sleep="${x[0]}">${x[1]}</button>`).join('')+'</div>',null));
/* panels */
const openQ=on=>{$('qp').hidden=!on;$('bQ').classList.toggle('on',on);if(on)renderQ()};
$('bQ').addEventListener('click',()=>openQ($('qp').hidden));
$('qClose').addEventListener('click',()=>openQ(false));
$('qClear').addEventListener('click',()=>{queue=queue.slice(0,qi+1);renderQ();toast('Wachtrij leeggemaakt')});
const openNp=on=>{$('np').hidden=!on;if(on)renderNp()};
$('openNp').addEventListener('click',()=>openNp(true));
$('openNp').addEventListener('keydown',e=>{if(e.key==='Enter')openNp(true)});
$('npClose').addEventListener('click',()=>openNp(false));
$('npPlay').addEventListener('click',()=>toggle());
$('npNext').addEventListener('click',()=>next(false));
$('npShare').addEventListener('click',()=>{const t=queue[qi];if(t)share(t)});
addEventListener('keydown',e=>{if(e.key==='Escape'){openNp(false);openQ(false)}});
document.addEventListener('click',e=>{
  const sl=e.target.closest('[data-sleep]');if(sl){$('dlg').close();const v=sl.dataset.sleep;setSleep(v==='end'?'end':+v);return}
  const t=addId&&tracks.find(x=>x.id===addId);
  if(e.target.closest('[data-qnext]')&&t){$('dlg').close();queueNext(t)}
  if(e.target.closest('[data-qadd]')&&t){$('dlg').close();queueAdd(t)}
  if(e.target.closest('[data-share]')&&t){$('dlg').close();share(t)}
});
/* Windows taakbalk-knoppen */
if(window.hmDesktop){window.hmDesktop.onMedia(a=>{if(a==='play')toggle();if(a==='next')next(false);if(a==='prev')prev()})}

/* ---------- profielen & instellingen ---------- */
const COLORS=['#ffcf3d','#9ff3ea','#ff7a59','#b99cff','#7ee081','#ff8fc7'];
const saveProfiles=()=>{ls.set('hm-profiles',profiles);if(typeof queueSync==='function')queueSync()};
const curProf=()=>profiles.find(p=>p.id===prof)||profiles[0];
const avatar=(p,cls='')=>p.photo?`<img src="${esc(p.photo)}" alt="">`:esc((p.name||'?').trim().charAt(0).toUpperCase());
function switchProfile(id){
  prof=id;ls.set('hm-prof',id);
  favs=new Set(pget('hm-fav',[]));pls=pget('hm-pl',[]);plSel=pget('hm-plsel',null);recent=pget('hm-recent',[]);plays=pget('hm-plays',{});listenSec=pget('hm-sec',0);days=pget('hm-days',{});follows=pget('hm-follow',[]);favGenres=pget('hm-genres',[]);
  toast('Profiel: '+curProf().name);render();
}
function renderProfile(){
  const p=curProf();
  const av=$('avBtn');av.innerHTML=avatar(p);av.style.background=p.color;
  const mins=Math.round(listenSec/60),nPl=pls.length,nFav=favs.size;
  $('prHead').innerHTML=`<div class="big" style="background:${esc(p.color)}">${avatar(p)}</div><div style="flex:1;min-width:0"><p class="mut" style="margin:0">Profiel</p><h2>${esc(p.name)}</h2><p class="mut">${nPl} playlist${nPl===1?'':'s'} · ${nFav} favorieten · ${mins} minuten geluisterd</p><div class="cta"><button class="btn" id="profEdit">Profiel bewerken</button><a class="btn ghost" href="#playlists">Mijn playlists</a></div></div>`;
  const ra=[...allArtists(recent.map(id=>tracks.find(t=>t.id===id)).filter(Boolean)).values()].slice(0,8);
  $('prHead').insertAdjacentHTML('beforeend',`<div style="flex-basis:100%">${settings.recentArt&&ra.length?`<h4>Onlangs afgespeelde artiesten</h4><div class="chips">${ra.map(a=>`<span class="gn">${esc(a)}</span>`).join('')}</div>`:''}${settings.plProf&&pls.length?`<h4>Playlists</h4><div class="chips">${pls.map(p=>`<button class="chip" data-pl="${esc(p.id)}" onclick="location.hash='#playlists'">${esc(p.name)}</button>`).join('')}</div>`:''}</div>`);
  $('profs').innerHTML=profiles.map(x=>`<button data-prof="${esc(x.id)}" aria-current="${x.id===prof}"><span class="pa" style="background:${esc(x.color)}">${avatar(x)}</span><span>${esc(x.name)}</span></button>`).join('');
}
const shrink=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d');const s=Math.min(im.width,im.height);x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,192,192);res(c.toDataURL('image/jpeg',.85))};im.onerror=rej;im.src=r.result};r.onerror=rej;r.readAsDataURL(f)});
function editProfile(p,isNew){
  ask(isNew?'Nieuw profiel':'Profiel bewerken',`<label>Naam<input id="pfN" value="${esc(p.name)}" required maxlength="30"></label>
    <label>Profielfoto<input type="file" id="pfF" accept="image/*"></label>${p.photo?'<label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="pfR" style="width:22px;height:22px"> Foto weghalen</label>':''}
    <div><span class="small mut">Kleur</span><div class="colors" id="pfC">${COLORS.map(c=>`<button type="button" data-col="${c}" aria-pressed="${c===p.color}" style="background:${c}" aria-label="Kleur ${c}"></button>`).join('')}</div></div>
    ${!isNew&&profiles.length>1?'<button type="button" class="btn ghost sm" id="pfDel">Dit profiel verwijderen</button>':''}`,async()=>{
    p.name=$('pfN').value.trim()||p.name;
    const sel=$('pfC').querySelector('[aria-pressed=true]');if(sel)p.color=sel.dataset.col;
    const f=$('pfF').files[0];if(f){try{p.photo=await shrink(f)}catch{toast('Die foto lukt niet')}}
    if($('pfR')&&$('pfR').checked)p.photo=null;
    if(isNew){profiles.push(p);saveProfiles();switchProfile(p.id)}else{saveProfiles();render()}
    toast('Profiel opgeslagen');
  });
}
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-col]');if(c){for(const b of c.parentElement.children)b.setAttribute('aria-pressed',b===c);return}
  const pf=e.target.closest('[data-prof]');if(pf){if(pf.dataset.prof!==prof)switchProfile(pf.dataset.prof);return}
  if(e.target.closest('#profEdit'))editProfile(curProf(),false);
  if(e.target.closest('#pfDel')){const p=curProf();$('dlg').close();ask('Profiel verwijderen?',`<p class="mut">"${esc(p.name)}" met alle playlists, favorieten en stats wordt van deze pc verwijderd.</p>`,()=>{for(const k of ['hm-fav','hm-pl','hm-plsel','hm-recent','hm-plays','hm-sec','hm-days'])try{localStorage.removeItem(K(k))}catch{}profiles=profiles.filter(x=>x!==p);saveProfiles();switchProfile(profiles[0].id)})}
});
$('profAdd').addEventListener('click',()=>editProfile({id:'p'+Date.now().toString(36),name:'',photo:null,color:COLORS[profiles.length%COLORS.length]},true));
let extrasReady=false;
let settings=Object.assign({background:true,autostart:false,notif:false,fade:true,newMusic:true,weekNotif:true,followNotif:true,save:false,offOnly:false,autoplay:true,lang:'nl',explicit:true,taste:true,create:false,recentArt:true,plProf:true,gapless:false,click:false,mono:false,norm:false,eq:{pre:'flat',b:0,m:0,t:0}},ls.get('hm-settings',{}));
settings.privateSession=false;
const applySettings=()=>{ls.set('hm-settings',{...settings,privateSession:false});window.hmDesktop?.setSettings(settings);if(extrasReady)applyExtras()};
for(const [id,k] of [['setBg','background'],['setAuto','autostart'],['setNotif','notif'],['setFade','fade'],['setNew','newMusic'],['setWeek','weekNotif'],['setFol','followNotif'],['setSave','save'],['setOffOnly','offOnly'],['setAutoplay','autoplay'],['setExpl','explicit'],['setTaste','taste'],['setCreate','create'],['setPrivate','privateSession'],['setRecentArt','recentArt'],['setPlProf','plProf'],['setGapless','gapless'],['setClick','click'],['setMono','mono'],['setNorm','norm']]){$(id).checked=!!settings[k];$(id).addEventListener('change',()=>{settings[k]=$(id).checked;applySettings();render();toast(settings.lang==='en'?'Saved':'Opgeslagen')})}
if(!window.hmDesktop){$('setBg').closest('label').hidden=true;$('setAuto').closest('label').hidden=true;$('quitApp').hidden=true}
window.hmDesktop?.getAutostart().then(v=>{settings.autostart=!!v;$('setAuto').checked=!!v}).catch(()=>{});
applySettings();
$('quitApp').addEventListener('click',()=>window.hmDesktop?.quit());
$('clearStats').addEventListener('click',()=>ask('Stats wissen?','<p class="mut">Je luistertijd, meest gespeelde nummers en laatst geluisterd worden gewist. Playlists en favorieten blijven.</p>',()=>{plays={};listenSec=0;recent=[];days={};pset('hm-days',days);pset('hm-plays',plays);pset('hm-sec',0);pset('hm-recent',recent);render();toast('Stats gewist')}));
/* zacht overgaan: laatste 4 seconden rustig zachter */
let baseVol=null;
au.addEventListener('timeupdate',()=>{if(!settings.fade||settings.gapless||!au.duration||au.muted)return;const left=au.duration-au.currentTime;const v=$('vo').value/100;if(left<4&&left>0){au.volume=Math.max(0,v*left/4)}else if(au.volume!==v&&left>=4){au.volume=v}});
function notifyTrack(t){if(!settings.notif||document.hasFocus()||!('Notification' in window))return;try{new Notification(t.title,{body:(t.artist||'')+' · HosselMusic',icon:t.cover_path?media(t.cover_path):'icon.png',silent:true})}catch{}}

/* ---------- downloads (offline) ---------- */
const idb=(()=>{let p=null;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('hosselmusic-dl',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=(m,f)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction('audio',m),st=t.objectStore('audio'),r=f(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}));
  return{put:(k,v)=>tx('readwrite',s=>s.put(v,k)),get:k=>tx('readonly',s=>s.get(k)),del:k=>tx('readwrite',s=>s.delete(k)),keys:()=>tx('readonly',s=>s.getAllKeys()),clear:()=>tx('readwrite',s=>s.clear())}})();
idb.keys().then(k=>{k.forEach(x=>dlSet.add(x));render()}).catch(()=>{});
let blobUrl='';
async function playSrc(t){
  au.preload=settings.save?'none':'metadata';
  let b=null;if(dlSet.has(t.id)){try{b=await idb.get(t.id)}catch{}}
  if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=''}
  if(b){blobUrl=URL.createObjectURL(b);au.src=blobUrl}else if(!offline)au.src=media(t.audio_path);else{toast('Dit nummer is niet gedownload');return}
  au.play().catch(()=>{});
}
const downloading=new Set();
async function download(t){
  if(downloading.has(t.id)||dlSet.has(t.id))return;downloading.add(t.id);toast('Downloaden: '+t.title);
  try{const r=await fetch(media(t.audio_path));if(!r.ok)throw 0;const b=await r.blob();await idb.put(t.id,b);dlSet.add(t.id);toast('Gedownload: '+t.title)}catch{toast('Downloaden lukte niet')}
  downloading.delete(t.id);render();
}
async function unDownload(t){await idb.del(t.id).catch(()=>{});dlSet.delete(t.id);toast('Download verwijderd');render()}
async function downloadMany(list){for(const t of list.filter(x=>x.audio_path&&!dlSet.has(x.id)))await download(t)}
function similar(t){
  const recentSet=new Set(recent.slice(0,15));const pool=tracks.filter(x=>canPlay(x)&&x.id!==t.id&&!recentSet.has(x.id));
  const tk=new Set(splitArtists(t.artist).map(artKey));const sc=x=>(splitArtists(x.artist).some(a=>tk.has(artKey(a)))?3:0)+(x.genre&&x.genre===t.genre?2:0)+(follows_has(x)?1:0)+(settings.taste&&plays[x.id]?Math.min(2,plays[x.id]/5):0)+Math.random();
  return pool.sort((a,b)=>sc(b)-sc(a))[0]||null;
}

/* ---------- instellingen ---------- */
let follows=pget('hm-follow',[]),favGenres=pget('hm-genres',[]);
const APP_VERSION='2.0.0';
$('setNav').addEventListener('click',e=>{const b=e.target.closest('[data-sec]');if(!b)return;for(const x of $('setNav').children)x.setAttribute('aria-current',x===b);for(const x of document.querySelectorAll('.sec'))x.classList.toggle('on',x.id==='sec-'+b.dataset.sec);if(b.dataset.sec==='app')renderDevices();if(b.dataset.sec==='off')renderDl()});
function renderMusicPrefs(){
  const arts=[...allArtists(tracks).values()].sort((a,b)=>a.localeCompare(b,'nl'));
  const gens=[...new Set(tracks.map(t=>(t.genre||'').trim()).filter(Boolean))].sort();
  $('artChips').innerHTML=arts.map(a=>`<button class="chip" data-follow="${esc(a)}" aria-pressed="${follows.includes(a)}">${follows.includes(a)?'✓ ':''}${esc(a)}</button>`).join('')||`<p class="mut small">${T('noArt')}</p>`;
  $('genChips').innerHTML=gens.map(g=>`<button class="chip" data-genre="${esc(g)}" aria-pressed="${favGenres.includes(g)}">${esc(g)}</button>`).join('')||`<p class="mut small">${T('noGen')}</p>`;
}
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-follow]');if(f){const a=f.dataset.follow;follows=follows.includes(a)?follows.filter(x=>x!==a):[...follows,a];pset('hm-follow',follows);toast(follows.includes(a)?T('following')+' '+a:T('unfollowed')+' '+a);render();return}
  const g=e.target.closest('[data-genre]');if(g){const a=g.dataset.genre;favGenres=favGenres.includes(a)?favGenres.filter(x=>x!==a):[...favGenres,a];pset('hm-genres',favGenres);render();return}
});
function renderForYou(){
  const tasteG=settings.taste?Object.entries(plays).map(([id,n])=>[tracks.find(x=>x.id===id),n]).filter(x=>x[0]&&x[0].genre).reduce((o,[t,n])=>(o[t.genre]=(o[t.genre]||0)+n,o),{}):{};
  const topG=Object.entries(tasteG).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  const l=tracks.filter(t=>canPlay(t)&&(follows_has(t)||favGenres.includes(t.genre)||topG.includes(t.genre))).sort((a,b)=>ts(b.added)-ts(a.added)).slice(0,6);
  $('forYou').innerHTML=l.length?`<div class="sech"><h2>${T('forYou')}</h2><a class="btn ghost sm" href="#instellingen" data-goset="muz">${T('adjust')}</a></div><div class="rc" style="margin-bottom:28px">${l.map(t=>`<button class="rcc" data-fy="${esc(t.id)}">${cover(t)}<span class="pp">▶</span><span style="min-width:0"><span class="tt" style="display:block">${esc(t.title)}</span><span class="ta" style="display:block">${esc(t.artist||'')}</span></span></button>`).join('')}</div>`:'';
}
document.addEventListener('click',e=>{const fy=e.target.closest('[data-fy]');if(fy){const l=tracks.filter(t=>canPlay(t)&&(follows_has(t)||favGenres.includes(t.genre))).sort((a,b)=>ts(b.added)-ts(a.added));const k=l.findIndex(t=>t.id===fy.dataset.fy);if(k>=0)playList(l,k)}
  const gs=e.target.closest('[data-goset]');if(gs){setTimeout(()=>{const b=$('setNav').querySelector(`[data-sec="${gs.dataset.goset}"]`);if(b)b.click()},50)}});
async function renderDl(){
  let bytes=0;try{const est=await navigator.storage?.estimate?.();bytes=est?.usage||0}catch{}
  $('dlInfo').textContent=`${dlSet.size} ${T('songsDl')} · ${(bytes/1048576).toFixed(0)} MB`;
}
$('dlAllFav').addEventListener('click',()=>downloadMany(tracks.filter(t=>favs.has(t.id))).then(renderDl));
$('dlClear').addEventListener('click',()=>ask(T('dlclear')+'?','<p class="mut">'+T('dlcleard')+'</p>',async()=>{await idb.clear().catch(()=>{});dlSet.clear();render();renderDl();toast(T('done'))}));
const devPlatform=()=>{const ua=navigator.userAgent;const os=/iPhone|iPad/.test(ua)?'iPhone':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':'Computer';return (window.hmDesktop?'pc-app · ':((navigator.standalone||matchMedia('(display-mode: standalone)').matches)?'app op beginscherm · ':'browser · '))+os};
const devIcon=pl=>/iPhone|Android/.test(pl)?'📱':'💻';
let devId=ls.get('hm-device',null);if(!devId){devId='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);ls.set('hm-device',devId)}
let myDevices=[];
async function registerDevice(){
  if(!loggedIn)return;
  try{const {error}=await sb.from('devices').upsert({id:devId,name:devPlatform(),platform:devPlatform(),version:APP_VERSION,last_seen:new Date().toISOString()});if(error)throw error;
    const r=await sb.from('devices').select('*').order('last_seen',{ascending:false});if(!r.error)myDevices=r.data||[]}catch(e){myDevices=null}
}
function ago(d){const m=Math.round((Date.now()-ts(d))/60000);return m<2?'nu actief':m<60?m+' min geleden':m<1440?Math.round(m/60)+' uur geleden':Math.round(m/1440)+' dagen geleden'}
function renderDevices(){
  const here=devPlatform();
  let h='';
  if(loggedIn&&myDevices&&myDevices.length){
    h+=`<p class="mut">Apparaten waarop je met je account bent ingelogd:</p>`+myDevices.map(d=>`<div class="dev"><span class="di">${devIcon(d.platform)}</span><div style="flex:1;min-width:0"><b>${esc(d.platform||'Apparaat')}${d.id===devId?' · dit apparaat':''}</b><br><span class="mut small">HosselMusic ${esc(d.version||'')} · ${ago(d.last_seen)}</span></div>${d.id===devId?'<span class="off">Actief</span>':`<button class="btn ghost sm" data-devrm="${esc(d.id)}">Verwijderen</button>`}</div>`).join('');
  }else{
    h+=`<div class="dev"><span class="di">${devIcon(here)}</span><div style="flex:1"><b>${T('thisDevice')} · ${esc(here)}</b><br><span class="mut small">HosselMusic ${APP_VERSION} · ${profiles.length} ${T('profiles')} · ${dlSet.size} ${T('songsDl')}</span></div><span class="off">${T('active')}</span></div>`;
    if(loggedIn&&myDevices===null)h+=`<p class="note small">Voer eerst de extra SQL-regels voor apparaten uit in Supabase.</p>`;
  }
  h+=`<div class="card" style="margin-top:14px"><h4 style="margin-top:0">HosselMusic op andere apparaten</h4><p class="mut small" style="margin:0">📱 Telefoon: open <b>hosselmusic.github.io</b>. Op iPhone in Safari: Delen → Zet op beginscherm. Op Android in Chrome: ⋮ → Toevoegen aan startscherm.<br>💻 Pc: download de app via de knop op de site.</p></div>`;
  h+=`<p class="mut small">${loggedIn?'Je profiel, playlists, favorieten en gevolgde artiesten zijn gelijk op al je apparaten. Downloads en stats blijven per apparaat.':T('devNote')}</p>`;
  $('devBody').innerHTML=h;
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-devrm]');if(!b)return;await sb.from('devices').delete().eq('id',b.dataset.devrm);myDevices=(myDevices||[]).filter(d=>d.id!==b.dataset.devrm);renderDevices();toast('Apparaat verwijderd')});
/* account-sync: profiel + playlists + favorieten + gevolgde artiesten gelijk op al je apparaten */
let syncTimer=null,syncing=false;
const syncPayload=()=>{const p=profiles.find(x=>x.id==='p1')||profiles[0];return {profile:{name:p.name,photo:p.photo,color:p.color},fav:ls.get('hm-fav',[]),pl:ls.get('hm-pl',[]),follow:ls.get('hm-follow',[]),genres:ls.get('hm-genres',[])}};
function queueSync(){if(!loggedIn||syncing)return;clearTimeout(syncTimer);syncTimer=setTimeout(pushSync,1500)}
async function pushSync(){try{const at=new Date().toISOString();const {error}=await sb.from('user_data').upsert({data:syncPayload(),updated:at});if(!error)ls.set('hm-sync-at',at)}catch{}}
async function pullSync(){
  if(!loggedIn)return;
  try{const {data,error}=await sb.from('user_data').select('*').maybeSingle();if(error)return;
    const local=ls.get('hm-sync-at',null);
    if(data&&data.data&&(!local||ts(data.updated)>ts(local))){
      syncing=true;const d=data.data,p=profiles.find(x=>x.id==='p1')||profiles[0];
      if(d.profile){p.name=d.profile.name||p.name;p.photo=d.profile.photo??p.photo;p.color=d.profile.color||p.color;ls.set('hm-profiles',profiles)}
      if(Array.isArray(d.fav))ls.set('hm-fav',d.fav);if(Array.isArray(d.pl))ls.set('hm-pl',d.pl);if(Array.isArray(d.follow))ls.set('hm-follow',d.follow);if(Array.isArray(d.genres))ls.set('hm-genres',d.genres);
      ls.set('hm-sync-at',data.updated);
      if(prof==='p1'){favs=new Set(ls.get('hm-fav',[]));pls=ls.get('hm-pl',[]);follows=ls.get('hm-follow',[]);favGenres=ls.get('hm-genres',[])}
      syncing=false;render();toast('Je profiel is bijgewerkt vanaf je andere apparaat');
    }else await pushSync();
  }catch{syncing=false}
}
const INFO=[
 ['Versie en wat is nieuw',`HosselMusic ${APP_VERSION}\n\nNieuw in deze versie:\n• Instellingen met meldingen, taal, muziek en artiesten, apparaten en offline luisteren\n• Nummers downloaden voor offline luisteren, ook in het vliegtuig\n• Artiesten volgen en een rij "Voor jou" op de homepage\n• Automatisch doorspelen met vergelijkbare nummers\n• Luisterstats per dag, top artiesten en genres\n• Profielen met profielfoto\n• Vrienden uitnodigen\n• Blijft spelen via het icoontje rechtsonder`],
 ['Privacybeleid','HosselMusic verzamelt zo weinig mogelijk.\n\n• Je profielen, playlists, favorieten, stats en downloads staan op je eigen apparaat. Heb je een account, dan worden je e-mailadres, profiel, playlists, favorieten, gevolgde artiesten en een lijst van je apparaten bij je account bewaard, zodat alles op al je apparaten gelijk is. Alleen jij kunt die gegevens zien. Wil je je account laten verwijderen? Neem contact op via Info & support.\n• Om muziek te laden maakt de app verbinding met onze opslag (Supabase, servers in de EU). Daarbij wordt zoals bij elke website je IP-adres verwerkt.\n• We tellen anoniem hoeveel apparaten HosselMusic per dag gebruiken: alleen een willekeurige code en het soort apparaat (pc, iPhone, Android of website), zonder naam of e-mail.\n• We verkopen geen gegevens en tonen geen reclame.\n• Je kunt alles wissen door je profiel te verwijderen of de app te verwijderen.\n\nVragen? Neem contact op via Info & support.'],
 ['Gebruiksvoorwaarden','• HosselMusic is gratis en bedoeld voor persoonlijk gebruik.\n• Je mag de app delen met vrienden, maar niet aanpassen of als je eigen app uitgeven.\n• Muziek in HosselMusic mag je niet doorverkopen of zelf openbaar verspreiden.\n• We doen ons best dat alles werkt, maar kunnen niet beloven dat de app altijd beschikbaar is.\n• We kunnen deze voorwaarden aanpassen. De nieuwste versie staat altijd hier.'],
 ['Regels van het platform','• Op HosselMusic staat alleen muziek waarvan de artiest toestemming heeft gegeven.\n• Geen leaks, geen gestolen of illegaal gedeelde nummers.\n• Geen haat, discriminatie of bedreigingen in teksten bij nummers of nieuws.\n• Ben je artiest en staat jouw muziek er zonder toestemming op? Laat het weten via Info & support, dan halen we het meteen weg.'],
 ['Cookiebeleid','HosselMusic gebruikt geen cookies voor reclame of tracking. De app bewaart alleen instellingen, profielen en downloads lokaal op je apparaat, zodat alles werkt zoals je het hebt ingesteld.'],
 ['Licenties van derden','HosselMusic is gemaakt met open-source software:\n\n• Electron – MIT-licentie\n• Chromium – BSD-licentie\n• Supabase JS – MIT-licentie\n• Lettertype Maven Pro – SIL Open Font License 1.1\n• Lettertype Sedgwick Ave Display – SIL Open Font License 1.1\n\nDe volledige licentieteksten staan in de installatiemap van HosselMusic.'],
 ['Ondersteuning','Hulp nodig of een fout gevonden? Ga naar Info & support voor contact en veelgestelde vragen.']
];
function renderInfo(){$('infoBody').innerHTML=INFO.map(([h,b])=>`<details class="card"><summary>${esc(h)}</summary><p style="white-space:pre-line">${esc(b)}</p>${h==='Ondersteuning'?'<a class="btn ghost sm" href="#info">Naar Info &amp; support</a>':''}</details>`).join('')}
/* meldingen bij nieuwe muziek */
function sysNotify(title,body){if(!('Notification' in window))return;try{new Notification(title,{body,icon:'icon.png',silent:true})}catch{}}
function afterLoad(){
  if(offline||!tracks.length)return;
  const newest=Math.max(...tracks.map(t=>ts(t.added))),seen=ls.get('hm-seen',0);
  if(seen&&newest>seen){const nw=tracks.filter(t=>ts(t.added)>seen);
    const fol=nw.filter(t=>follows_has(t));
    if(settings.followNotif&&fol.length)sysNotify('Nieuw van '+fol[0].artist,fol.map(t=>t.title).slice(0,3).join(', '));
    else if(settings.newMusic)sysNotify('Nieuw op HosselMusic',nw.length===1?`${nw[0].title}${nw[0].artist?' – '+nw[0].artist:''}`:`${nw.length} nieuwe nummers`)}
  ls.set('hm-seen',newest);
  const w=weeks[0];if(w){const ws=ls.get('hm-seenweek',null);if(ws&&ws!==w.id&&settings.weekNotif){const t=tracks.find(x=>x.id===w.track);if(t)sysNotify('Nieuwe Track van de week',t.title+(t.artist?' – '+t.artist:''))}ls.set('hm-seenweek',w.id)}
}
/* taal */
const I18N={en:{settings:'Settings',s_notif:'Notifications',s_lang:'Language',s_music:'Music and artists',s_devices:'Apps and devices',s_offline:'Data saver and offline',s_play:'Playback',s_info:'About',
 n1:'Notify on next song',n1d:'A small message when the next song starts.',n2:'New music on HosselMusic',n2d:'A notification when new songs are added.',n3:'New Track of the week',n3d:'A notification when there is a new Track of the week.',n4:'Artists you follow',n4d:'A notification for new music from artists you follow.',
 langd:'Choose the language of the app.',muzd:'Follow artists and pick your favourite genres. Your home page will show music that suits you first.',artists:'Artists',genres:'Genres',
 o1:'Data saver',o1d:'Don\u2019t load covers and only load songs when you press play.',o2:'Show downloaded music only',o2d:'Handy on a plane or without internet.',dls:'Downloads',dlfav:'Download favourites',dlclear:'Delete all downloads',
 p1:'Keep playing when I close the window',p1d:'HosselMusic moves to the icon next to the clock.',p2:'Start with Windows',p2d:'HosselMusic starts when you turn on your PC.',p3:'Smooth transitions',p3d:'The end of a song fades out gently.',p4:'Autoplay',p4d:'When your queue ends, HosselMusic plays similar songs.',clearstats:'Clear stats of this profile',quit:'Quit HosselMusic',
 nav_home:'Home',nav_muziek:'Music',nav_playlists:'Playlists',nav_week:'Track of the week',nav_stats:'Stats',nav_info:'Info & support',nav_beheer:'Admin',
 noArt:'No artists yet.',noGen:'No genres yet.',following:'Following',unfollowed:'Unfollowed',forYou:'For you',adjust:'Adjust',songsDl:'songs downloaded',dlcleard:'All downloaded songs will be removed from this device.',done:'Done',
 s_acc:'Account',s_kids:'Parental controls',s_content:'Content and display',s_priv:'Privacy and social',c1:'Allow explicit content',c2:'Taste profile',c3:'"Create" button in navigation',v1:'Private session',v2:'Show recently played artists',v3:'Show playlists on your profile',p5:'Gapless playback',p6:'Button sounds',p7:'Mono audio',p8:'Normalize volume',eq:'Equalizer',preset:'Preset',mini:'Mini player (always on top)',
 thisDevice:'This device',profiles:'profiles',active:'Active',phone:'Phone',phoneD:'The HosselMusic phone app is coming soon.',devNote:'Your profiles, playlists and downloads are stored on this device only.'},
 de:{settings:'Einstellungen',s_acc:'Konto',s_notif:'Benachrichtigungen',s_kids:'Jugendschutz',s_content:'Inhalt und Anzeige',s_priv:'Datenschutz und Soziales',s_lang:'Sprache',s_music:'Musik und Künstler',s_devices:'Apps und Geräte',s_offline:'Datensparmodus und offline',s_play:'Wiedergabe',s_info:'Informationen',
 n1:'Benachrichtigung beim nächsten Song',n2:'Neue Musik auf HosselMusic',n3:'Neuer Track der Woche',n4:'Künstler, denen du folgst',langd:'Wähle die Sprache der App.',artists:'Künstler',genres:'Genres',o1:'Datensparmodus',o2:'Nur heruntergeladene Musik anzeigen',dls:'Downloads',dlfav:'Favoriten herunterladen',dlclear:'Alle Downloads löschen',
 p1:'Weiterspielen, wenn ich das Fenster schließe',p2:'Mit Windows starten',p3:'Sanfte Übergänge',p4:'Autoplay',p5:'Lückenlose Wiedergabe',p6:'Bedientöne',p7:'Mono-Audio',p8:'Lautstärke normalisieren',eq:'Equalizer',preset:'Voreinstellung',mini:'Mini-Player (immer im Vordergrund)',clearstats:'Statistiken dieses Profils löschen',quit:'HosselMusic beenden',
 c1:'Explizite Inhalte erlauben',c2:'Geschmacksprofil',c3:'"Erstellen"-Button in der Navigation',v1:'Private Sitzung',v2:'Zuletzt gehörte Künstler anzeigen',v3:'Playlists im Profil anzeigen',
 nav_home:'Start',nav_muziek:'Musik',nav_playlists:'Playlists',nav_week:'Track der Woche',nav_stats:'Statistiken',nav_info:'Info & Support',nav_beheer:'Verwaltung',
 noArt:'Noch keine Künstler.',noGen:'Noch keine Genres.',following:'Du folgst',unfollowed:'Nicht mehr folgen:',forYou:'Für dich',adjust:'Anpassen',songsDl:'Songs heruntergeladen',dlcleard:'Alle heruntergeladenen Songs werden von diesem Gerät entfernt.',done:'Fertig',thisDevice:'Dieses Gerät',profiles:'Profile',active:'Aktiv',phone:'Telefon',phoneD:'Die HosselMusic-App für dein Telefon kommt bald.',devNote:'Deine Profile, Playlists und Downloads sind nur auf diesem Gerät gespeichert.'},
 nl:{noArt:'Nog geen artiesten.',noGen:'Nog geen genres.',following:'Je volgt nu',unfollowed:'Niet meer volgen:',forYou:'Voor jou',adjust:'Aanpassen',songsDl:'nummers gedownload',dlclear:'Alle downloads wissen',dlcleard:'Alle gedownloade nummers worden van dit apparaat verwijderd.',done:'Klaar',
 thisDevice:'Dit apparaat',profiles:'profielen',active:'Actief',phone:'Telefoon',phoneD:'De HosselMusic-app voor je telefoon komt eraan.',devNote:'Je profielen, playlists en downloads staan alleen op dit apparaat.'}};
const nlText={};
const T=k=>(I18N[settings.lang]||{})[k]??I18N.nl[k]??nlText[k]??k;
function applyLang(){
  document.documentElement.lang=settings.lang;
  for(const el of document.querySelectorAll('[data-i18n]')){const k=el.dataset.i18n;if(!(k in nlText))nlText[k]=el.textContent;el.textContent=settings.lang!=='nl'&&I18N[settings.lang]?.[k]?I18N[settings.lang][k]:nlText[k]}
  for(const a of $('nav').querySelectorAll('a')){const k='nav_'+a.getAttribute('href').slice(1);if(!(k in nlText))nlText[k]=a.textContent;a.textContent=settings.lang!=='nl'&&I18N[settings.lang]?.[k]?I18N[settings.lang][k]:nlText[k]}
  for(const b of $('langSeg').children)b.setAttribute('aria-pressed',b.dataset.lang===settings.lang);
}
$('langSeg').addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b)return;settings.lang=b.dataset.lang;ls.set('hm-settings',settings);applyLang();render();toast({en:'Language: English',de:'Sprache: Deutsch',nl:'Taal: Nederlands'}[settings.lang])});

/* ---------- account, ouderlijk toezicht, audio-effecten ---------- */
const kidProf=()=>!!curProf().kid;
const allowExplicit=()=>settings.explicit&&!(curProf().kid&&curProf().noExplicit!==false);
let pinOk=false;
function needPin(then){const p=curProf();if(!p.kid||!p.pin||pinOk){then();return}
  ask('Pincode','<p class="mut">Dit profiel heeft ouderlijk toezicht. Vul de pincode in.</p><label>Pincode<input id="pinIn" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>',()=>{if($('pinIn').value===p.pin){pinOk=true;then()}else toast('Verkeerde pincode')})}
function renderAccount(){
  const p=curProf();
  $('accBody').innerHTML=`<div class="dev"><span class="pa" style="width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:22px;color:var(--accInk);overflow:hidden;background:${esc(p.color)}">${avatar(p)}</span><div style="flex:1;min-width:0"><b>${esc(p.name)}</b><br><span class="mut small">Gebruikersnaam van dit profiel</span></div><button class="btn ghost sm" id="accEdit">Wijzigen</button></div>
   <p class="mut small">${loggedIn?'Je gebruikersnaam, profielfoto en kleur zijn gelijk op al je apparaten.':'Je gebruikersnaam, profielfoto en kleur pas je hier aan. Zonder account staat alles alleen op dit apparaat.'}</p>${loggedIn?'':'<div class="card" style="margin-top:16px"><h4 style="margin-top:0">Account maken</h4><p class="mut small">Met een gratis account heb je op je pc en je telefoon dezelfde playlists, favorieten en profiel, net als bij Spotify.</p><button class="btn" id="accSignup">Account maken of inloggen</button></div>'}
   ${loggedIn?`<div class="card" style="margin-top:16px"><h4 style="margin-top:0">${admin?'Beheerdersaccount':'Je account'}</h4><p class="mut small">Ingelogd als <b id="accMail">…</b></p><form class="f" id="accF"><label>Nieuw e-mailadres<input id="accE" type="email" autocomplete="email"></label><label>Nieuw wachtwoord<input id="accP" type="password" autocomplete="new-password" minlength="8"></label><button class="btn">Opslaan</button></form><p class="mut small">Bij een nieuw e-mailadres stuurt Supabase eerst een bevestigingsmail.</p></div>`:''}`;
  {const su=$('accSignup');if(su)su.addEventListener('click',()=>{setLgMode('up');$('login').showModal()})}
  if(loggedIn){sb.auth.getUser().then(({data})=>{const e=$('accMail');if(e)e.textContent=data.user?.email||''});
    $('accF').addEventListener('submit',async e=>{e.preventDefault();const upd={};const em=$('accE').value.trim(),pw=$('accP').value;if(em)upd.email=em;if(pw)upd.password=pw;if(!em&&!pw)return;const {error}=await sb.auth.updateUser(upd);$('accP').value='';if(error){toast('Wijzigen lukte niet: '+error.message)}else toast(em?'Check je mail om het nieuwe adres te bevestigen':'Wachtwoord gewijzigd')})}
}
function renderKids(){
  const p=curProf();
  $('kidsBody').innerHTML=`<p class="mut">Zet ouderlijk toezicht aan voor een profiel van een kind. Expliciete nummers worden dan verborgen, en voor instellingen en wisselen van profiel is een pincode nodig.</p>
   <div class="dev"><div style="flex:1"><b>${esc(p.name)}</b><br><span class="mut small">${p.kid?'Ouderlijk toezicht staat aan':'Ouderlijk toezicht staat uit'}</span></div><button class="btn ${p.kid?'ghost':''} sm" id="kidToggle">${p.kid?'Uitzetten':'Aanzetten'}</button></div>
   ${p.kid?`<div class="sets"><label class="sw"><input type="checkbox" id="kidExpl" ${p.noExplicit!==false?'checked':''}><span><b>Expliciete nummers blokkeren</b></span></label></div><button class="btn ghost sm" id="kidPin" style="margin-top:12px">Pincode wijzigen</button>`:''}`;
}
document.addEventListener('click',e=>{
  if(e.target.closest('#accEdit'))editProfile(curProf(),false);
  if(e.target.closest('#kidToggle')){const p=curProf();
    if(p.kid){needPin(()=>{p.kid=false;delete p.pin;saveProfiles();pinOk=false;render();toast('Ouderlijk toezicht uit')})}
    else ask('Ouderlijk toezicht aanzetten','<p class="mut">Kies een pincode van 4 cijfers. Die heb je nodig om dit weer uit te zetten.</p><label>Pincode<input id="pinNew" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>',()=>{const v=$('pinNew').value.trim();if(!/^\d{4,8}$/.test(v)){toast('Gebruik 4 tot 8 cijfers');return}p.kid=true;p.pin=v;p.noExplicit=true;saveProfiles();pinOk=false;render();toast('Ouderlijk toezicht aan')})}
  if(e.target.closest('#kidPin')){const p=curProf();needPin(()=>ask('Nieuwe pincode','<label>Pincode<input id="pinNew" type="password" inputmode="numeric" maxlength="8"></label>',()=>{const v=$('pinNew').value.trim();if(!/^\d{4,8}$/.test(v)){toast('Gebruik 4 tot 8 cijfers');return}p.pin=v;saveProfiles();toast('Pincode gewijzigd')}))}
});
document.addEventListener('change',e=>{if(e.target.id==='kidExpl'){const p=curProf();const v=e.target.checked;needPin(()=>{p.noExplicit=v;saveProfiles();render()})}});
/* pincode bij instellingen en wisselen van profiel */
addEventListener('hashchange',()=>{if(location.hash==='#instellingen'&&kidProf()&&!pinOk){needPin(()=>{location.hash='#instellingen';route()});if(!pinOk){location.hash='#home'}}},true);
const _switch=switchProfile;
switchProfile=function(id){if(kidProf()&&!pinOk){needPin(()=>{pinOk=false;_switch(id)});return}pinOk=false;_switch(id)};
/* maken-knop */
$('createBtn').addEventListener('click',()=>form('Nieuwe playlist',[{k:'name',l:'Naam'}],o=>{const p=newPl(o.name);plSel=p.id;pset('hm-plsel',plSel);location.hash='#playlists';render()}));
/* audio-effecten: mono, normaliseren, equalizer */
let actx=null,nodes=null;
const EQP={flat:[0,0,0],bass:[8,0,0],hiphop:[6,1,3],vocal:[-2,5,2],treble:[0,0,7]};
function ensureGraph(){
  if(nodes)return true;
  try{
    au.crossOrigin='anonymous';
    actx=new (window.AudioContext||window.webkitAudioContext)();
    const src=actx.createMediaElementSource(au);
    const b=actx.createBiquadFilter();b.type='lowshelf';b.frequency.value=200;
    const m=actx.createBiquadFilter();m.type='peaking';m.frequency.value=1200;m.Q.value=.9;
    const t=actx.createBiquadFilter();t.type='highshelf';t.frequency.value=4000;
    const comp=actx.createDynamicsCompressor();
    const split=actx.createChannelSplitter(2),merge=actx.createChannelMerger(2),g1=actx.createGain(),g2=actx.createGain();
    nodes={src,b,m,t,comp,split,merge,g1,g2};
    route2();return true;
  }catch(e){console.error(e);return false}
}
function route2(){
  const n=nodes;if(!n)return;for(const k of ['src','b','m','t','comp','g1','g2','merge'])try{n[k].disconnect()}catch{}
  n.src.connect(n.b);n.b.connect(n.m);n.m.connect(n.t);let last=n.t;
  if(settings.norm){n.comp.threshold.value=-24;n.comp.knee.value=20;n.comp.ratio.value=6;n.comp.attack.value=.01;n.comp.release.value=.25;last.connect(n.comp);last=n.comp}
  if(settings.mono){n.g1.gain.value=.5;last.connect(n.g1);n.g1.connect(n.merge,0,0);n.g1.connect(n.merge,0,1);last=n.merge}
  last.connect(actx.destination);
}
function applyExtras(){
  document.body.classList.toggle('private',!!settings.privateSession);
  $('createBtn').hidden=!settings.create;
  const e=settings.eq||{pre:'flat',b:0,m:0,t:0};$('eqPre').value=e.pre;$('eqB').value=e.b;$('eqM').value=e.m;$('eqT').value=e.t;
  const needs=settings.mono||settings.norm||e.pre!=='flat';
  if(needs&&ensureGraph()){nodes.b.gain.value=+e.b;nodes.m.gain.value=+e.m;nodes.t.gain.value=+e.t;route2();if(actx.state==='suspended')actx.resume().catch(()=>{})}
  else if(nodes){nodes.b.gain.value=0;nodes.m.gain.value=0;nodes.t.gain.value=0;route2()}
}
$('eqPre').addEventListener('change',()=>{const v=$('eqPre').value;const g=EQP[v]||[+$('eqB').value,+$('eqM').value,+$('eqT').value];settings.eq={pre:v,b:g[0],m:g[1],t:g[2]};applySettings()});
for(const id of ['eqB','eqM','eqT'])$(id).addEventListener('input',()=>{settings.eq={pre:'custom',b:+$('eqB').value,m:+$('eqM').value,t:+$('eqT').value};applySettings()});
au.addEventListener('play',()=>{if(actx&&actx.state==='suspended')actx.resume().catch(()=>{})});
/* bedieningsgeluiden */
function tick(){if(!settings.click)return;try{const c=actx||(window._tc=window._tc||new AudioContext());const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.setValueAtTime(.06,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.06);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.07)}catch{}}
for(const id of ['bPl','bNx','bPr','bSh','bRp'])$(id).addEventListener('click',tick);
/* zonder pauze: volgende nummer alvast laden */
let pre=null;au.addEventListener('timeupdate',()=>{if(!settings.gapless||!au.duration)return;if(au.duration-au.currentTime<8){const t=queue[qi+1];if(t&&canPlay(t)&&pre!==t.id){pre=t.id;if(!dlSet.has(t.id))fetch(media(t.audio_path)).catch(()=>{})}}});
/* mini-speler */
const setMini=on=>{document.body.classList.toggle('mini',on);$('miniExit').hidden=!on;window.hmDesktop?.setMini?.(on)};
$('miniBtn').addEventListener('click',()=>setMini(true));
$('miniExit').addEventListener('click',()=>setMini(false));
if(!window.hmDesktop?.setMini)$('miniBtn').closest('.row').hidden=true;
extrasReady=true;applyExtras();

/* ---------- anonieme gebruikersteller ---------- */
// één seintje per apparaat per dag: alleen een willekeurige apparaatcode en het soort apparaat
async function pingUsage(){
  if(offline)return;const today=dayKey(new Date());if(ls.get('hm-ping','')===today)return;
  const ua=navigator.userAgent;const plat=window.hmDesktop?'pc-app':/iPhone|iPad/.test(ua)?'iPhone':/Android/.test(ua)?'Android':'website';
  try{const {error}=await sb.from('usage').upsert({device:devId,platform:plat},{onConflict:'device,day',ignoreDuplicates:true});if(!error||/duplicate|conflict/i.test(error.message))ls.set('hm-ping',today)}catch{}
}
let usageData=null;
async function loadUsage(){if(!admin)return;try{const {data,error}=await sb.rpc('usage_stats');usageData=error?{err:1}:data}catch{usageData={err:1}}renderUsage()}
function renderUsage(){
  const el=$('usageBox');if(!el)return;
  if(!usageData){el.innerHTML='<p class="mut">Laden…</p>';return}
  if(usageData.err){el.innerHTML='<p class="note small">Voer eerst <b>supabase-teller.sql</b> uit in Supabase. Daarna zie je hier hoeveel mensen HosselMusic gebruiken.</p>';return}
  const u=usageData,pl=u.platforms||[],mx=Math.max(1,...pl.map(x=>x.n)),dd=u.days||[],md=Math.max(1,...dd.map(x=>x.n));
  el.innerHTML=`<div class="kp"><div><b>${u.today}</b><span class="mut small">vandaag</span></div><div><b>${u.week}</b><span class="mut small">deze week</span></div><div><b>${u.month}</b><span class="mut small">laatste 30 dagen</span></div><div><b>${u.total}</b><span class="mut small">ooit</span></div></div>
   ${pl.length?'<p class="mut small">Per apparaat (30 dagen)</p>'+pl.map(x=>`<div class="bar"><span class="tt">${esc(x.name||'onbekend')}</span><span class="du">${x.n}</span><div class="tk"><i style="width:${Math.round(x.n/mx*100)}%"></i></div></div>`).join(''):''}
   ${dd.length>1?`<p class="mut small" style="margin-top:14px">Gebruikers per dag</p><div class="days" style="--n:${dd.length};height:110px">${dd.map(x=>`<div title="${esc(x.day)}: ${x.n}"><i style="height:${Math.round(x.n/md*100)}%"></i><span>${new Date(x.day+'T12:00').getDate()}</span></div>`).join('')}</div>`:''}
   <p class="mut small">Telt apparaten, niet personen. Iemand met een pc en een telefoon telt dus twee keer. Er worden geen namen of e-mailadressen opgeslagen.</p>`;
}

/* ---------- artiestpagina, zoeksuggesties, verder luisteren, sneltoetsen ---------- */
let curArtist=ls.get('hm-artist','');
/* artiestfoto's: staan in de opslag als artists/<naam>.jpg */
let artPics=ls.get('hm-artpics',{});
const artSlug=n=>sNorm(n).replace(/ /g,'-')||'x';
async function loadArtPics(){try{const {data,error}=await sb.storage.from('media').list('artists',{limit:1000});if(error)return;const m={};for(const f of data||[])if(f.name&&f.name.endsWith('.jpg'))m[f.name.slice(0,-4)]=f.updated_at||f.created_at||'1';artPics=m;ls.set('hm-artpics',m);render()}catch{}}
const artPic=n=>{const v=artPics[artSlug(n)];return v&&!settings.save?media('artists/'+artSlug(n)+'.jpg')+'?v='+encodeURIComponent(v):''};
const bigShrink=(f,sz=512)=>new Promise((res,rej)=>{const u=URL.createObjectURL(f);const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');const m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,sz,sz);URL.revokeObjectURL(u);c.toBlob(b=>b?res(b):rej(),'image/jpeg',.88)};im.onerror=rej;im.src=u});
async function setArtPic(name,file){
  try{toast('Foto uploaden…');const b=await bigShrink(file);const {error}=await sb.storage.from('media').upload('artists/'+artSlug(name)+'.jpg',b,{contentType:'image/jpeg',upsert:true});if(error)throw error;await loadArtPics();toast('Foto van '+name+' opgeslagen')}catch(e){console.error(e);toast('Foto uploaden lukte niet')}
}
async function rmArtPic(name){await sb.storage.from('media').remove(['artists/'+artSlug(name)+'.jpg']).catch(()=>{});await loadArtPics();toast('Foto verwijderd')}
const artTracks=name=>{const k=sNorm(name);return vis().filter(t=>splitArtists(t.artist).some(a=>sNorm(a)===k)).sort((a,b)=>ts(b.added)-ts(a.added))};
function openArtist(name){curArtist=name;ls.set('hm-artist',name);if(location.hash!=='#artiest')location.hash='#artiest';else{route()}renderArtist();window.scrollTo(0,0)}
function renderArtist(){
  if(!curArtist){$('artHead').innerHTML='';$('artList').innerHTML='';return}
  const l=artTracks(curArtist);const cov=l.find(t=>t.cover_path);
  const fol=follows.some(f=>sNorm(f)===sNorm(curArtist));
  const n=Object.entries(plays).filter(([id])=>l.some(t=>t.id===id)).reduce((a,[,v])=>a+v,0);
  const ap=artPic(curArtist);
  $('artHead').innerHTML=`<div class="big">${ap?`<img src="${esc(ap)}" alt="">`:cov&&!settings.save?`<img src="${esc(media(cov.cover_path))}" alt="">`:esc(curArtist.charAt(0).toUpperCase())}</div><div style="flex:1;min-width:0"><p class="mut" style="margin:0">Artiest</p><h2>${esc(curArtist)}</h2><p class="mut">${l.length} nummer${l.length===1?'':'s'}${n?` · jij luisterde ${n}×`:''}</p><div class="cta"><button class="btn" data-artplay ${l.some(canPlay)?'':'disabled'}>▶ Afspelen</button><button class="btn ghost" data-artshuf ${l.some(canPlay)?'':'disabled'}>Shuffle</button><button class="btn ghost" data-follow="${esc(curArtist)}" aria-pressed="${fol}">${fol?'✓ Volgend':'+ Volgen'}</button>${admin?`<label class="btn ghost sm" style="cursor:pointer">${ap?'Foto wijzigen':'+ Profielfoto'}<input type="file" accept="image/*" id="artPicIn" hidden></label>${ap?'<button class="btn ghost sm" id="artPicRm">Foto weg</button>':''}`:''}</div></div>`;
  const pin=$('artPicIn');if(pin)pin.addEventListener('change',()=>{const f=pin.files[0];if(f)setArtPic(curArtist,f)});
  const prm=$('artPicRm');if(prm)prm.addEventListener('click',()=>rmArtPic(curArtist));
  $('artList').innerHTML=l.length?l.map(t=>row(t,'art')).join(''):'<div class="empty"><h3>Geen nummers gevonden</h3></div>';
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-artist]');if(a){e.stopPropagation();openArtist(a.dataset.artist);return}
  if(e.target.closest('[data-artplay]'))playList(artTracks(curArtist).filter(canPlay),0);
  if(e.target.closest('[data-artshuf]')){const o=shuffle;shuffle=true;playList(artTracks(curArtist).filter(canPlay),0);shuffle=o}
},true);
function renderArtSug(){
  const q=sNorm($('q').value);if(!q){$('artSug').innerHTML='';return}
  const m=[...allArtists(vis()).values()].filter(a=>{const k=sNorm(a);return k===q||k.startsWith(q)||k.split(' ').some(w=>w.startsWith(q))}).sort((a,b)=>(sNorm(a)===q?-1:0)-(sNorm(b)===q?-1:0)||a.localeCompare(b,'nl')).slice(0,8);
  $('artSug').innerHTML=m.length?'<span class="mut small" style="align-self:center">Artiesten:</span>'+m.map(a=>{const ap=artPic(a);return `<button class="chip" data-artist="${esc(a)}" style="display:inline-flex;align-items:center;gap:8px">${ap?`<img src="${esc(ap)}" alt="" style="width:26px;height:26px;border-radius:50%;object-fit:cover;margin-left:-6px">`:''}${esc(a)} →</button>`}).join(''):'';
}
$('q').addEventListener('input',renderArtSug);
/* zoeken vanaf elke pagina */
const goSearch=()=>{if(location.hash!=='#muziek')location.hash='#muziek';setTimeout(()=>{$('q').focus();$('q').select()},60)};
$('srchBtn').addEventListener('click',goSearch);
/* verder luisteren waar je was */
let lastSave=0,resumed=false;
au.addEventListener('timeupdate',()=>{const t=queue[qi];if(!t||Date.now()-lastSave<4000)return;lastSave=Date.now();pset('hm-last',{id:t.id,pos:Math.floor(au.currentTime),q:queue.map(x=>x.id).slice(0,200),qi})});
function resumeLast(){
  if(resumed||queue.length)return;const L=pget('hm-last',null);if(!L)return;
  const q=(L.q||[L.id]).map(id=>tracks.find(t=>t.id===id)).filter(t=>t&&canPlay(t));const i=q.findIndex(t=>t.id===L.id);if(i<0)return;
  resumed=true;queue=q;qi=i;const t=q[i];
  $('pT').textContent=t.title;$('pA').textContent=(t.artist||'')+' · verder luisteren';
  $('pCv').outerHTML=t.cover_path&&!settings.save?`<img class="cv" id="pCv" src="${esc(media(t.cover_path))}" alt="">`:`<div class="cv" id="pCv">${initial(t)}</div>`;
  const go=async()=>{au.removeEventListener('play',go0);};const go0=()=>{};
  (async()=>{let b=null;if(dlSet.has(t.id)){try{b=await idb.get(t.id)}catch{}}au.src=b?URL.createObjectURL(b):media(t.audio_path);au.preload='metadata';au.addEventListener('loadedmetadata',()=>{try{au.currentTime=Math.max(0,(L.pos||0)-2)}catch{}},{once:true})})();
  render();
}
/* sneltoetsen */
addEventListener('keydown',e=>{
  if(e.target.closest&&e.target.closest('input,textarea,select'))return;
  if(e.key==='/'||(e.ctrlKey&&e.key.toLowerCase()==='f')){e.preventDefault();goSearch()}
  else if(e.key==='?'){ask('Sneltoetsen','<div class="qa">'+[['Spatie','Afspelen / pauze'],['Shift + →','Volgende nummer'],['Shift + ←','Vorige nummer'],['/ of Ctrl + F','Zoeken'],['L','Favoriet aan/uit voor dit nummer'],['M','Geluid aan/uit'],['Esc','Scherm sluiten']].map(([k,v])=>`<div><span class="kbd">${k}</span> &nbsp;${v}</div>`).join('')+'</div>',null)}
  else if(e.key.toLowerCase()==='m'&&!e.ctrlKey){$('bMu').click()}
  else if(e.key.toLowerCase()==='l'&&!e.ctrlKey){const t=queue[qi];if(t){favs.has(t.id)?favs.delete(t.id):favs.add(t.id);pset('hm-fav',[...favs]);toast(favs.has(t.id)?'Toegevoegd aan favorieten':'Uit favorieten');render()}}
});

/* ---------- player ---------- */
const listFor=k=>(k==='recent'?recent.map(id=>tracks.find(t=>t.id===id)).filter(Boolean).slice(0,5):k==='pl'?plTracks(curPl()):k==='favpl'?plTracks({tracks:[...favs]}):k==='new'?[...vis()].sort((a,b)=>ts(b.added)-ts(a.added)).slice(0,5):k==='arc'?weeks.map(w=>tracks.find(t=>t.id===w.track)).filter(Boolean):libList()).filter(canPlay);
function playList(list,i){
  if(!list.length)return;
  queue=[...list];
  if(shuffle){const first=queue.splice(i,1)[0];for(let j=queue.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[queue[j],queue[k]]=[queue[k],queue[j]]}queue.unshift(first);i=0}
  load(i);
}
function load(i){
  qi=i;const t=queue[i];if(!t)return;
  playSrc(t);
  $('pT').textContent=t.title;$('pA').textContent=t.artist||'';
  $('pCv').outerHTML=t.cover_path?`<img class="cv" id="pCv" src="${esc(media(t.cover_path))}" alt="">`:`<div class="cv" id="pCv">${initial(t)}</div>`;
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist||'',album:'HosselMusic',artwork:t.cover_path?[{src:media(t.cover_path)}]:[]})}catch{}}
  document.title=`${t.title} – HosselMusic`;
  window.hmDesktop?.setNow(t.title+(t.artist?' – '+t.artist:''));notifyTrack(t);au.volume=$('vo').value/100;
  counted=false;lastT=null;if(!settings.privateSession){recent=[t.id,...recent.filter(x=>x!==t.id)].slice(0,30);pset('hm-recent',recent)}
  if(!$('np').hidden)renderNp();if(!$('qp').hidden)renderQ();
  render();
}
function updatePlaying(){
  const id=curId(),on=!au.paused;
  for(const li of document.querySelectorAll('.tr')){const me=li.dataset.id===id;li.classList.toggle('cur',me);const b=li.querySelector('.pb[data-act=play]');if(b)b.textContent=me&&on?'❚❚':'▶'}
  for(const b of document.querySelectorAll('.rcc')){const pp=b.querySelector('.pp');if(pp)pp.textContent=(b.dataset.rc===id||b.dataset.fy===id)&&on?'❚❚':'▶'}
}
function toggle(){if(!au.src){playList(libList().filter(canPlay),0);return}au.paused?au.play().catch(()=>{}):au.pause()}
function next(auto){if(!queue.length)return;if(qi+1<queue.length)load(qi+1);else if(auto&&!repeat&&settings.autoplay){const t=similar(queue[qi]);if(t){queue.push(t);load(qi+1)}}else if(repeat||!auto)load(0)}
function prev(){if(au.currentTime>3){au.currentTime=0;return}if(qi>0)load(qi-1)}
au.addEventListener('play',()=>{document.body.classList.add('playing');$('icPl').innerHTML='<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';$('bPl').setAttribute('aria-label','Pauzeer');updatePlaying();if(!$('np').hidden)renderNp();window.hmDesktop?.setPlaying(true)});
au.addEventListener('pause',()=>{document.body.classList.remove('playing');$('icPl').innerHTML='<path d="M7 4v16l13-8z"/>';$('bPl').setAttribute('aria-label','Afspelen');updatePlaying();if(!$('np').hidden)renderNp();window.hmDesktop?.setPlaying(false)});
au.addEventListener('ended',()=>{if(sleepEnd){sleepEnd=false;$('bSl').classList.remove('timer');toast('Slaaptimer: welterusten');return}next(true)});
let seeking=false;
au.addEventListener('timeupdate',()=>{if(!seeking&&au.duration)$('sk').value=au.currentTime/au.duration*1000;$('tC').textContent=fmt(au.currentTime)});
au.addEventListener('loadedmetadata',()=>$('tD').textContent=fmt(au.duration));
au.addEventListener('error',()=>{if(au.src)toast('Dit nummer kan niet worden afgespeeld')});
$('sk').addEventListener('input',()=>{seeking=true;if(au.duration)$('tC').textContent=fmt($('sk').value/1000*au.duration)});
$('sk').addEventListener('change',()=>{if(au.duration)au.currentTime=$('sk').value/1000*au.duration;seeking=false});
$('vo').value=ls.get('hm-vol',80);au.volume=$('vo').value/100;
$('vo').addEventListener('input',()=>{au.volume=$('vo').value/100;au.muted=false;ls.set('hm-vol',+$('vo').value)});
$('bMu').addEventListener('click',()=>{au.muted=!au.muted;$('bMu').classList.toggle('on',au.muted)});
$('bPl').addEventListener('click',toggle);
$('bNx').addEventListener('click',()=>next(false));
$('bPr').addEventListener('click',prev);
$('bSh').classList.toggle('on',shuffle);$('bRp').classList.toggle('on',repeat);
$('bSh').addEventListener('click',()=>{shuffle=!shuffle;ls.set('hm-sh',shuffle);$('bSh').classList.toggle('on',shuffle);toast(shuffle?'Shuffle aan':'Shuffle uit')});
$('bRp').addEventListener('click',()=>{repeat=!repeat;ls.set('hm-rp',repeat);$('bRp').classList.toggle('on',repeat);toast(repeat?'Herhalen aan':'Herhalen uit')});
if('mediaSession' in navigator){try{navigator.mediaSession.setActionHandler('nexttrack',()=>next(false));navigator.mediaSession.setActionHandler('previoustrack',prev);navigator.mediaSession.setActionHandler('play',toggle);navigator.mediaSession.setActionHandler('pause',toggle)}catch{}}
addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select'))return;if(e.code==='Space'){e.preventDefault();toggle()}else if(e.key==='ArrowRight'&&e.shiftKey)next(false);else if(e.key==='ArrowLeft'&&e.shiftKey)prev()});
$('playAll').addEventListener('click',()=>playList(libList().filter(canPlay),0));
['q','fg','so'].forEach(i=>$(i).addEventListener('input',render));

document.addEventListener('click',e=>{
  const wk=e.target.closest('[data-wk]');
  if(wk){const t=tracks.find(x=>x.id===wk.dataset.wk);if(t&&!canPlay(t)&&ext(t)){window.open(ext(t),'_blank');return}const l=listFor('arc');playList(l,Math.max(0,l.findIndex(x=>x.id===wk.dataset.wk)));return}
  const b=e.target.closest('[data-act]');
  if(b){
    const li=b.closest('.tr'),id=li.dataset.id;
    if(b.dataset.act==='play'&&li.dataset.list==='q'){const k=li.dataset.qi?+li.dataset.qi:queue.findIndex((x,i)=>i>qi&&x.id===id);if(curId()===id&&!li.dataset.qi)toggle();else if(k>=0)load(k);return}
    if(b.dataset.act==='play'){if(curId()===id)toggle();else{const l=listFor(li.dataset.list);const k=l.findIndex(x=>x.id===id);if(k>=0)playList(l,k)}}
    if(b.dataset.act==='fav'){favs.has(id)?favs.delete(id):favs.add(id);pset('hm-fav',[...favs]);render()}
    if(b.dataset.act==='add'){addId=id;addToPl(id)}
    if(b.dataset.act==='dl'){const t=tracks.find(x=>x.id===id);if(t)dlSet.has(id)?unDownload(t):download(t)}
    const p=curPl();
    if(p&&['up','down','out'].includes(b.dataset.act)){const i=p.tracks.indexOf(id);if(i<0)return;
      if(b.dataset.act==='out')p.tracks.splice(i,1);
      else{const j=b.dataset.act==='up'?i-1:i+1;if(j<0||j>=p.tracks.length)return;[p.tracks[i],p.tracks[j]]=[p.tracks[j],p.tracks[i]]}
      savePl();render()}
  }
});

/* ---------- dialog ---------- */
let dlgOk=null;
function ask(h,body,ok){$('dlgH').textContent=h;$('dlgB').innerHTML=body;dlgOk=ok;$('dlg').showModal()}
$('dlgX').addEventListener('click',()=>$('dlg').close());
$('dlgF').addEventListener('submit',async e=>{e.preventDefault();const f=dlgOk;$('dlg').close();if(f)try{await f()}catch(err){console.error(err);toast('Opslaan lukte niet')}});
function form(h,fields,save){
  ask(h,fields.map(f=>{const v=esc(f.v??'');const id='d_'+f.k;
    if(f.t==='area')return `<label>${f.l}<textarea id="${id}">${v}</textarea></label>`;
    if(f.t==='sel')return `<label>${f.l}<select id="${id}">${f.o.map(o=>`<option value="${esc(o[0])}"${o[0]===f.v?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if(f.t==='chk')return `<label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="${id}"${f.v?' checked':''} style="width:22px;height:22px"> ${f.l}</label>`;
    if(f.t==='file')return `<label>${f.l}<input type="file" id="${id}" accept="${f.acc||'image/*'}"></label>`;
    return `<label>${f.l}<input id="${id}" type="${f.t||'text'}" value="${v}"${f.t==='url'?' placeholder="https://"':''}${f.list?` list="${f.list}"`:''}></label>`}).join(''),async()=>{
    const o={};for(const f of fields){const e=$('d_'+f.k);o[f.k]=f.t==='chk'?e.checked:f.t==='file'?e.files[0]:e.value.trim()}
    for(const f of fields)if(f.t==='url'&&o[f.k]&&!safeUrl(o[f.k])){toast('Links moeten met https:// beginnen');return}
    await save(o)});
}

/* ---------- admin ---------- */
function setTab(t){if(t==='ov'&&typeof loadUsage==='function')loadUsage();for(const b of $('tabs').children)b.setAttribute('aria-selected',b.dataset.tab===t);for(const p of document.querySelectorAll('.pane'))p.classList.toggle('on',p.id==='p-'+t)}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)setTab(g.dataset.go)});
const item=(kind,id,title,sub,thumb='')=>`<li>${thumb}<div class="grow"><b>${esc(title)}</b><span class="mut small">${esc(sub)}</span></div><span class="ed"><button data-ed="${kind}" data-id="${esc(id)}">Bewerk</button><button data-rm="${kind}" data-id="${esc(id)}">Verwijder</button></span></li>`;
const catName={muziek:'Muziek',chat:'Chatgroepen',socials:'Socials',extras:"Extra's"};
function renderAdmin(){
  if(!admin)return;
  const cw=weeks[0]&&tracks.find(t=>t.id===weeks[0].track);
  $('kp').innerHTML=[[tracks.length,'nummers'],[tracks.filter(canPlay).length,'met mp3'],[ups.length,'nieuwsberichten']].map(x=>`<div><b>${x[0]}</b><span class="mut small">${x[1]}</span></div>`).join('')+`<div><span class="mut small">Track van de week</span><b style="font-size:18px;margin-top:6px">${cw?esc(cw.title):'Nog niet gekozen'}</b></div>`;
  const aq=typeof sNorm==='function'?sNorm($('aNrQ').value):'';const aTr=aq?tracks.filter(t=>sNorm(t.title+' '+(t.artist||'')).includes(aq)):tracks;
  $('aNr').innerHTML=aTr.map(t=>item('tr',t.id,t.title,[t.artist||'Geen artiest',t.genre,canPlay(t)?'mp3':'geen mp3',ext(t)?'link':''].filter(Boolean).join(' · '),cover(t))).join('')||'<li class="mut">Nog geen nummers.</li>';
  $('aWk').innerHTML=weeks.map((w,i)=>{const t=tracks.find(x=>x.id===w.track);return item('wk',w.id,(t?t.title:'Verwijderd nummer')+(i===0?' (nu)':''),dstr(w.date)+(w.note?' · '+w.note.slice(0,60):''))}).join('')||'<li class="mut">Nog geen weken.</li>';
  $('aNw').innerHTML=ups.map(u=>item('nw',u.id,u.title,[u.tag,dstr(u.date)].filter(Boolean).join(' · '))).join('')||'<li class="mut">Nog geen berichten.</li>';
  const sel=$('wkSel'),cur=sel.value;
  sel.innerHTML=tracks.length?tracks.map(t=>`<option value="${esc(t.id)}"${t.id===cur?' selected':''}>${esc(t.title)}${t.artist?' – '+esc(t.artist):''}</option>`).join(''):'<option value="">Eerst nummers toevoegen</option>';
}
const typeOpts=['Artiest','Label','Studio','Merk','Community','Anders'].map(x=>[x,x]);
const genreList=()=>`<datalist id="gl">${[...new Set(tracks.map(x=>x.genre).filter(Boolean))].map(g=>`<option value="${esc(g)}">`).join('')}</datalist>`;
const editors={
  tr:t=>{form('Nummer bewerken',[{k:'title',l:'Titel',v:t.title},{k:'artist',l:'Artiest',v:t.artist},{k:'genre',l:'Genre',v:t.genre,list:'gl'},{k:'url',l:'Extra link (Spotify, SoundCloud, YouTube…)',t:'url',v:t.url},{k:'explicit',l:'Expliciet (E): grove taal',t:'chk',v:!!t.explicit},{k:'cover',l:'Nieuwe cover (mag leeg)',t:'file'},{k:'audio',l:'Nieuwe mp3 (mag leeg)',t:'file',acc:'audio/*,.mp3'}],async o=>{
    const upd={title:o.title||t.title,artist:o.artist,genre:o.genre,url:o.url};if('explicit' in t)upd.explicit=!!o.explicit;else if(o.explicit)toast('Voer eerst de extra SQL-regel uit voor expliciet');
    if(o.cover){upd.cover_path=await upload(o.cover,'covers');rmMedia(t.cover_path)}
    if(o.audio){upd.audio_path=await upload(o.audio,'audio');upd.duration=Math.round(await durOf(o.audio));rmMedia(t.audio_path)}
    await run(sb.from('tracks').update(upd).eq('id',t.id))});$('dlgB').insertAdjacentHTML('beforeend',genreList())},
  wk:w=>form('Week bewerken',[{k:'track',l:'Nummer',t:'sel',v:w.track,o:tracks.map(t=>[t.id,t.title])},{k:'note',l:'Waarom deze track?',t:'area',v:w.note}],o=>run(sb.from('weeks').update(o).eq('id',w.id))),
  lk:x=>form('Link bewerken',[{k:'cat',l:'Soort',t:'sel',v:x.cat,o:Object.entries(catName)},{k:'title',l:'Naam',v:x.title},{k:'url',l:'Link',t:'url',v:x.url},{k:'note',l:'Korte uitleg',v:x.note}],o=>safeUrl(o.url)?run(sb.from('links').update(o).eq('id',x.id)):toast('Link moet met https:// beginnen')),
  co:c=>form('Samenwerking bewerken',[{k:'name',l:'Naam',v:c.name},{k:'type',l:'Soort',t:'sel',v:c.type,o:typeOpts},{k:'since',l:'Sinds',t:'date',v:c.since},{k:'text',l:'Over deze samenwerking',t:'area',v:c.text},{k:'web',l:'Website',t:'url',v:c.web},{k:'ig',l:'Instagram',t:'url',v:c.ig},{k:'tt',l:'TikTok',t:'url',v:c.tt},{k:'sp',l:'Spotify of YouTube',t:'url',v:c.sp},{k:'logo',l:'Nieuw logo (mag leeg)',t:'file'},{k:'official',l:'Officiële samenwerking',t:'chk',v:c.official!==false}],async o=>{const f=o.logo;delete o.logo;if(f){o.logo_path=await upload(f,'logos');rmMedia(c.logo_path)}if(!o.since)o.since=null;await run(sb.from('collabs').update(o).eq('id',c.id))}),
  nw:u=>form('Bericht bewerken',[{k:'title',l:'Titel',v:u.title},{k:'tag',l:'Soort',t:'sel',v:u.tag||'Update',o:['Update','Nieuws','Aankondiging','Samenwerking'].map(x=>[x,x])},{k:'text',l:'Bericht',t:'area',v:u.text}],o=>run(sb.from('news').update(o).eq('id',u.id)))
};
const tables={tr:'tracks',wk:'weeks',lk:'links',co:'collabs',nw:'news'};
const srcs={tr:()=>tracks,wk:()=>weeks,lk:()=>links,co:()=>cos,nw:()=>ups};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ed],[data-rm]');if(!b||!admin)return;
  const k=b.dataset.ed||b.dataset.rm,id=b.dataset.id,x=srcs[k]().find(y=>y.id===id);if(!x)return;
  if(b.dataset.ed)editors[k](x);
  else ask('Weet je het zeker?','<p class="mut">Dit wordt voor iedereen uit de app gehaald.</p>',async()=>{await run(sb.from(tables[k]).delete().eq('id',id),'Verwijderd');if(k==='tr')rmMedia(x.audio_path,x.cover_path);if(k==='co')rmMedia(x.logo_path)});
});
$('addLinkTrack').addEventListener('click',()=>{form('Nummer met alleen een link',[{k:'title',l:'Titel'},{k:'artist',l:'Artiest'},{k:'genre',l:'Genre',list:'gl'},{k:'url',l:'Link (Spotify, SoundCloud, YouTube…)',t:'url'},{k:'cover',l:'Cover (mag leeg)',t:'file'}],async o=>{if(!o.title||!safeUrl(o.url)){toast('Titel en link zijn nodig');return}const c=o.cover?await upload(o.cover,'covers'):null;await run(sb.from('tracks').insert({title:o.title,artist:o.artist,genre:o.genre,url:o.url,cover_path:c}))});$('dlgB').insertAdjacentHTML('beforeend',genreList())});

/* uploads */
const parseName=n=>{n=n.replace(/\.[^.]+$/,'').replace(/_/g,' ').trim();const m=n.split(/\s+-\s+/);return m.length>1?{artist:m[0].trim(),title:m.slice(1).join(' - ').trim()}:{artist:'',title:n}};
const durOf=f=>new Promise(r=>{const a=new Audio();const u=URL.createObjectURL(f);a.preload='metadata';a.onloadedmetadata=()=>{r(isFinite(a.duration)?a.duration:0);URL.revokeObjectURL(u)};a.onerror=()=>{r(0);URL.revokeObjectURL(u)};a.src=u});
/* ---------- dubbele nummers tegenhouden ---------- */
// 1) exact hetzelfde bestand (SHA-256), 2) zelfde geluid ook als ander bestand (vingerafdruk), 3) zelfde titel + artiest
let dupCols=null;
async function hasDupCols(){if(dupCols!==null)return dupCols;const {error}=await sb.from('tracks').select('hash,fp').limit(1);dupCols=!error;return dupCols}
const normName=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\((feat|ft|prod|official|audio|video|lyrics?|clip|remaster(ed)?)[^)]*\)|\[[^\]]*\]/g,'').replace(/\b(feat|ft)\.?\s.*$/,'').replace(/[^a-z0-9]+/g,' ').trim();
const nameKey=(t,a)=>normName(a)+'|'+normName(t);
async function sha256(f){const b=await f.arrayBuffer();const h=await crypto.subtle.digest('SHA-256',b);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let fpCtx=null;
async function fingerprint(f){
  // energieverloop in stukjes van 100 ms over de eerste 90 seconden, als korte tekst
  fpCtx=fpCtx||new (window.AudioContext||window.webkitAudioContext)();
  const fullDur=await durOf(f);
  const part=f.size>4e6?f.slice(0,4e6,f.type||'audio/mpeg'):f; // alleen het begin decoderen: veel sneller
  const buf=await fpCtx.decodeAudioData(await part.arrayBuffer());
  const sr=buf.sampleRate,frame=Math.floor(sr*.1),n=Math.min(900,Math.floor(buf.length/frame));
  const ch=[];for(let c=0;c<buf.numberOfChannels;c++)ch.push(buf.getChannelData(c));
  const env=new Float32Array(n);
  for(let i=0;i<n;i++){let s=0;const o=i*frame;for(let k=0;k<frame;k+=4){let v=0;for(const d of ch)v+=d[o+k];s+=v*v}env[i]=Math.sqrt(s/(frame/4))}
  let mx=0;for(const v of env)mx=Math.max(mx,v);
  return Array.from(env,v=>String.fromCharCode(48+Math.round(mx?v/mx*63:0))).join('')+'~'+Math.round(fullDur||buf.duration);
}
const fpParse=s=>{if(!s)return null;const [e,d]=s.split('~');return {e:Array.from(e,c=>c.charCodeAt(0)-48),d:+d||0}};
function fpSimilar(a,b){
  if(!a||!b||Math.abs(a.d-b.d)>4)return 0;
  const z=x=>{const m=x.reduce((p,v)=>p+v,0)/x.length;const sd=Math.sqrt(x.reduce((p,v)=>p+(v-m)**2,0)/x.length)||1;return x.map(v=>(v-m)/sd)};
  const A=z(a.e),B=z(b.e);let best=0;
  for(let lag=-30;lag<=30;lag++){let s=0,c=0;for(let i=0;i<A.length;i++){const j=i+lag;if(j<0||j>=B.length)continue;s+=A[i]*B[j];c++}if(c>200)best=Math.max(best,s/c)}
  return best;
}
function findDup(info,extra=[]){
  const all=[...tracks,...extra];
  if(info.hash){const t=all.find(x=>x.hash&&x.hash===info.hash);if(t)return {t,why:'precies hetzelfde bestand'}}
  if(info.fp){const p=fpParse(info.fp);for(const t of all){if(!t.fp)continue;if(fpSimilar(p,fpParse(t.fp))>0.88)return {t,why:'hetzelfde nummer (zelfde geluid)'}}}
  if(info.name&&info.name!=='|'){const t=all.find(x=>nameKey(x.title,x.artist)===info.name);if(t)return {t,why:'zelfde titel en artiest'}}
  return null;
}
async function addFiles(files){
  if(!admin){toast('Log eerst in');return}
  $('upErr').hidden=true;
  const cols=await hasDupCols();
  if(!cols){$('upErr').hidden=false;$('upErr').textContent='Let op: de dubbele-check op geluid werkt pas als je de extra SQL-regel in Supabase hebt uitgevoerd. Nu wordt alleen op titel en artiest gecontroleerd.'}
  const batch=[];let skipped=0,upOk=0,upFail=0;const total=files.length;
  const sum=()=>{const el=$('qSum');el.hidden=false;el.innerHTML=`<b>${upOk} toegevoegd</b> · ${skipped} dubbel overgeslagen · ${upFail} mislukt · ${upOk+skipped+upFail}/${total} klaar <button type="button" class="al-a small" id="qClr" style="margin-left:8px;text-decoration:underline">lijstje leegmaken</button>`;$('qClr').onclick=()=>{$('queue').innerHTML='';el.hidden=true}};
  const tick2=setInterval(sum,500);
  for(const f of files){
    if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|wav|ogg)$/i.test(f.name))continue;
    const li=document.createElement('li');const nm=document.createElement('span');nm.textContent=f.name;
    const pr=document.createElement('progress');const st=document.createElement('span');st.className='small mut';st.textContent='Controleren…';
    li.append(nm,pr,st);$('queue').prepend(li);
    while($('queue').children.length>3)$('queue').lastElementChild.remove(); // alleen de laatste 3 tonen
    try{
      if(f.size>50*1024*1024)throw new Error('Te groot (max 50 MB)');
      const {artist,title}=parseName(f.name);
      const info={name:nameKey(title,artist),hash:await sha256(f),fp:null};
      try{info.fp=await fingerprint(f)}catch(e){console.warn('vingerafdruk lukte niet',e)}
      const dup=findDup(info,batch);
      if(dup){pr.remove();st.textContent=`Overgeslagen: staat er al in als "${dup.t.title}"${dup.t.artist?' – '+dup.t.artist:''} (${dup.why})`;skipped++;sum();continue}
      st.textContent='Uploaden…';
      const d=info.fp?+info.fp.split('~')[1]:await durOf(f);const path=await upload(f,'audio');
      const row={title,artist,genre:'',url:'',audio_path:path,duration:Math.round(d)};
      if(cols){row.hash=info.hash;row.fp=info.fp}
      const {error}=await sb.from('tracks').insert(row);
      if(error)throw error;
      batch.push({...row});
      pr.value=1;pr.max=1;st.textContent='Klaar ✓';upOk++;
    }catch(err){upFail++;pr.remove();st.textContent='Mislukt';$('upErr').hidden=false;$('upErr').textContent=f.name+': '+(err&&err.message?err.message:'uploaden mislukt')}
  }
  clearInterval(tick2);sum();
  if(skipped)toast(`${skipped} dubbel nummer${skipped===1?'':'s'} overgeslagen`);
  await loadAll();
}
/* bestaande nummers scannen: vingerafdrukken maken en dubbele tonen */
async function scanExisting(all){
  if(!admin)return;if(!await hasDupCols()){toast('Voer eerst de extra SQL-regel uit in Supabase');return}
  if(!all&&!tracks.some(t=>t.audio_path&&(!t.hash||!t.fp))){}
  const todo=tracks.filter(t=>t.audio_path&&(all||!t.hash||!t.fp));let done=0,fail=0;
  const btn=$('scanDup');const label=btn.textContent;btn.disabled=true;
  const step=async t=>{try{const r=await fetch(media(t.audio_path));if(!r.ok)throw 0;const b=await r.blob();const f=new File([b],'x.mp3',{type:b.type||'audio/mpeg'});
      const upd={hash:await sha256(f)};try{upd.fp=await fingerprint(f)}catch{}
      const {error}=await sb.from('tracks').update(upd).eq('id',t.id);if(error)throw error;Object.assign(t,upd);done++}catch(e){fail++;console.warn('scan',t.title,e)}
    btn.textContent=`Scannen… ${done+fail}/${todo.length}`};
  for(let i=0;i<todo.length;i+=3)await Promise.all(todo.slice(i,i+3).map(step));
  btn.textContent=label;btn.disabled=false;
  const pairs=[];
  for(let i=0;i<tracks.length;i++)for(let j=i+1;j<tracks.length;j++){const a=tracks[i],b=tracks[j];
    const why=(a.hash&&a.hash===b.hash)?'zelfde bestand':(a.fp&&b.fp&&fpSimilar(fpParse(a.fp),fpParse(b.fp))>0.88)?'zelfde geluid':nameKey(a.title,a.artist)===nameKey(b.title,b.artist)&&nameKey(a.title,a.artist)!=='|'?'zelfde naam':null;
    if(why)pairs.push([a,b,why])}
  const noFp=tracks.filter(t=>t.audio_path&&!t.fp).length;
  await loadAll(false);
  ask('Scan klaar',`<p class="mut">${todo.length?`${done} van de ${todo.length} nummers gescand.`:'Alle nummers waren al gescand.'}${fail?` <b>${fail} lukten niet</b> (geen internet of een kapot bestand). Probeer het later nog eens.`:''}${noFp&&!fail?` ${noFp} nummers konden niet op geluid worden gecontroleerd.`:''}</p>${pairs.length?`<p><b>${pairs.length} mogelijk dubbel:</b></p><ul class="al">${pairs.map(([a,b,w])=>`<li><div class="grow"><b>${esc(a.title)}</b><span class="mut small">en "${esc(b.title)}" · ${w}</span></div><span class="ed"><button type="button" data-rm="tr" data-id="${esc(b.id)}">Verwijder tweede</button></span></li>`).join('')}</ul>`:'<p>Geen dubbele nummers gevonden. 👍</p>'}<button type="button" class="btn ghost sm" id="scanAll">Alles opnieuw scannen</button>`,null);
  const sa=$('scanAll');if(sa)sa.addEventListener('click',()=>{$('dlg').close();scanExisting(true)});
}
$('scanDup').addEventListener('click',()=>scanExisting(false));
$('aNrQ').addEventListener('input',()=>renderAdmin());
$('fIn').addEventListener('change',e=>{addFiles([...e.target.files]);e.target.value=''});
const dz=$('drop');
dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over')});
dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');addFiles([...e.dataTransfer.files])});

const guard=fn=>async e=>{e.preventDefault();if(!admin){toast('Log eerst in');return}const f=e.target;try{if(await fn()===false)return;f.reset()}catch(err){console.error(err);toast('Opslaan lukte niet')}};
$('wkF').addEventListener('submit',guard(async()=>{const id=$('wkSel').value;if(!id){toast('Voeg eerst een nummer toe');return false}await run(sb.from('weeks').insert({track:id,note:$('wkNote').value.trim()}))}));
$('upF').addEventListener('submit',guard(async()=>{await run(sb.from('news').insert({title:$('upV').value.trim(),tag:$('upTag').value,text:$('upT').value.trim()}))}));


let faqDraft=[];
function drawFaq(){$('faqEd').innerHTML=faqDraft.map((f,i)=>`<div class="faqed"><label>Vraag<input data-fq="${i}" data-k="q" value="${esc(f.q)}"></label><label>Antwoord<textarea data-fq="${i}" data-k="a">${esc(f.a)}</textarea></label><button type="button" class="btn ghost sm" data-fqrm="${i}">Vraag verwijderen</button></div>`).join('')||'<p class="mut small">Nog geen vragen.</p>'}
$('faqEd').addEventListener('input',e=>{const t=e.target.closest('[data-fq]');if(t)faqDraft[+t.dataset.fq][t.dataset.k]=t.value});
$('faqEd').addEventListener('click',e=>{const t=e.target.closest('[data-fqrm]');if(t){faqDraft.splice(+t.dataset.fqrm,1);drawFaq()}});
$('faqAdd').addEventListener('click',()=>{faqDraft.push({q:'',a:''});drawFaq()});
function fillTexts(){
  const set=(id,v)=>{if(document.activeElement!==$(id))$(id).value=v||''};
  set('txW',site.welcome);set('txA',site.about);set('txS',site.support);set('txE',site.email);set('txL',site.chat);set('txD',appLink());
  if(!$('faqEd').contains(document.activeElement)){faqDraft=JSON.parse(JSON.stringify((site.faq&&site.faq.length)?site.faq:DEFAULT_FAQ));drawFaq()}
}
$('txF').addEventListener('submit',async e=>{e.preventDefault();if(!admin)return;const ch=$('txL').value.trim();if(ch&&!safeUrl(ch)){toast('Supportlink moet met https:// beginnen');return}
  const dl=$('txD').value.trim();if(dl&&!safeUrl(dl)){toast('Downloadlink moet met https:// beginnen');return}
  try{const old=links.find(x=>x.cat==='app');if(dl&&old)await sb.from('links').update({url:dl}).eq('id',old.id);else if(dl)await sb.from('links').insert({cat:'app',title:'Download HosselMusic',url:dl});else if(old)await sb.from('links').delete().eq('id',old.id);
  await run(sb.from('settings').upsert({id:1,welcome:$('txW').value.trim(),about:$('txA').value.trim(),support:$('txS').value.trim(),email:$('txE').value.trim(),chat:ch,faq:faqDraft.filter(f=>f.q.trim())}))}catch(err){console.error(err);toast('Opslaan lukte niet')}});

/* ---------- boot ---------- */
applyLang();renderInfo();route();render();loadAll();
setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))loadAll(false)},120000);
}
