const $ = id => document.getElementById(id);
const root = document.documentElement;
let server, request;
servers.forEach((s,i) => $('picker').add(new Option(s.name,i)));
$('picker').hidden = servers.length < 2;
$('picker').onchange = showServer;
function showServer(){
  server = servers[$('picker').value];
  $('edition').textContent = server.edition || 'Game server';
  $('game').textContent = server.name;
  $('address').textContent = server.address;
  $('copyLabel').textContent = 'Copy';
  root.style.setProperty('--art', 'url("'+(server.image || 'images/water_59.png')+'")');
  $('feedback').textContent = '';
  refresh();
}
async function refresh(){
  request?.abort();
  const current = request = new AbortController();
  const status = $('status');
  // Offline and unavailable share the red shield but keep distinct labels.
  function setShield(online){
    status.style.setProperty('--dot',online?'#4cc213':'#e64944');
    const shield = typeof siteIcons !== 'undefined' && siteIcons[online ? 'online' : 'offline'];
    if(shield){
      status.style.setProperty('--shield', 'url("icons/'+encodeURIComponent(shield)+'")');
      status.classList.add('has-shield');
    }
  }
  // Clear the previous shield immediately when refreshing or switching servers.
  // An unavailable status service does not mean the game server is offline.
  status.classList.remove('has-shield');
  status.style.removeProperty('--shield');
  status.style.removeProperty('--dot');
  $('updated').textContent = $('players').textContent = '';
  $('roster').hidden = true;
  $('roster').open = false;
  status.textContent = server.statusURL ? 'Checking status…' : 'Status not configured';
  if(!server.statusURL) return;
  const timeout = setTimeout(()=>current.abort(),8000);
  try{
    const response = await fetch(server.statusURL,{signal:current.signal,cache:'no-store'});
    if(!response.ok) throw Error();
    const data = await response.json();
    if(current !== request) return;
    if(typeof data.online !== 'boolean') throw Error();
    status.textContent = data.online ? 'Online' : 'Offline';
    setShield(data.online);
    const p = data.players;
    if(data.online && Number.isFinite(p?.online)){
      $('players').textContent = p.online + (p.max != null?' / '+p.max:'')+' players';
      if(Array.isArray(p.list) && p.list.length){
        $('roster').hidden = false;
        $('roster').querySelector('p').textContent = p.list.map(v=>v.name || v).join(', ');
      }
    }
    $('updated').textContent = 'Checked '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  }catch{
    if(current === request){
      status.textContent = 'Status unavailable';
      setShield(false);
    }
  }finally{ clearTimeout(timeout); }
}
$('refresh').onclick = refresh;
showServer();
let timer;
$('copy').onclick = async ()=>{
  try{
    await navigator.clipboard.writeText(server.address);
    $('copyLabel').textContent = 'Copied!';
    $('feedback').textContent = '';
    clearTimeout(timer);
    timer = setTimeout(()=>$('copyLabel').textContent='Copy',2000);
  }catch{
    getSelection().selectAllChildren($('address'));
    $('feedback').textContent = 'Select and copy the address';
  }
};
function openPanel(id,title){
  for(const name of ['preferences','large']) $(name).hidden = name!==id;
  $('title').textContent = title;
  $('modal').showModal();
}
$('close').onclick = ()=>$('modal').close();
$('modal').onclick = e=>{if(e.target === $('modal')) $('modal').close()};
// Choose a random ad on load and avoid repeating it on the next click.
const adCount = 56;
let ad = 1+Math.floor(Math.random()*adCount);
function showAd(n){
  ad = n;
  $('banner').src = '2000sAds/AD ('+ad+').jpg';
  $('banner').alt = 'Vintage ad '+ad+' — click to enlarge';
}
showAd(ad);
$('shuffle').onclick = ()=>showAd(1+(ad+Math.floor(Math.random()*(adCount-1)))%adCount);
$('zoom').onclick = ()=>{
  $('large').src = $('banner').src;
  $('large').alt = 'Vintage ad '+ad;
  openPanel('large','Ad '+ad+' / 56');
};
const defaults = {cursor:'system',finish:'clear',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,trail:false,count:0};
let prefs = {...defaults};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('lagoon')))}catch{}
function save(){try{localStorage.setItem('lagoon',JSON.stringify(prefs))}catch{}}
function apply(){
  for(const id of ['cursor','finish']) $(id).value = prefs[id];
  for(const id of ['motion','trail']) $(id).checked = prefs[id];
  root.dataset.finish = prefs.finish;
  applyCursor();
  $('pop').querySelector('strong').textContent = prefs.count;
  // Changing the glass or pointer should not interrupt the current game.
  if(prefs.motion !== !!$('sea').childElementCount) startBubbles();
}
// Only published files can become menu options. Local storage holds a selection,
// never a URL. Visitors cannot upload files or supply paths through this menu.
const cursorFiles = new Map();
async function loadCursors(){
  let names = localCursors;
  if(location.protocol !== 'file:'){
    try{
      // On Jekyll hosts the catalog reflects the current folder on every build.
      const response = await fetch('cursors/catalog.json',{cache:'no-cache'});
      if(response.ok){
        const generated = await response.json();
        if(Array.isArray(generated)) names = generated;
      }
    }catch{ /* Plain static hosting serves the raw template. Use local.js. */ }
  }
  for(const name of new Set(names)){
    if(typeof name !== 'string' || !/^[a-z0-9][a-z0-9 ._@-]*\.(png|cur|svg)$/i.test(name)) continue;
    const key = 'file:'+name;
    // Optional filename suffix @X-Y specifies the exact click point in pixels.
    const stem = name.replace(/\.[^.]+$/,'');
    const tip = stem.match(/@(\d+)-(\d+)$/);
    const hotspot = tip ? tip[1]+' '+tip[2] : (/\.cur$/i.test(name)?'':'2 2');
    const label = stem.replace(/@\d+-\d+$/,'').replace(/[-_]/g,' ');
    cursorFiles.set(key,'url("cursors/'+encodeURIComponent(name)+'") '+hotspot);
    $('cursor').add(new Option(label[0].toUpperCase()+label.slice(1),key));
  }
  // A deleted selection falls back to the system cursor.
  if(!Array.from($('cursor').options).some(o=>o.value===prefs.cursor)) prefs.cursor='system';
  $('cursor').value=prefs.cursor;
  applyCursor();
}
function applyCursor(){
  const selected = cursorFiles.get(prefs.cursor);
  root.style.setProperty('--arrow',selected ? selected+', auto' : 'auto');
  root.style.setProperty('--hand',selected ? selected+', pointer' : 'pointer');
}

