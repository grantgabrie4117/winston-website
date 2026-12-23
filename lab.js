// Leave blank for demo mode on the public site. Only use an HTTPS feed with
// readings you intend to share with EVERY visitor. Never paste credentials here.
const publicLabFeed = '';
(() => {
  const local = location.origin === 'http://127.0.0.1:8765';
  const feed = local ? '/metrics.json' : publicLabFeed;
  const sample = {machines:[
    {name:'Game server',cpu:32,ram:67,disk:48,uptime:347400,temp:53},
    {name:'Media server',cpu:8,ram:39,disk:71,uptime:894600}
  ]};
  let mode='', time=0, generation=0;
  // Keep the sidebar short. Remember the selected machine through automatic refreshes.
  const picker = $('machineChoice');
  function chooseMachine(){
    for(const card of $('machines').children) card.hidden=card.dataset.machine!==picker.value;
  }
  picker.onchange=chooseMachine;
  function node(tag,text){
    const el=document.createElement(tag);
    el.textContent=text;
    return el;
  }
  // Validate snapshots and insert all imported labels as plain text.
  function display(data,label){
    if(!Array.isArray(data?.machines)||!data.machines.length||data.machines.length>20) throw Error();
    const captured = Date.parse(data.capturedAt);
    if(label!=='Demo' && (!Number.isFinite(captured)||captured>Date.now()+60000)) throw Error();
    const cards = data.machines.map(m=>{
      if(typeof m.name!=='string'||!m.name.trim()||!Number.isFinite(m.uptime)||m.uptime<0) throw Error();
      const card=node('article','');
      card.className='machine';
      card.append(node('h3',m.name.slice(0,60)));
      const row=node('div','');row.className='meters';
      for(const [key,title] of [['cpu','CPU'],['ram','Memory'],['disk','Disk']]){
        const value=m[key];
        if(!Number.isFinite(value)||value<0||value>100) throw Error();
        const box=node('div',title);
        const meter=node('progress','');
        meter.max=100;meter.value=value;meter.setAttribute('aria-label',title);
        if(value>=90) meter.style.accentColor='#c64d24';
        box.append(node('strong',Math.round(value)+'%'),meter);
        row.append(box);
      }
      const up=node('div','Uptime');
      const hours=Math.floor(m.uptime/3600);
      up.append(node('strong',hours>=24?Math.floor(hours/24)+'d '+hours%24+'h':hours+'h '+Math.floor(m.uptime%3600/60)+'m'));
      row.append(up);
      if(Number.isFinite(m.temp)){
        const temp=node('div','CPU temp');
        temp.append(node('strong',Math.round(m.temp)+' °C'));row.append(temp);
      }
      card.append(row);return card;
    });
    const previous=picker.value;
    picker.replaceChildren();
    cards.forEach((card,i)=>{
      const key = data.machines[i].name+'-'+i;
      card.dataset.machine=key;
      picker.add(new Option(data.machines[i].name.slice(0,60),key));
      card.querySelector('h3').hidden=cards.length>1;
    });
    if(cards.some(card=>card.dataset.machine===previous)) picker.value=previous;
    picker.hidden=cards.length<2;
    $('machines').replaceChildren(...cards);
    chooseMachine();
    mode=label;time=captured;
    $('sync').hidden=!feed && mode==='Demo';
    $('sync').textContent=feed?'Refresh':'Show demo';
    stamp();
  }
  function stamp(){
    if(!mode)return;
    const stale=Date.now()-time>120000;
    $('source').textContent=mode==='Demo'?'Demo • Sample readings':mode+(stale?' • Stale data':'');
    $('stamp').textContent=mode==='Demo'?'No live feed connected':'Captured '+new Date(time).toLocaleString();
  }
  async function refresh(){
    const id=++generation;
    if(!feed) return display(sample,'Demo');
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8000);
    $('sync').disabled=true;
    try{
      const response=await fetch(feed,{cache:'no-store',credentials:'omit',signal:controller.signal});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(id===generation)display(data,local?'Local collector':'Configured feed');
    }catch{
      if(id!==generation)return;
      mode='';
      picker.hidden=true;
      $('source').textContent='Feed unavailable';
      $('stamp').textContent='Check the collector or JSON format.';
      $('machines').replaceChildren();
    }finally{clearTimeout(timeout);$('sync').disabled=false}
  }
  $('sync').onclick=refresh;
  $('snapshot').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    const id=++generation;
    try{
      if(file.size>100000)throw Error();
      const data=JSON.parse(await file.text());
      if(id===generation)display(data,'Local snapshot');
      $('importNote').textContent='Snapshot viewed locally. No file was uploaded.';
    }catch{$('importNote').textContent='Invalid snapshot. Use the JSON produced by lab.py.'}
    e.target.value='';
  };
  refresh();
  setInterval(()=>{
    stamp();
    if(feed && mode!=='Local snapshot' && !document.hidden && !$('sync').disabled)refresh();
  },30000);
})();
