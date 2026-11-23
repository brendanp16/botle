(()=>{
  'use strict';
  const {LEVELS,dayKey,move,makePuzzle}=BotPuzzle;
  const $=id=>document.getElementById(id), board=$('board'), sequence=$('sequence'),status=$('status');
  const glyph={F:'<path d="M12 19V5m-5 5 5-5 5 5"/>',L:'<path d="M19 19v-5a6 6 0 0 0-6-6H5m5-5L5 8l5 5"/>',R:'<path d="M5 19v-5a6 6 0 0 1 6-6h8m-5-5 5 5-5 5"/>'};
  const names={F:'Forward',L:'Turn left',R:'Turn right'},facing=['up','right','down','left'];
  const storage=BotProgress.createStorage(()=>localStorage);
  const validLevel=level=>Object.hasOwn(LEVELS,level);
  const preference=storage.get('daily-bot:level'),hash=location.hash.slice(1);
  let difficulty=validLevel(hash)?hash:validLevel(preference)?preference:'easy';
  let playing=validLevel(hash);
  let puzzle=makePuzzle(dayKey(),difficulty),program=[],state={x:0,y:puzzle.size-1,dir:1},running=false,runId=0,active=-1,attempts=0,solved=false,solveLength=0,robot,tiles=[],visited=new Set(),hintUsed=false;
  const storageKey=(level=difficulty,key=puzzle.key)=>`daily-bot:${key}:${level}`;
  function savedProgress(level=difficulty){
    const value=storage.get(storageKey(level))??(level==='medium'?storage.get(`daily-bot:${puzzle.key}`):null);
    return BotProgress.sanitizeProgress(value,LEVELS[level]);
  }
  function save(){
    // An older tab must not erase a solve completed in another tab.
    const previous=savedProgress();
    if(previous?.solved&&(!solved||previous.solveLength<solveLength)){solved=true;solveLength=previous.solveLength}
    storage.set(storageKey(),{program,attempts,solved,solveLength,hintUsed});updateTabs();
  }
  function updateTabs(){
    let completed=0;
    document.querySelectorAll('[data-difficulty]').forEach(button=>{
      const level=button.dataset.difficulty,selected=level===difficulty,done=selected?solved:savedProgress(level)?.solved===true;
      if(done)completed++;
      button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
      button.setAttribute('aria-label',`${LEVELS[level].label}${done?', completed':''}`);
      button.querySelector('.completion').textContent=done?'✓':'';
    });
    $('daily-progress').textContent=`${completed} of 3 solved`;
    $('home-progress').textContent=`${completed} of 3 solved`;
    document.querySelectorAll('[data-open-level]').forEach(button=>{
      const level=button.dataset.openLevel,done=level===difficulty?solved:savedProgress(level)?.solved===true;
      button.querySelector('.home-check').textContent=done?'✓':'';
      button.setAttribute('aria-label',`${LEVELS[level].label}${done?', completed':''}`);
    });
    $('play-today').textContent=completed===3?'Revisit today’s puzzles':program.length&&!solved?`Continue ${LEVELS[difficulty].label}`:'Play today’s puzzles';
    $('game-panel').setAttribute('aria-labelledby',`tab-${difficulty}`);
  }
  function chooseLevel(level){
    if(!validLevel(level))return;
    if(level===difficulty){refreshDay();return}
    save();runId++;running=false;difficulty=level;puzzle=makePuzzle(dayKey(),level);
    storage.set('daily-bot:level',level);try{if(playing)history.replaceState(null,'',`#${level}`)}catch{}
    load();
  }
  function syncView(focus=false){
    $('home-view').hidden=playing;$('play-view').hidden=!playing;
    document.body.classList.toggle('is-playing',playing);
    document.title='botle';
    if(playing){positionBot();if(focus)$(`tab-${difficulty}`).focus()}
    else if(focus)$('home-title').focus();
  }
  function openGame(level=difficulty){
    const wasPlaying=playing;chooseLevel(level);playing=true;
    try{if(!wasPlaying)history.pushState(null,'',`#${level}`);else history.replaceState(null,'',`#${level}`)}catch{}
    syncView(true);
  }
  function goHome(){
    save();runId++;running=false;resetBot();drawProgram();playing=false;
    readyStatus();
    try{history.pushState(null,'',location.pathname+location.search)}catch{}
    syncView(true);
  }
  function tell(text,kind=''){status.textContent=text;status.className=`status ${kind}`}
  function readyStatus(){tell(solved?'Solved.':'Facing right.',solved?'won':'')}
  function drawBoard(){
    board.innerHTML='';tiles=[];board.style.setProperty('--size',puzzle.size);
    for(let i=0;i<puzzle.size*puzzle.size;i++){
      const tile=document.createElement('div');tile.className='tile';
      if(puzzle.walls.includes(i))tile.classList.add('wall');
      if(i===puzzle.size-1){tile.classList.add('home');tile.innerHTML='<svg class="home-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="m5 15 11-9 11 9M8 13v13h16V13M13 26v-8h6v8"/></svg>'}
      tile.setAttribute('aria-hidden','true');tiles.push(tile);board.append(tile);
    }
    robot=document.createElement('div');robot.className='robot';robot.setAttribute('aria-hidden','true');robot.dataset.dir='1';robot.dataset.rotation='0';robot.innerHTML='<div class="bot-body"><span class="bot-antenna"></span><span class="bot-ears"></span><div class="bot-eyes"><i></i><i></i></div><span class="bot-mouth"></span></div><span class="bot-heading"></span>';board.append(robot);positionBot();
  }
  function positionBot(){
    const size=tiles[0].getBoundingClientRect().width,step=size+6;
    robot.style.width=`${size}px`;robot.style.height=`${size}px`;robot.style.transform=`translate(${state.x*step}px,${state.y*step}px)`;
    const previous=Number(robot.dataset.dir),rotation=Number(robot.dataset.rotation)+(((state.dir-previous+6)%4)-2)*90;
    robot.dataset.dir=String(state.dir);robot.dataset.rotation=String(rotation);
    robot.querySelector('.bot-heading').style.rotate=`${rotation}deg`;
    $('facing-label').textContent=`Facing ${facing[state.dir]}`;
    board.setAttribute('aria-label',`${LEVELS[difficulty].label}, ${puzzle.size} by ${puzzle.size} puzzle. Bot at row ${state.y+1}, column ${state.x+1}, facing ${facing[state.dir]}. Home is at row 1, column ${puzzle.size}. Obstacles: ${puzzle.walls.map(i=>`row ${Math.floor(i/puzzle.size)+1} column ${i%puzzle.size+1}`).join('; ')}.`);
    tiles.forEach((tile,i)=>tile.classList.toggle('visited',visited.has(i)));
  }
  function drawProgram(){
    sequence.innerHTML='';
    if(!program.length)sequence.innerHTML='<p class="empty-sequence">Add commands.</p>';
    program.forEach((command,i)=>{
      const step=document.createElement('button');step.className=`step${i===active?' active':i<active?' done':''}`;step.disabled=running;step.title=`Step ${i+1}: ${names[command]}. Click to remove.`;step.setAttribute('aria-label',step.title);step.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${glyph[command]}</svg>`;step.addEventListener('click',()=>{edit(()=>program.splice(i,1));(sequence.children[Math.min(i,program.length-1)]??document.querySelector('[data-command]')).focus()});sequence.append(step);
    });
    $('command-count').textContent=`${program.length} / ${puzzle.limit}`;
    $('undo').disabled=running||!program.length;$('clear').disabled=running||!program.length;
    $('run').disabled=!program.length;
    $('run').querySelector('span').textContent=running?'Stop the bot':'Run your route';
    document.querySelectorAll('[data-command]').forEach(button=>button.disabled=running||program.length>=puzzle.limit);
    $('hint').disabled=running;
  }
  function resetBot(){state={x:0,y:puzzle.size-1,dir:1};active=-1;visited.clear();robot.classList.remove('crash');positionBot()}
  function edit(change){if(running)return;change();resetBot();drawProgram();save();tell(solved?'Solved.':'Facing right.')}
  function add(command){if(program.length<puzzle.limit)edit(()=>program.push(command));else tell(`Your route can have up to ${puzzle.limit} commands. Remove a step to make room.`)}
  function finish(){running=false;active=-1;drawProgram();save()}
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function run(){
    if(running){runId++;running=false;resetBot();drawProgram();tell('Stopped.');save();return}
    if(!program.length)return;
    resetBot();running=true;attempts=Math.min(attempts+1,Number.MAX_SAFE_INTEGER);const id=++runId,commands=program.slice(),runPuzzle=puzzle;drawProgram();save();tell('Running…');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    await delay(reduced?50:220);
    if(id!==runId)return;
    for(let i=0;i<commands.length;i++){
      if(id!==runId)return;active=i;drawProgram();
      const next=move(state,commands[i],runPuzzle.walls,runPuzzle.size);
      if(next.error){robot.classList.add('crash');tell(next.error==='wall'?`Obstacle at step ${i+1}.`:`Board edge at step ${i+1}.`,'error');finish();return}
      state=next;visited.add(state.y*puzzle.size+state.x);positionBot();
      await delay(reduced?65:360);
      if(id!==runId)return;
      if(state.x===runPuzzle.size-1&&state.y===0){
        if(!solved||i+1<solveLength)solveLength=i+1;solved=true;
        tell('Solved.','won');showSuccess();finish();return;
      }
    }
    tell('Route ended before reaching home.');finish();
  }
  function showSuccess(){
    $('success').hidden=false;
    $('success-details').textContent=`${LEVELS[difficulty].label} · ${solveLength} commands${solveLength===puzzle.solution.length?' · Shortest route':''}`;
    const next=Object.keys(LEVELS).find(level=>level!==difficulty&&savedProgress(level)?.solved!==true);
    $('next-level').hidden=!next;if(next){$('next-level').dataset.level=next;$('next-level').textContent=`Play ${LEVELS[next].label}`}
  }
  function load(){
    const saved=savedProgress();
    program=Array.isArray(saved?.program)?saved.program.filter(c=>['F','L','R'].includes(c)).slice(0,puzzle.limit):[];
    attempts=Number.isInteger(saved?.attempts)?Math.max(0,saved.attempts):0;solved=saved?.solved===true;solveLength=Number.isInteger(saved?.solveLength)?saved.solveLength:0;hintUsed=saved?.hintUsed===true;
    const date=new Date(`${puzzle.key}T12:00:00Z`);$('puzzle-date').textContent=new Intl.DateTimeFormat('en',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date);$('puzzle-date').dateTime=puzzle.key;
    $('home-date').textContent=$('puzzle-date').textContent;$('home-date').dateTime=puzzle.key;
    $('board-size').textContent=`${puzzle.size} × ${puzzle.size} board`;
    state={x:0,y:puzzle.size-1,dir:1};visited.clear();active=-1;$('success').hidden=true;$('success').querySelector('textarea')?.remove();$('share').textContent='Share your solve';drawBoard();drawProgram();updateTabs();
    if(solved){showSuccess();tell('Solved.','won')}
    else tell('Facing right.');
    document.title='botle';
  }
  document.querySelectorAll('[data-difficulty]').forEach((button,index)=>{
    button.addEventListener('click',()=>chooseLevel(button.dataset.difficulty));
    button.addEventListener('keydown',event=>{
      const tabs=[...document.querySelectorAll('[data-difficulty]')];let next;
      if(event.key==='ArrowRight')next=(index+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
      else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;
      event.preventDefault();tabs[next].focus();chooseLevel(tabs[next].dataset.difficulty);
    });
  });
  $('next-level').addEventListener('click',()=>{const level=$('next-level').dataset.level;chooseLevel(level);$(`tab-${level}`).focus()});
  function navigate(){
    const level=location.hash.slice(1);
    if(validLevel(level)){playing=true;chooseLevel(level)}
    else{save();runId++;running=false;resetBot();drawProgram();readyStatus();playing=false}
    syncView();
  }
  window.addEventListener('popstate',navigate);
  window.addEventListener('hashchange',navigate);
  $('play-today').addEventListener('click',()=>openGame());
  document.querySelectorAll('[data-open-level]').forEach(button=>button.addEventListener('click',()=>openGame(button.dataset.openLevel)));
  $('back-home').addEventListener('click',goHome);
  $('home-link').addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();if(playing)goHome()});
  document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>add(button.dataset.command)));
  $('undo').addEventListener('click',()=>edit(()=>program.pop()));$('clear').addEventListener('click',()=>edit(()=>program=[]));$('run').addEventListener('click',run);
  $('hint').addEventListener('click',()=>{hintUsed=true;save();tell(`One way home starts with: ${puzzle.solution.slice(0,3).map(c=>names[c].toLowerCase()).join(', ')}. Turns stay on the same tile.`)});
  const dialog=$('help-dialog');$('help-button').addEventListener('click',()=>dialog.showModal());
  $('close-help').addEventListener('click',()=>dialog.close());$('start-playing').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()}});
  document.addEventListener('keydown',event=>{
    if(!playing||dialog.open||event.ctrlKey||event.metaKey||event.altKey||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||event.target.isContentEditable)return;
    const key=event.key.toLowerCase();
    if(!running&&({w:'F',a:'L',d:'R'})[key]){event.preventDefault();add(({w:'F',a:'L',d:'R'})[key])}
    else if(!running&&key==='backspace'){event.preventDefault();edit(()=>program.pop())}
    else if(key==='enter'&&event.target===document.body){event.preventDefault();run()}
  });
  $('share').addEventListener('click',async()=>{
    const sharedPuzzle=puzzle;
    const stillSharing=()=>playing&&puzzle===sharedPuzzle&&solved;
    const link=location.protocol==='file:'?'':`\n${location.origin}${location.pathname}#${difficulty}`;
    const text=`botle · ${puzzle.key} · ${LEVELS[difficulty].label}\n🤖 ${solveLength} commands to home 🏡${hintUsed?' · with a hint':''}${link}`;
    try{
      await navigator.clipboard.writeText(text);if(!stillSharing())return;
      $('share').textContent='Copied!';setTimeout(()=>{if(stillSharing())$('share').textContent='Share your solve'},2200);
    }catch{
      if(!stillSharing())return;
      tell('Copy your result below.');const selection=document.createElement('textarea');selection.value=text;selection.readOnly=true;selection.setAttribute('aria-label','Your result to copy');selection.className='share-result';$('success').querySelector('textarea')?.remove();$('success').append(selection);selection.focus();selection.select();
    }
  });
  function refreshDay(){
    const key=dayKey();
    if(key===puzzle.key||running)return;
    save();runId++;puzzle=makePuzzle(key,difficulty);load();
  }
  function clock(){
    const now=new Date(),next=new Date(now);next.setUTCHours(24,0,0,0);const seconds=Math.floor((next-now)/1000),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60);
    $('next-puzzle').textContent=`New puzzles in ${hours}h ${String(minutes).padStart(2,'0')}m · UTC`;
    refreshDay();
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)clock()});
  load();syncView();clock();setInterval(clock,15000);
  if(typeof ResizeObserver==='function')new ResizeObserver(positionBot).observe(board);
  else window.addEventListener('resize',positionBot);
})();
