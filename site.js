'use strict';
{
const SB_URL='https://trickxjveaxtlothkdsy.supabase.co';
const SB_KEY='sb_publishable_UC6aeBz6-5DIaH2SkRvCoA_AEDRpjn2';
const RELEASES='https://github.com/hosselmusic/hosselmusic.github.io/releases/latest';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});

const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https:\/\//i.test(u||'')?u:'';
const media=p=>p?sb.storage.from('media').getPublicUrl(p).data.publicUrl:'';
const ts=d=>d?Date.parse(d)||0:0;
const dstr=d=>new Date(ts(d)).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'});
const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};

/* oude service worker van de app op de hoofdpagina weghalen (de app staat nu in /app/) */
if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>{if(!/\/app\/$/.test(new URL(r.scope).pathname))r.unregister()})).catch(()=>{})}

/* ---------- apparaat herkennen ---------- */
const ua=navigator.userAgent;
const isIOS=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const OS=isIOS?'ios':/Android/.test(ua)?'android':/CrOS/.test(ua)?'chromeos':/Windows/.test(ua)?'windows':/Mac/.test(ua)?'mac':/Linux/.test(ua)?'linux':'other';
const APP_URL=new URL('app/',location.href).href;

/* ---------- Windows-download: altijd de nieuwste release ---------- */
let winUrl=RELEASES,winName='';
async function findExe(override){
  if(safeUrl(override)){winUrl=override;renderPlats();return}
  try{const r=await fetch('https://api.github.com/repos/hosselmusic/hosselmusic.github.io/releases/latest');if(!r.ok)throw 0;const j=await r.json();
    const a=(j.assets||[]).find(x=>/\.exe$/i.test(x.name));if(a){winUrl=a.browser_download_url;winName=(j.tag_name||'').replace(/^v/,'')}}catch{}
  renderPlats();
}

/* ---------- iconen ---------- */
const IC={
  windows:'<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5l7.5-1v7H3zM11.5 4.4L21 3v8.5h-9.5zM3 12.5h7.5v7L3 18.5zM11.5 12.5H21V21l-9.5-1.3z"/></svg>',
  ios:'<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-4zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg>',
  android:'<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18c0 .6.4 1 1 1h1v3.5a1.5 1.5 0 003 0V19h2v3.5a1.5 1.5 0 003 0V19h1c.6 0 1-.4 1-1V8H6zM3.5 8A1.5 1.5 0 002 9.5v7a1.5 1.5 0 003 0v-7A1.5 1.5 0 003.5 8zm17 0A1.5 1.5 0 0019 9.5v7a1.5 1.5 0 003 0v-7A1.5 1.5 0 0020.5 8zM15.5 2.2l1.3-1.3-.6-.6-1.5 1.5A6 6 0 0012 1c-1 0-1.9.2-2.7.7L7.8.3l-.6.6 1.3 1.3A5.9 5.9 0 006 7h12a5.9 5.9 0 00-2.5-4.8zM10 5H9V4h1zm5 0h-1V4h1z"/></svg>',
  mac:'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  chromeos:'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5h8.3M8.9 13.8L4.8 6.6M15 13.8l-4.2 7.2"/></svg>'
};
const FIC=[
 ['M9 18V5l12-2v13','M6 21a3 3 0 100-6 3 3 0 000 6zM18 19a3 3 0 100-6 3 3 0 000 6z','Alle tunes op één plek','Nieuwe muziek van (inter)nationale artiesten, met de Track van de Week.'],
 ['M4 6h16M4 12h10M4 18h7','M18 14v6M15 17h6','Eigen playlists','Maak playlists met een eigen cover en zet je favorieten op een rij.'],
 ['M12 3v12','M7 10l5 5 5-5M5 21h14','Offline luisteren','Download nummers en luister ook zonder internet, zelfs in het vliegtuig.'],
 ['M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2','M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8','Artiesten volgen','Volg je favoriete artiesten en zie hun nieuwe nummers als eerste.'],
 ['M3 3v18h18','M7 15l4-4 3 3 5-6','Jouw luisterstats','Zie hoeveel je luistert, je top-artiesten en je meest gespeelde nummers.'],
 ['M12 2a10 10 0 100 20 10 10 0 000-20z','M4.9 4.9l14.2 14.2','Geen reclame','Gewoon luisteren, zonder onderbrekingen. Altijd gratis.']
];
$('feats').innerHTML=FIC.map(([a,b,h,p])=>`<div class="feat"><div class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${a}"/><path d="${b}"/></svg></div><h3>${h}</h3><p>${p}</p></div>`).join('');