// Adjust the population, starting interval and minimum respawn delay here.
// Every slot has one bubble. Both popping and leaving the top retire it.
const bubbleSettings = {count:20, staggerMs:600, cooldownMs:1300, minFlightMs:17000, extraFlightMs:20000};
function startBubbles(){
  $('sea').replaceChildren();
  if(!prefs.motion) return;
  for(let i=0;i<bubbleSettings.count;i++) bubble(i, i*bubbleSettings.staggerMs);
}
function bubble(slot, delay){
  const el = document.createElement('button');
  el.className = 'bubble';
  el.tabIndex = -1;
  const size = 16+Math.random()*48;
  const left = slot%2 ? Math.random()*25 : 75+Math.random()*22;
  // The entire circle starts below the viewport, including during the delay.
  el.style.cssText = 'width:'+size+'px;height:'+size+'px;left:min('+left+'%, calc(100% - '+size+'px));bottom:-'+(size+12)+'px';
  $('sea').append(el);
  const duration = bubbleSettings.minFlightMs + Math.random()*bubbleSettings.extraFlightMs;
  const drift = slot%2 ? 32 : -32;
  const flight = el.animate([{translate:'0 0'},{translate:drift+'px calc(-100dvh - 150px)'}],{duration,delay,fill:'both'});
  function replace(){
    // Settings may have removed this bubble while an animation was finishing.
    if(!el.isConnected) return;
    el.remove();
    if(prefs.motion) bubble(slot,bubbleSettings.cooldownMs+Math.random()*1800);
  }
  flight.onfinish = replace;
  el.onclick = ()=>{
    if(el.disabled || !el.isConnected || flight.currentTime < delay) return;
    // Lock scoring immediately, before the pop animation can receive another click.
    el.disabled = true;
    el.style.pointerEvents = 'none';
    flight.onfinish = null;
    flight.pause();
    $('pop').querySelector('strong').textContent = ++prefs.count;
    save();
    // Keep the aquarium in sync with the original saved score.
    window.dispatchEvent(new Event("reef-score"));
    el.animate([{scale:1},{scale:1.4,opacity:0}],{duration:160,fill:'forwards'}).onfinish=replace;
  };
}
let last = 0;
document.addEventListener('pointermove',e=>{
  if(!prefs.trail || e.pointerType!=='mouse' || e.timeStamp-last<50) return;
  last = e.timeStamp;
  const el = document.createElement('i');
  el.className='bubble';
  el.style.cssText='pointer-events:none;position:fixed;width:13px;height:13px;left:'+e.clientX+'px;top:'+e.clientY+'px';
  document.body.append(el);
  el.animate([{opacity:1},{translate:'0 -45px',opacity:0}],550).onfinish=()=>el.remove();
});
$('custom').onclick = $('pop').onclick = ()=>openPanel('preferences','Customize');
$('preferences').onchange = e=>{
  prefs[e.target.id] = e.target.type==='checkbox'?e.target.checked:e.target.value;
  apply(); save();
};
$('reset').onclick = ()=>{prefs={...defaults,count:prefs.count};apply();save()};
apply();
loadCursors();

// Optional owner-supplied artwork. Only insert icons after they load.
for(const node of document.querySelectorAll('[data-icon]')){
  const filename = typeof siteIcons !== 'undefined' && siteIcons[node.dataset.icon];
  if(!filename) continue;
  const img = new Image();
  img.alt = '';
  img.onload = ()=>node.prepend(img);
  img.src = 'icons/'+encodeURIComponent(filename);
}

// Edit announcements.js to post. Render plain text in the order you enter it.
if(typeof announcements !== 'undefined' && announcements.length){
  for(const post of announcements){
    const article = document.createElement('article');
    const title = document.createElement('h3');
    title.textContent = post.title;
    article.append(title);
    if(post.date){
      const date = new Date(post.date+'T12:00:00Z');
      if(Number.isFinite(date.valueOf())){
        const time = document.createElement('time');
        time.dateTime = post.date;
        time.textContent = date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
        article.append(time);
      }
    }
    const body = document.createElement('p');
    body.textContent = post.body;
    article.append(body);
    $('posts').append(article);
  }
}else{
  $('posts').textContent = 'No announcements yet.';
}
