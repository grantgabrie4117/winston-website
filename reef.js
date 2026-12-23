// Each entry is [saved name, required pops, filename in aquarium/, swims].
// Use a transparent right-facing image for each swimmer.
// To add a decoration, insert a row such as ["Seashell",3,"shell.png",false].
(() => {
  // Keep rows ordered by required pops. Fish unlock every five pops.
  const items = [
    ["Powder Blue Tang Purple Recolor",0,"powder-blue-tang-purple-recolor.png",true],
    ["Yellow Tang Orange Recolor",5,"yellow-tang-orange-recolor.png",true],
    ["Guppy Red",10,"guppy-red.png",true],
    ["Copperband Butterflyfish",15,"copperband-butterflyfish.png",true],
    ["Achilles Tang",20,"achilles-tang.png",true],
    ["Powder Blue Tang",25,"powder-blue-tang.png",true],
    ["Discus Blue Turquoise",30,"discus-blue-turquoise.png",true],
    ["Emperor Angelfish",35,"emperor-angelfish.png",true],
    ["Bluecheek Butterflyfish",40,"bluecheek-butterflyfish.png",true],
    ["Flame Angelfish",45,"flame-angelfish.png",true],
    ["Guppy Yellow",50,"guppy-yellow.png",true],
    ["Discus Purple",55,"discus-purple.png",true],
    ["Queen Angelfish",60,"queen-angelfish.png",true],
    ["Discus Red Leopard",65,"discus-red-leopard.png",true],
    ["Scribbled Angelfish",70,"scribbled-angelfish.png",true],
    ["Regal Blue Tang",75,"regal-blue-tang.png",true],
    ["Blue Spotted Fish",80,"blue-spotted-fish.png",true],
    ["Angelfish Yellow And Blue",85,"angelfish-yellow-and-blue.png",true],
    ["Koran Angelfish Juvenile",90,"koran-angelfish-juvenile.png",true],
    ["Emperor Angelfish Juvenile",95,"emperor-angelfish-juvenile.png",true],
    ["Achilles Tang Blue Recolor",100,"achilles-tang-blue-recolor.png",true],
    ["Discus Red Turquoise",105,"discus-red-turquoise.png",true],
    ["Yellow Tang",110,"yellow-tang.png",true],
    ["Spotted Cichlid",115,"spotted-cichlid.png",true],
    ["Guppy Blue",120,"guppy-blue.png",true],
    ["Discus Orange Barred",125,"discus-orange-barred.png",true],
    ["Emperor Angelfish Juvenile Dark",130,"emperor-angelfish-juvenile-dark.png",true],
    ["Powder Blue Tang Orange Recolor",135,"powder-blue-tang-orange-recolor.png",true],
    ["Discus Red",140,"discus-red.png",true],
    ["Yellow Tang Blue Recolor",145,"yellow-tang-blue-recolor.png",true]
  ];
  const tank = $('water');
  let hidden = new Set(), paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { hidden = new Set(JSON.parse(localStorage.getItem('reefHidden') || '[]')); } catch {}
  let school = [], clock = 0, last = 0, feeding = 0, frame = 0, visible = false;
  // Use only owner-provided images. Missing artwork leaves no broken image or placeholder.
  function artwork(el, file){
    if(!file) return;
    const img = document.createElement('img');
    img.alt = '';
    img.onload = ()=>{el.replaceChildren(img); draw()};
    img.src = 'aquarium/'+encodeURIComponent(file);
  }
  function oceanView(show){
    document.body.classList.toggle('diving',show);
    $('aquarium').hidden = !show;
    $('inventory').open = false;
    $(show?'back':'dive').focus({preventScroll:true});
    draw();
  }
  $('dive').onclick = ()=>oceanView(true);
  $('back').onclick = ()=>oceanView(false);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !$('aquarium').hidden) oceanView(false);
  });
  let ornamentIndex = 0;
  function render(){
    const score = prefs.count;
    const next = items.find(item=>item[1]>score);
    $('score').textContent = score+' popped';
    $('progress').max = next?.[1] || items.at(-1)[1];
    $('progress').value = score;
    $('reward').textContent = next ? (next[1]-score)+' more for '+next[0] : 'Collection complete!';
    // Avoid restarting the fish on every pop. Rebuild when an item unlocks.
    const unlocked = items.filter(item=>item[1]<=score);
    if(tank.dataset.level === String(unlocked.length)) return;
    tank.dataset.level = unlocked.length;
    tank.replaceChildren(); $('collection').replaceChildren(); school = []; ornamentIndex = 0;
    items.forEach(([name,limit,file,swims],i)=>{
      const btn = document.createElement('button');
      btn.disabled = limit>score;
      btn.textContent = btn.disabled ? name+' · '+limit : name;
      $('collection').append(btn);
      if(btn.disabled) return;
      const el = document.createElement('div');
      artwork(el,file);
      el.className = swims ? 'swimmer' : 'ornament';
      if(swims){
        school.push({el,i});
      }else{
        el.style.left = ([18,44,72][ornamentIndex++] ?? 50)+'%';
      }
      el.hidden = hidden.has(name);
      el.setAttribute('aria-label',name);
      tank.append(el);
      btn.setAttribute('aria-pressed',!el.hidden);
      btn.onclick = ()=>{
        el.hidden = !el.hidden;
        if(el.hidden) hidden.add(name); else hidden.delete(name);
        btn.setAttribute('aria-pressed',!el.hidden);
        try{localStorage.setItem('reefHidden',JSON.stringify([...hidden]))}catch{}
        draw();
      };
    });
    draw();
  }
  function draw(){
    const w = tank.clientWidth, h = tank.clientHeight;
    for(const {el,i} of school){
      if(el.hidden) continue;
      const phase = clock*(.19+(i%11)*.017)+i*1.63-1.35;
      const x = .5+.46*Math.sin(phase);
      const y = .45+.28*Math.sin(clock*.56+i*2.7);
      // Ease towards the floating food, then smoothly return to normal lanes.
      const pull = feeding ? Math.sin(Math.PI*feeding/5)*.86 : 0;
      // Repeat feeding positions so even the last fish stays on screen.
      const px = (x*(1-pull)+(.30+(i%7)*.055)*pull)*(w-el.offsetWidth);
      const py = (y*(1-pull)+(.15+(i%5)*.06)*pull)*(h-el.offsetHeight);
      const facing = pull>.5 ? (px<w*.46?1:-1) : Math.sign(Math.cos(phase)) || 1;
      el.style.transform = 'translate('+px+'px,'+py+'px) scaleX('+facing+') rotate('+(Math.sin(phase*6)*5)+'deg)';
    }
    $('feed').disabled = paused || feeding>0 || school.every(f=>f.el.hidden);
    $('pauseFish').textContent = paused?'Resume':'Pause';
  }
  function tick(now){
    const dt = Math.min((now-last)/1000,.06);
    last=now; clock+=dt; feeding=Math.max(0,feeding-dt);
    draw(); frame=requestAnimationFrame(tick);
  }
  // Stop using animation frames when the tank is off screen.
  function run(){
    cancelAnimationFrame(frame);
    if(visible && !paused) frame=requestAnimationFrame(tick);
    draw();
  }
  $('pauseFish').onclick = ()=>{
    paused=!paused;
    if(paused){feeding=0;tank.querySelectorAll('.pellet').forEach(el=>el.remove())}
    run();
  };
  $('feed').onclick = ()=>{
    $('inventory').open=false;
    feeding=5;
    for(let n=0;n<12;n++){
      const p=document.createElement('i');
      p.className='pellet';p.style.left=(36+Math.random()*28)+'%';
      tank.append(p);
      p.animate([{top:'0%'},{top:'40%',opacity:0}],3000+Math.random()*1600).onfinish=()=>p.remove();
    }
    draw();
  };
  window.addEventListener('reef-score',render);
  window.addEventListener('resize',draw);
  render();
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(tank);
})();