/* ---------- downloadkaarten ---------- */
const PLATS=()=>[
 {k:'windows',n:'Windows',t:'Pc-app',btn:`<a class="btn" href="${esc(winUrl)}">⬇ Download voor Windows</a>${winName?`<p class="mut small" style="margin:8px 0 0">Versie ${esc(winName)} · gratis</p>`:''}`,steps:['Klik op de knop en open het gedownloade bestand.','Zie je een blauw scherm van Windows? Klik op <b>Meer info</b> en dan op <b>Toch uitvoeren</b>.','Klik door de installatie. HosselMusic staat daarna op je bureaublad en in Start.']},
 {k:'ios',n:'iPhone en iPad',t:'Op je beginscherm',btn:`<a class="btn" href="${esc(APP_URL)}">Open HosselMusic</a>`,steps:['Open deze pagina in <b>Safari</b> en tik op de knop.','Tik onderaan op <b>Delen</b> (vierkantje met pijl).','Kies <b>Zet op beginscherm</b>. Klaar, HosselMusic staat tussen je apps.']},
 {k:'android',n:'Android',t:'Op je startscherm',btn:`<a class="btn" href="${esc(APP_URL)}">Open HosselMusic</a>`,steps:['Open deze pagina in <b>Chrome</b> en tik op de knop.','Tik rechtsboven op <b>⋮</b>.','Kies <b>Toevoegen aan startscherm</b> of <b>App installeren</b>.']},
 {k:'mac',n:'Mac',t:'In je Dock',btn:`<a class="btn" href="${esc(APP_URL)}">Open HosselMusic</a>`,steps:['Open deze pagina in <b>Safari</b> en klik op de knop.','Klik in de menubalk op <b>Archief</b> en kies <b>Voeg toe aan Dock</b>.','Gebruik je Chrome? Klik dan op het installeer-icoontje rechts in de adresbalk.']},
 {k:'chromeos',n:'Chromebook en Linux',t:'Als app in Chrome',btn:`<a class="btn" href="${esc(APP_URL)}">Open HosselMusic</a>`,steps:['Open deze pagina in <b>Chrome</b> en klik op de knop.','Klik rechts in de adresbalk op het <b>installeer-icoontje</b>, of op ⋮ → <b>HosselMusic installeren</b>.','HosselMusic staat daarna bij je apps.']}
];
const mine=OS==='linux'?'chromeos':OS;
function renderPlats(){
  const l=PLATS().sort((a,b)=>(b.k===mine)-(a.k===mine));
  $('plats').innerHTML=l.map(p=>`<div class="plat${p.k===mine?' me':''}"><div class="top"><span class="pi">${IC[p.k]}</span><div><h3>${p.n}</h3><span class="tag ${p.k===mine?'':'soft'}">${p.k===mine?'Jouw apparaat':p.t}</span></div></div><ol>${p.steps.map(s=>`<li>${s}</li>`).join('')}</ol><div>${p.btn}</div></div>`).join('');
  const me=PLATS().find(p=>p.k===mine);
  if(me){const h=$('heroDl');h.textContent=me.k==='windows'?'⬇ Download voor Windows':`Zet HosselMusic op je ${me.n.split(' ')[0]}`;h.href=me.k==='windows'?winUrl:'#download'}
}
renderPlats();

/* ---------- routing ---------- */
const views=['home','download','week','links','samen','info','beheer'];
function route(){
  let v=(location.hash||'#home').slice(1);if(!views.includes(v))v='home';
  for(const x of views)$('v-'+x).classList.toggle('on',x===v);
  for(const a of $('nav').querySelectorAll('a'))a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  window.scrollTo(0,0);
  if(v==='beheer')initAdmin();
}
addEventListener('hashchange',route);

/* ---------- publieke gegevens ---------- */
let pub={week:null,links:[],collabs:[],news:[],settings:{},stats:{}};
const DEFAULT_FAQ=[{q:'Is HosselMusic gratis?',a:'Ja, helemaal gratis en zonder reclame.'},{q:'Heb ik een account nodig?',a:'Ja, maak in de app een gratis account. Dan heb je je playlists, favorieten en profiel op al je apparaten.'},{q:'Waarom zie ik een blauw scherm bij het installeren op Windows?',a:'Windows waarschuwt bij nieuwe apps. Klik op Meer info en dan op Toch uitvoeren.'},{q:'Kan ik mijn eigen nummer insturen?',a:'Ja, als je de artiest bent. Stuur het via Telegram.'}];
async function loadPublic(){
  try{const {data,error}=await sb.rpc('site_public');if(error)throw error;pub=Object.assign(pub,data||{})}
  catch(e){console.warn(e);pub.err=true}
  renderPublic();
  findExe((pub.links||[]).find(l=>l.cat==='app')?.url);
}
function weekHTML(big){
  const w=pub.week;
  if(!w)return `<div class="empty"><h3>${pub.err?'Kon de Track van de week niet laden':'Binnenkort weer een nieuwe Track van de week'}</h3><p class="mut">Luister alle tunes in de app.</p><a class="btn" href="#download">Download de app</a></div>`;
  const cov=w.cover_path?`<img class="cv" src="${esc(media(w.cover_path))}" alt="">`:`<div class="cv" aria-hidden="true">${esc((w.artist||w.title||'H').charAt(0).toUpperCase())}</div>`;
  return `<div class="wk">${cov}<div><p class="mut" style="margin:0">Week van ${new Date(ts(w.date)).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}</p><h3>${esc(w.title)}</h3><p style="font-size:20px;margin:0 0 14px">${esc(w.artist||'')}</p>${w.genre?`<span class="gn">${esc(w.genre)}</span>`:''}${w.note?`<p style="white-space:pre-line">${esc(w.note)}</p>`:''}
    <div class="eq" aria-hidden="true" style="margin:16px 0"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="cta"><a class="btn" href="#download">▶ Luister in de app</a>${safeUrl(w.url)?`<a class="btn ghost" href="${esc(w.url)}" target="_blank" rel="noopener">Officiële release ↗</a>`:''}</div></div></div>`;
}
function renderPublic(){
  const s=pub.settings||{};
  if(s.welcome)$('welcome').textContent=s.welcome;
  if(s.about)$('about').textContent=s.about;
  if(s.support)$('support').textContent=s.support;
  $('stTracks').textContent=pub.stats?.tracks??'–';
  $('homeWeek').innerHTML=weekHTML();$('weekBig').innerHTML=weekHTML(true);
  const nw=pub.news||[];
  $('newsList').innerHTML=nw.length?nw.slice(0,4).map(n=>`<div class="news">${n.tag?`<span class="gn">${esc(n.tag)}</span> `:''}<b>${esc(n.title)}</b> <span class="mut small">${dstr(n.date)}</span><p>${esc(n.text)}</p></div>`).join(''):'<p class="mut">Nog geen nieuws.</p>';
  const L=pub.links||[];
  const tg=L.filter(l=>l.cat==='telegram'),dc=L.filter(l=>l.cat==='discord');
  $('mainLinks').innerHTML=[...tg.map(l=>[l,'tg','Telegram','Stuur je eigen tunes en volg de updates']),...dc.map(l=>[l,'dc','Discord','Support, vragen en samenwerkingen'])].filter(([l])=>safeUrl(l.url)).map(([l,c,n,sub])=>`<a class="${c}" href="${esc(l.url)}" target="_blank" rel="noopener"><span style="font-size:30px">${c==='tg'?'✈️':'💬'}</span><span>${esc(l.title||n)}<small>${esc(l.note||sub)}</small></span></a>`).join('');
  const cats=[['socials','Socials'],['muziek','Muziek'],['chat','Chatgroepen'],['extras',"Extra's & HosselSpecials"]];
  const g=cats.map(([k,n])=>{const l2=L.filter(x=>x.cat===k&&safeUrl(x.url));return l2.length?`<div><h3>${n}</h3><div class="lkcol">${l2.map(x=>`<a class="lk" href="${esc(x.url)}" target="_blank" rel="noopener"><div><b>${esc(x.title)}</b>${x.note?`<span class="mut small">${esc(x.note)}</span>`:''}</div><span class="ar">↗</span></a>`).join('')}</div></div>`:''}).join('');
  $('lkGrid').innerHTML=g||(!tg.length&&!dc.length?'<div class="empty"><h3>Nog geen links</h3></div>':'');
  const C=pub.collabs||[];
  $('coGrid').innerHTML=C.length?C.map(c=>{const ls=[['Website',c.web],['Instagram',c.ig],['TikTok',c.tt],['Luisteren',c.sp]].filter(x=>safeUrl(x[1]));
    return `<article class="co"><div class="tp">${c.logo_path?`<img class="lg" src="${esc(media(c.logo_path))}" alt="">`:`<div class="lg" aria-hidden="true">${esc((c.name||'?').charAt(0).toUpperCase())}</div>`}<div><h3 style="margin:0 0 4px">${esc(c.name)}</h3><div class="chips">${c.official!==false?'<span class="off">✓ Officieel</span>':''}${c.type?`<span class="gn">${esc(c.type)}</span>`:''}${c.since?`<span class="gn">Sinds ${esc(new Date(c.since+'T12:00').toLocaleDateString('nl-NL',{month:'long',year:'numeric'}))}</span>`:''}</div></div></div>${c.text?`<p class="mut" style="margin:0;white-space:pre-line">${esc(c.text)}</p>`:''}${ls.length?`<div class="chips">${ls.map(x=>`<a class="btn ghost sm" href="${esc(x[1])}" target="_blank" rel="noopener">${x[0]} ↗</a>`).join('')}</div>`:''}</article>`}).join(''):'<div class="empty"><h3>Nog geen samenwerkingen</h3><p class="mut">Wil je samenwerken? Stuur ons een bericht op Discord.</p></div>';
  const fq=(s.faq&&s.faq.length)?s.faq:DEFAULT_FAQ;
  $('faq').innerHTML=fq.map(f=>`<details class="card"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
  const ct=[];
  const disc=safeUrl(s.chat)||safeUrl(dc[0]?.url);
  if(disc)ct.push(`<a class="lk" href="${esc(disc)}" target="_blank" rel="noopener"><div><b>💬 Discord</b><span class="mut small">Support, vragen en samenwerkingen</span></div><span class="ar">↗</span></a>`);
  if(safeUrl(tg[0]?.url))ct.push(`<a class="lk" href="${esc(tg[0].url)}" target="_blank" rel="noopener"><div><b>✈️ Telegram</b><span class="mut small">Stuur je eigen tunes in</span></div><span class="ar">↗</span></a>`);
  if(s.email)ct.push(`<div class="lk"><div><b>E-mail</b><span class="mut small">${esc(s.email)}</span></div></div>`);
  $('contact').innerHTML=ct.join('')||'<p class="mut small">De contactlinks komen hier binnenkort.</p>';
}

/* ---------- beheer ---------- */
let admin=false,adminInit=false,T={tracks:[],links:[],collabs:[],news:[],weeks:[],settings:{}};
async function checkAdmin(){try{const {data,error}=await sb.rpc('is_admin');return !error&&data===true}catch{return false}}
async function initAdmin(){
  if(adminInit)return;adminInit=true;
  const {data}=await sb.auth.getSession();await setSession(data.session);
  sb.auth.onAuthStateChange((_e,s)=>setTimeout(()=>setSession(s),0));
}
async function setSession(s){
  admin=s?await checkAdmin():false;
  $('admLogin').hidden=!!s;$('admNo').hidden=!s||admin;$('adm').hidden=!admin;
  if(admin)loadAdmin();
}
$('loginF').addEventListener('submit',async e=>{e.preventDefault();const {error}=await sb.auth.signInWithPassword({email:$('lgE').value.trim(),password:$('lgP').value});$('lgP').value='';if(error){$('lgErr').hidden=false;$('lgErr').textContent='Inloggen lukte niet. Klopt je e-mail en wachtwoord?'}});
for(const id of ['admOut','admOut2'])$(id).addEventListener('click',async()=>{await sb.auth.signOut();toast('Uitgelogd')});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;for(const x of $('tabs').children)x.setAttribute('aria-selected',x===b);for(const p of document.querySelectorAll('.pane'))p.classList.toggle('on',p.id==='p-'+b.dataset.tab)});
async function loadAdmin(){
  const q=(t,o,a=false)=>sb.from(t).select('*').order(o,{ascending:a});
  const r=await Promise.all([sb.from('tracks').select('id,title,artist,cover_path,added').order('added',{ascending:false}),q('links','created',true),q('collabs','created',true),q('news','date'),q('weeks','date'),sb.from('settings').select('*').eq('id',1).maybeSingle()]);
  [T.tracks,T.links,T.collabs,T.news,T.weeks]=r.slice(0,5).map(x=>x.data||[]);T.settings=r[5].data||{};
  renderAdmin();fillTexts();
}
const item=(k,id,title,sub)=>`<li><div class="grow"><b>${esc(title)}</b><span class="mut small">${esc(sub)}</span></div><span class="ed">${k==='wk'?'':`<button data-ed="${k}" data-id="${esc(id)}">Bewerk</button>`}<button data-rm="${k}" data-id="${esc(id)}">Verwijder</button></span></li>`;
const catName={telegram:'Telegram',discord:'Discord',socials:'Socials',muziek:'Muziek',chat:'Chatgroepen',extras:"Extra's",app:'Downloadlink'};
function renderAdmin(){
  const qq=$('wkQ').value.trim().toLowerCase();const tl=T.tracks.filter(t=>!qq||(t.title+' '+(t.artist||'')).toLowerCase().includes(qq)).slice(0,300);
  $('wkSel').innerHTML=tl.map(t=>`<option value="${esc(t.id)}">${esc(t.title)}${t.artist?' – '+esc(t.artist):''}</option>`).join('')||'<option value="">Geen nummers gevonden</option>';
  $('aWk').innerHTML=T.weeks.map((w,i)=>{const t=T.tracks.find(x=>x.id===w.track);return item('wk',w.id,(t?t.title:'Verwijderd nummer')+(i===0?' (nu)':''),dstr(w.date))}).join('')||'<li class="mut">Nog geen weken.</li>';
  $('aLk').innerHTML=T.links.filter(l=>l.cat!=='app').map(l=>item('lk',l.id,l.title,(catName[l.cat]||l.cat)+' · '+l.url)).join('')||'<li class="mut">Nog geen links.</li>';
  $('aCo').innerHTML=T.collabs.map(c=>item('co',c.id,c.name,[c.type,c.since].filter(Boolean).join(' · '))).join('')||'<li class="mut">Nog geen samenwerkingen.</li>';
  $('aNw').innerHTML=T.news.map(n=>item('nw',n.id,n.title,[n.tag,dstr(n.date)].filter(Boolean).join(' · '))).join('')||'<li class="mut">Nog geen berichten.</li>';
}
$('wkQ').addEventListener('input',renderAdmin);
function fillTexts(){const s=T.settings;$('txW').value=s.welcome||'';$('txA').value=s.about||'';$('txS').value=s.support||'';$('txE').value=s.email||'';$('txL').value=s.chat||'';$('txD').value=(T.links.find(l=>l.cat==='app')||{}).url||''}
const done=async(r,msg='Opgeslagen')=>{if(r&&r.error){toast('Opslaan lukte niet');console.error(r.error);return false}await loadAdmin();await loadPublic();toast(msg);return true};
const urlsOk=(...u)=>u.every(x=>!x||safeUrl(x))||(toast('Links moeten met https:// beginnen'),false);
async function upLogo(f){const ext=(f.name.split('.').pop()||'png').toLowerCase().replace(/[^a-z0-9]/g,'');const path=`logos/${Date.now()}-${Math.random().toString(36).slice(2,7)}.${ext}`;const {error}=await sb.storage.from('media').upload(path,f,{contentType:f.type});if(error)throw error;return path}
$('wkF').addEventListener('submit',async e=>{e.preventDefault();const id=$('wkSel').value;if(!id)return;if(await done(await sb.from('weeks').insert({track:id,note:$('wkNote').value.trim()}),'Track van de week gezet'))e.target.reset()});
$('lkF').addEventListener('submit',async e=>{e.preventDefault();const u=$('lkUrl').value.trim();if(!urlsOk(u)||!u)return;if(await done(await sb.from('links').insert({cat:$('lkCat').value,title:$('lkName').value.trim(),url:u,note:$('lkNote').value.trim()})))e.target.reset()});
$('nwF').addEventListener('submit',async e=>{e.preventDefault();if(await done(await sb.from('news').insert({title:$('nwT').value.trim(),tag:$('nwTag').value,text:$('nwX').value.trim()})))e.target.reset()});
$('coF').addEventListener('submit',async e=>{e.preventDefault();const o={name:$('coName').value.trim(),type:$('coType').value,since:$('coSince').value||null,text:$('coText').value.trim(),web:$('coWeb').value.trim(),ig:$('coIg').value.trim(),tt:$('coTt').value.trim(),sp:$('coSp').value.trim(),official:true};
  if(!urlsOk(o.web,o.ig,o.tt,o.sp))return;try{const f=$('coLogo').files[0];if(f)o.logo_path=await upLogo(f)}catch{toast('Logo uploaden lukte niet');return}
  if(await done(await sb.from('collabs').insert(o)))e.target.reset()});
$('txF').addEventListener('submit',async e=>{e.preventDefault();const ch=$('txL').value.trim(),dl=$('txD').value.trim();if(!urlsOk(ch,dl))return;
  const old=T.links.find(l=>l.cat==='app');
  if(dl&&old)await sb.from('links').update({url:dl}).eq('id',old.id);else if(dl)await sb.from('links').insert({cat:'app',title:'Download HosselMusic',url:dl});else if(old)await sb.from('links').delete().eq('id',old.id);
  await done(await sb.from('settings').upsert({id:1,welcome:$('txW').value.trim(),about:$('txA').value.trim(),support:$('txS').value.trim(),email:$('txE').value.trim(),chat:ch,faq:T.settings.faq||[]}))});
/* dialoog voor bewerken en verwijderen */
let dlgOk=null;
function ask(h,body,ok){$('dlgH').textContent=h;$('dlgB').innerHTML=body;dlgOk=ok;$('dlg').showModal()}
$('dlgX').addEventListener('click',()=>$('dlg').close());
$('dlgF').addEventListener('submit',async e=>{e.preventDefault();const f=dlgOk;$('dlg').close();if(f)await f()});
const fld=(id,l,v,t='text')=>t==='area'?`<label>${l}<textarea id="${id}">${esc(v)}</textarea></label>`:`<label>${l}<input id="${id}" type="${t}" value="${esc(v)}"></label>`;
const tbl={lk:'links',co:'collabs',nw:'news',wk:'weeks'};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ed],[data-rm]');if(!b||!admin)return;const k=b.dataset.ed||b.dataset.rm,id=b.dataset.id;
  const src={lk:T.links,co:T.collabs,nw:T.news,wk:T.weeks}[k];const x=src.find(y=>y.id===id);if(!x)return;
  if(b.dataset.rm)return ask('Weet je het zeker?','<p class="mut">Dit wordt van de website en uit de app gehaald.</p>',async()=>done(await sb.from(tbl[k]).delete().eq('id',id),'Verwijderd'));
  if(k==='lk')ask('Link bewerken',`<label>Soort<select id="eCat">${Object.entries(catName).filter(([c])=>c!=='app').map(([c,n])=>`<option value="${c}"${c===x.cat?' selected':''}>${n}</option>`).join('')}</select></label>`+fld('eN','Naam',x.title)+fld('eU','Link',x.url,'url')+fld('eX','Korte uitleg',x.note||''),async()=>{const u=$('eU').value.trim();if(!urlsOk(u))return;await done(await sb.from('links').update({cat:$('eCat').value,title:$('eN').value.trim(),url:u,note:$('eX').value.trim()}).eq('id',id))});
  if(k==='nw')ask('Bericht bewerken',fld('eN','Titel',x.title)+fld('eX','Bericht',x.text||'','area'),async()=>done(await sb.from('news').update({title:$('eN').value.trim(),text:$('eX').value.trim()}).eq('id',id)));
  if(k==='co')ask('Samenwerking bewerken',fld('eN','Naam',x.name)+fld('eX','Over deze samenwerking',x.text||'','area')+fld('eW','Website',x.web||'','url')+fld('eI','Instagram',x.ig||'','url')+fld('eT','TikTok',x.tt||'','url')+fld('eS','Spotify of YouTube',x.sp||'','url')+'<label>Nieuw logo (mag leeg)<input id="eL" type="file" accept="image/*"></label>',async()=>{const o={name:$('eN').value.trim(),text:$('eX').value.trim(),web:$('eW').value.trim(),ig:$('eI').value.trim(),tt:$('eT').value.trim(),sp:$('eS').value.trim()};if(!urlsOk(o.web,o.ig,o.tt,o.sp))return;try{const f=$('eL').files[0];if(f)o.logo_path=await upLogo(f)}catch{toast('Logo uploaden lukte niet');return}await done(await sb.from('collabs').update(o).eq('id',id))});
});

route();loadPublic();
}
