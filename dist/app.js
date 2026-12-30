/* The page: drawing the bottle, moving it, and the conversation around it. */
(()=>{
  'use strict';
  const E=BotleEngine,D=BotleDaily,R=BotleRobots,S=BotleSession,C=BotleCrews;
  const $=id=>document.getElementById(id);
  const INK='#1e2a3f',LEFT=36,TOP=100,BOTTOM=34;
  const WAY={L:'left',R:'right',U:'up',D:'down'};
  const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store=S.createStore(()=>localStorage),sound=BotleSound.createSound();
  let today=D.dayKey(),key=today,robot,session,view='play';
  // Moves to the player's current date. True when that changed anything.
  function newDay(){const now=D.dayKey();if(now===today)return false;today=now;return true}
  // Today's is the only bottle that opens. Any robot already awake can be visited.
  const isAwake=day=>Boolean(store.read().days[day]?.first);
  const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
  const longDate=(day,options)=>new Intl.DateTimeFormat('en',{timeZone:'UTC',...options}).format(new Date(`${day}T12:00:00Z`));

  /* ---------- What the head says ---------- */
  const LINES={
    start:['Hello. I appear to be mostly a head.','Oh good, a person. I have come apart a bit.','Hello up there. Could you tilt me?','I can see my legs. This is not how I like to see them.'],
    crab:['There is a crab in here. It says it was here first.','Hello. Ignore the crab. The crab is not part of me.'],
    resume:['There you are. I stayed where you left me.','You came back. I have not moved an inch.'],
    slide:['Wheee.','Oh! Here we go.','I left my stomach over there. Literally.','Is that my elbow?','Gently, please. I am mostly face.','Going well. I think. Is it going well?','I can hear my feet somewhere.','That rock and I have met before.','Was that a plan? It felt like a plan.','I trust you. I have no hands, so I have to.'],
    full:['Nothing moved. We are already leaning on that side.','That way is full.','Still here. Try another side.'],
    neck:['Shoulders! I have shoulders!','Click. Oh, that is so much better. I can shrug.','There is my body. I have missed it.'],
    hips:['Something just clicked, and I was not invited.','My body and my legs found each other. Now me.','That was my hips. I would know them anywhere.'],
    legsLeft:['Only the legs now. They wander.','Nearly me. Just the walking part to go.'],
    headLeft:['Now put me on top. That is where I go.','They are all ready. They only need a head.'],
    back:['And back we go.','We never speak of that one.','Undone. My lips are sealed.'],
    restart:['From the top. I feel fresh.','All right. Clean start.'],
    nudge:['I have a feeling about {way}.','My antenna says {way}.','If I had an arm I would point {way}.'],
    poke:['That is my nose. Probably.','Boop to you too.','Hello! Yes! In here!','I am ticklish. Good to know.']
  };
  const spoken=new Map();
  function line(kind,words={}){
    let list=LINES[kind],i;do i=Math.floor(Math.random()*list.length);while(list.length>1&&i===spoken.get(kind));
    spoken.set(kind,i);return list[i].replace(/\{(\w+)\}/g,(_,word)=>words[word]);
  }
  const say=text=>{$('say').textContent=text};
  const announce=text=>{$('announce').textContent=text};

  /* ---------- Drawing the bottle ---------- */
  let parts=[],rockTops=null,shadows=null,leanBox=null,sparks=null,mood='calm',headAt=-1;
  const xy=cell=>({x:LEFT+cell%session.bottle.w*100,y:TOP+Math.floor(cell/session.bottle.w)*100});
  function rockShape(bottle,inset,radius){
    const {w,h,wall}=bottle,at=(x,y)=>x<w&&y<h&&wall[y*w+x],size=100-inset*2;let d='';
    const rect=(x,y,a,b,r)=>{d+=`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}"/>`};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(at(x,y)){
      const px=LEFT+x*100,py=TOP+y*100;rect(px+inset,py+inset,size,size,radius);
      if(at(x+1,y))rect(px+50,py+inset,100,size,0);
      if(at(x,y+1))rect(px+inset,py+50,size,100,0);
      if(at(x+1,y)&&at(x,y+1)&&at(x+1,y+1))rect(px+50,py+50,100,100,0);
    }
    return d;
  }
  function scene(bottle,number,random){
    const {w,h,wall}=bottle,W=LEFT*2+w*100,H=TOP+h*100+BOTTOM,m=W/2,x0=7,x1=W-7,y1=H-7;
    const glass=`M${m-62} 30V52C${m-62} 74 ${x0+70} 70 ${x0+42} 78Q${x0} 90 ${x0} 142V${y1-62}Q${x0} ${y1} ${x0+62} ${y1}H${x1-62}Q${x1} ${y1} ${x1} ${y1-62}V142Q${x1} 90 ${x1-42} 78C${x1-70} 70 ${m+62} 74 ${m+62} 52V30Z`;
    let floor='',grains='',dots='';
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x+y)%2)floor+=`<rect x="${LEFT+x*100}" y="${TOP+y*100}" width="100" height="100"/>`;
    for(let i=0;i<w*h*2;i++)grains+=`<circle cx="${Math.round(LEFT+8+random()*(w*100-16))}" cy="${Math.round(TOP+8+random()*(h*100-16))}" r="${(1.5+random()*2).toFixed(1)}"/>`;
    wall.forEach((rock,cell)=>{
      if(!rock)return;const px=LEFT+cell%w*100,py=TOP+Math.floor(cell/w)*100,kind=Math.floor(random()*4);
      dots+=`<path d="M${px+24} ${py+22}h${16+Math.floor(random()*18)}" stroke="#b7c7d4" stroke-width="6" stroke-linecap="round"/>`;
      if(kind===0)dots+=`<g transform="translate(${px+58} ${py+54})" fill="#ff9d76" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="m0-18 5 12 13 1-10 8 3 13L0 9l-11 7 3-13-10-8 13-1Z"/></g>`;
      else if(kind<3)dots+=`<g fill="#f3e6cf" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M${px+44} ${py+74}q2-22 16-24 14 2 16 24Z"/><path d="M${px+24} ${py+76}q2-15 11-17 9 2 11 17Z"/></g><path d="M${px+60} ${py+57}v11M${px+52} ${py+61}l-2 8M${px+68} ${py+61}l2 8" stroke="${INK}" stroke-width="2.500" stroke-linecap="round" opacity=".6"/>`;
      else dots+=`<path d="M${px+34} ${py+70}q8-12 0-22M${px+50} ${py+74}q9-14 0-28M${px+66} ${py+70}q8-12 0-22" fill="none" stroke="#5fae7a" stroke-width="7" stroke-linecap="round"/>`;
    });
    $('bottle').style.setProperty('--ratio',(W/H).toFixed(4));
    $('bottle').innerHTML=`<div class="lean"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
      <path d="${glass}" fill="#04141f" opacity=".28" transform="translate(12 20)"/>
      <path d="${glass}" fill="#cfeeea" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/>
      <rect x="${LEFT-10}" y="${TOP-10}" width="${w*100+20}" height="${h*100+20}" rx="34" fill="#f1dfb4"/><g fill="#e8d3a2">${floor}</g><g fill="#c9ae76">${grains}</g>
      <g class="shadows" fill="${INK}" opacity=".2"></g>
      <g fill="${INK}">${rockShape(bottle,3,28)}</g><g fill="#465a70">${rockShape(bottle,8,24)}</g>
      <g class="rock-tops"><g fill="#8197aa">${rockShape(bottle,12,21)}</g>${dots}</g>
      <g class="parts"></g><g class="sparks"></g>
      <path d="${glass}" fill="none" stroke="#e9fffb" stroke-width="5" stroke-linejoin="round" opacity=".95"/>
      <g fill="none" stroke="#fff" stroke-linecap="round" opacity=".6" pointer-events="none"><path d="M${x0+17} 150V${Math.round(H*.55)}" stroke-width="9"/><path d="M${x0+17} ${Math.round(H*.6)}v22" stroke-width="9"/><path d="M${x1-14} ${y1-150}v80" stroke-width="6"/></g>
      <g class="cork"><path d="M${m-46} 8q46-12 92 0l-7 50h-78Z" fill="#c98f55" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><g fill="#9c6836"><circle cx="${m-22}" cy="24" r="4"/><circle cx="${m+12}" cy="36" r="5"/><circle cx="${m+26}" cy="18" r="3"/></g></g>
      ${number?`<g transform="translate(${m+92} 42) rotate(7)"><path d="M-30-6-8-16" stroke="#fff6de" stroke-width="5"/><rect x="-10" y="-26" width="94" height="42" rx="8" fill="#fff6de" stroke="${INK}" stroke-width="5"/><text x="37" y="5" text-anchor="middle" font-size="25" font-weight="800" fill="${INK}">No. ${number}</text></g>`:''}
    </svg></div>`;
    $('bottle').classList.remove('popped');
    const host=$('bottle');leanBox=host.querySelector('.lean');rockTops=host.querySelector('.rock-tops');shadows=host.querySelector('.shadows');sparks=host.querySelector('.sparks');
    host.querySelector('.parts').innerHTML=bottle.parts.map(kind=>`<g class="part"><g class="squash">${R.part(kind,robot.look,'calm')}</g></g>`).join('');
    shadows.innerHTML=bottle.parts.map(()=>'<ellipse rx="40" ry="17"/>').join('');
    const nodes=[...host.querySelectorAll('.part')],shades=[...shadows.querySelectorAll('ellipse')];
    parts=nodes.map((element,i)=>({element,inner:element.querySelector('.squash'),shade:shades[i],...xy(session.cells[i]),squash:0,speed:0,axis:'x'}));
    headAt=bottle.parts.indexOf('head');
  }

  /* ---------- Movement ---------- */
  const lean={x:0,y:0,vx:0,vy:0,tx:0,ty:0};
  let moves=null,frameId=0,last=0,busy=false,queue=[],drag=null;
  function wake(){if(!frameId){last=0;frameId=requestAnimationFrame(frame)}}
  function place(part){
    part.element.setAttribute('transform',`translate(${part.x.toFixed(1)} ${part.y.toFixed(1)})`);
    const a=1-part.squash,b=1+part.squash*.7,[sx,sy]=part.axis==='x'?[a,b]:[b,a],strain=5;
    part.inner.setAttribute('transform',`translate(${(50+lean.x*strain).toFixed(1)} ${(50+lean.y*strain).toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-50 -50)`);
    part.shade.setAttribute('transform',`translate(${(part.x+50-lean.x*9).toFixed(1)} ${(part.y+86-lean.y*9).toFixed(1)})`);
  }
  function frame(time){
    const dt=Math.min(.032,last?(time-last)/1000:.016);last=time;frameId=0;
    let active=false;
    if(reduced()){lean.x=lean.y=lean.vx=lean.vy=0}
    else for(const [p,v,t] of [['x','vx','tx'],['y','vy','ty']]){
      lean[v]+=((lean[t]-lean[p])*260-lean[v]*22)*dt;lean[p]+=lean[v]*dt;
      if(Math.abs(lean[t]-lean[p])+Math.abs(lean[v])>.004)active=true;
    }
    if(moves){
      if(!moves.start)moves.start=time;
      const elapsed=time-moves.start;let open=false;
      for(const move of moves.list){
        const t=Math.min(1,elapsed/move.duration),eased=moves.fall?t*t:1-(1-t)*(1-t),part=parts[move.index];
        part.x=move.from.x+(move.to.x-move.from.x)*eased;part.y=move.from.y+(move.to.y-move.from.y)*eased;
        if(t<1)open=true;else if(!move.landed){move.landed=true;move.land?.(part)}
      }
      if(open)active=true;else{const done=moves.done;moves=null;done()}
    }
    for(const part of parts){
      part.speed+=(-part.squash*620-part.speed*24)*dt;part.squash+=part.speed*dt;
      if(Math.abs(part.squash)+Math.abs(part.speed)>.01)active=true;else part.squash=part.speed=0;
      place(part);
    }
    // Tops of rocks shift more than their feet, which is what sells the lean.
    rockTops.setAttribute('transform',`translate(${(lean.x*5).toFixed(1)} ${(lean.y*5-6).toFixed(1)})`);
    leanBox.style.transform=lean.x||lean.y?`perspective(900px) rotateX(${(-lean.y*13).toFixed(2)}deg) rotateY(${(lean.x*13).toFixed(2)}deg)`:'';
    if(active||moves||drag)wake();
  }
  function travel(to,{fall=false,land,duration}={}){
    return new Promise(done=>{
      const list=[];parts.forEach((part,index)=>{
        const target=xy(to[index]),cells=(Math.abs(target.x-part.x)+Math.abs(target.y-part.y))/100;
        if(cells>.01)list.push({index,from:{x:part.x,y:part.y},to:target,cells,duration:reduced()?70:duration??112*Math.sqrt(cells),land:land&&(part=>land(part,index,Math.round(cells)))});
      });
      if(!list.length){done();return}
      const mine=moves={list,fall,done,start:0};wake();
      // Browsers can stop drawing frames for a covered window. Finish the move anyway.
      setTimeout(()=>{
        if(moves!==mine)return;
        moves=null;for(const move of list){const part=parts[move.index];part.x=move.to.x;part.y=move.to.y;place(part)}
        done();
      },Math.max(...list.map(move=>move.duration))+900);
    });
  }
  function kick(part,axis,amount){if(reduced())return;part.axis=axis;part.speed+=amount}

  /* ---------- The face ---------- */
  let gaze={x:0,y:0},moodTimer=0;
  const lookAt=(host,x,y)=>host?.querySelectorAll('.pupil').forEach(p=>{const reach=Number(p.dataset.reach)||3;p.setAttribute('transform',`translate(${(x*reach).toFixed(1)} ${(y*reach).toFixed(1)})`)});
  function setMood(next,ms=0){
    if(headAt<0||!parts[headAt])return;
    clearTimeout(moodTimer);mood=next;const face=parts[headAt].inner.querySelector('.face');
    if(face)face.innerHTML=R.face(robot.look,next);lookAt(face,gaze.x,gaze.y);
    if(ms)moodTimer=setTimeout(()=>setMood('calm'),ms);
  }
  // The head looks for the next part it needs, which is also a quiet reminder of the goal.
  function lookForParts(){
    const {bottle,cells}=session,label=E.groups(bottle,cells),want=['body','legs'].map(kind=>bottle.parts.indexOf(kind)).find(i=>label[i]!==label[headAt]);
    if(want===undefined)return;
    const a=xy(cells[headAt]),b=xy(cells[want]),d=Math.hypot(b.x-a.x,b.y-a.y)||1;gaze={x:(b.x-a.x)/d,y:(b.y-a.y)/d};
    lookAt(parts[headAt].inner,gaze.x,gaze.y);
  }
  function blink(){
    setTimeout(blink,2600+Math.random()*2800);
    if(document.hidden||busy||mood!=='calm'||reduced())return;
    if(view==='play'||view==='practice')setMood('blink',130);
  }

  /* ---------- Playing ---------- */
  const place_=cell=>`row ${Math.floor(cell/session.bottle.w)+1} column ${cell%session.bottle.w+1}`;
  const positions=()=>session.bottle.parts.map((part,i)=>`${part} at ${place_(session.cells[i])}`).join(', ');
  function describe(){
    const {bottle}=session,rocks=[...bottle.wall.keys()].filter(cell=>bottle.wall[cell]).map(place_);
    $('bottle').setAttribute('aria-label',`Bottle, ${bottle.h} rows by ${bottle.w} columns. ${positions()}. ${session.joints} of 2 joints made. Rocks at ${rocks.join('; ')}.`);
  }
  function refresh(){
    const practice=view==='practice';
    $('tilts').textContent=practice?'':plural(session.tilts,'tilt');
    const held=document.activeElement;$('back').disabled=$('restart').disabled=!session.tilts;
    if(held?.disabled)$('bottle').focus({preventScroll:true});
    describe();
  }
  function save(){
    if(view==='practice')return;
    Object.assign(session.day,store.setDay(key,session.day));
  }
  function spark(){
    const {bottle,cells}=session;let marks='';
    for(let a=0;a<cells.length;a++)for(let b=0;b<cells.length;b++)if(E.joined(bottle,cells,a,b)&&E.FIT[bottle.parts[a]][1]<E.FIT[bottle.parts[b]][1]&&!spark.old?.has(`${a}${b}`)){
      const p=xy(cells[b]);marks+=`<g transform="translate(${p.x+50} ${p.y})"><g class="spark"><path d="M0-62V-34M0 62V34M-62 0h28M62 0H34M-44-44l19 19M44-44 25-25M-44 44l19-19M44 44 25 25" stroke="#fff" stroke-width="11" stroke-linecap="round"/><circle r="26" fill="none" stroke="#ffc53d" stroke-width="10"/></g></g>`;
    }
    sparks.innerHTML=marks;
  }
  const joinedNow=()=>{const found=new Set(),{bottle,cells}=session;for(let a=0;a<cells.length;a++)for(let b=0;b<cells.length;b++)if(a!==b&&E.joined(bottle,cells,a,b))found.add(`${a}${b}`);return found};
  // Moves made while things are still sliding wait their turn, up to a handful.
  const later=action=>{if(queue.length<6)queue.push(action)},next=()=>queue.shift()?.();
  async function tilt(way){
    if(view!=='play'&&view!=='practice'||session.whole)return;
    if(busy){later(()=>tilt(way));return}
    // The date can change before the clock notices. An untouched bottle is not started late.
    if(view==='play'&&!session.tilts&&D.dayKey()!==today){clock();return}
    clearHint();
    spark.old=joinedNow();
    const [dx,dy]=E.DIRS[way],axis=dx?'x':'y',played=session,step=session.tilt(way);
    if(!step){queue=[];const text='I have lost count of the tilts. Go back a few, or start over.';say(text);announce(text);return}
    if(!step.moved){
      sound.full();lean.vx+=dx*9;lean.vy+=dy*9;wake();
      parts.forEach(part=>kick(part,axis,2));setMood('ouch',260);
      const text=line('full');say(text);announce(`Tilt ${WAY[way]}. Nothing moved.`);next();return;
    }
    busy=true;save();lean.tx=dx;lean.ty=dy;gaze={x:dx,y:dy};
    if(step.distance[headAt])setMood('wide');
    sound.slide(.11*Math.sqrt(Math.max(...step.distance)));
    await travel(step.cells,{fall:true,land(part,index,cells){sound.land(session.bottle.parts[index],cells);kick(part,axis,3+Math.min(4,cells)*1.6);if(index===headAt)setMood(cells>1?'ouch':'calm',cells>1?300:0)}});
    if(session!==played)return;
    lean.tx=lean.ty=0;wake();busy=false;refresh();
    if(step.snaps){
      sound.snap(session.joints);spark();try{navigator.vibrate?.(session.joints>1?[14,50,24]:14)}catch{}
      parts.forEach((part,i)=>{if(session.bottle.parts[i]!=='crab')kick(part,'y',5)});
    }
    if(step.whole){announce('Head, body and legs. The robot is awake.');await meet(step.firstWake);return}
    if(headAt>=0&&mood==='calm')lookForParts();else setTimeout(()=>{if(session===played&&!busy)lookForParts()},320);
    comment(step,way);next();
  }
  function comment(step,way){
    const neck=step.snaps&&E.groups(session.bottle,session.cells)[headAt]===E.groups(session.bottle,session.cells)[session.bottle.parts.indexOf('body')];
    if(view==='practice'){coach();announce(`Tilt ${WAY[way]}. ${step.snaps?'Snap. ':''}${positions()}. ${$('say').textContent}`);return}
    announce(`Tilt ${WAY[way]}. ${step.snaps?(neck?'Head joined to body. ':'Body joined to legs. '):''}${positions()}.`);
    if(step.snaps)say(line(neck?'neck':'hips'));
    else if(session.tilts%4===2)say(session.joints&&Math.random()<.6?line(E.groups(session.bottle,session.cells)[headAt]===headAt&&!isNecked()?'headLeft':'legsLeft'):line('slide'));
  }
  const isNecked=()=>{const label=E.groups(session.bottle,session.cells);return label[headAt]===label[session.bottle.parts.indexOf('body')]};
  async function rewind(change,text){
    if(busy){later(()=>rewind(change,text));return}
    if(!session.tilts){next();return}
    clearHint();change();save();busy=true;sound.back();const played=session;
    await travel(session.cells,{duration:150});if(session!==played)return;
    busy=false;refresh();setMood('calm');lookForParts();if(view==='practice')coach();else say(text);announce(`${text} ${positions()}.`);next();
  }
  const back=()=>rewind(()=>session.back(),line('back')),restart=()=>rewind(()=>session.restart(),line('restart'));
  function clearHint(){document.querySelectorAll('[data-tilt]').forEach(button=>button.classList.remove('hinted'));$('bottle').querySelector('.guide')?.remove()}
  function pointTo(way){document.querySelectorAll('[data-tilt]').forEach(button=>button.classList.toggle('hinted',button.dataset.tilt===way))}
  function nudge(){
    if(busy||session.whole||view!=='play')return;
    clearHint();const way=session.nudge();if(!way)return;
    save();pointTo(way);const [dx,dy]=E.DIRS[way],played=session;lean.tx=dx*.8;lean.ty=dy*.8;gaze={x:dx,y:dy};setMood('calm');wake();
    const text=line('nudge',{way:WAY[way]});say(text);announce(`${text} A shortest route from here starts ${WAY[way]}.`);
    setTimeout(()=>{if(session===played&&!busy&&!drag){lean.tx=lean.ty=0;wake()}},650);
  }

  /* ---------- Practice ---------- */
  function coach(){
    const way=E.solve(session.bottle,session.cells)?.[0];if(!way)return;
    const go=`Swipe ${WAY[way]}, or press ${{L:'←',R:'→',U:'↑',D:'↓'}[way]}`,n=session.tilts,plan='RUR'.startsWith(session.day.route);
    say(n===0?`I am Botle, and I have come apart. ${go} to tilt the bottle.`:!plan?`${session.joints?'One joint done.':'That is all right.'} You cannot get stuck in here. ${go}.`:n===1?`Everything loose slides at once. My body has to stop right under me. ${go}.`:`Click! One piece now. My legs go under me. ${go}.`);
    pointTo(way);const {w,h}=session.bottle,m=LEFT+w*50+(way==='L'||way==='R'?0:50),n_=TOP+h*100-(way==='L'||way==='R'?50:70),turn={R:0,D:90,L:180,U:270}[way];
    const guide=document.createElementNS('http://www.w3.org/2000/svg','g');guide.setAttribute('class',`guide guide-${way}`);
    guide.innerHTML=`<g transform="translate(${m} ${n_}) rotate(${turn}) scale(.8)"><path d="M-70-16H8v-34L74 0 8 50V16h-78Z" fill="#fff" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/></g>`;
    $('bottle').querySelector('.guide')?.remove();$('bottle').querySelector('svg').append(guide);
  }

  /* ---------- Meeting the robot ---------- */
  let meeting=0;
  async function meet(firstWake){
    const id=++meeting,pause=ms=>new Promise(done=>setTimeout(done,reduced()?Math.min(ms,60):ms));
    busy=true;queue=[];clearHint();say('Oh. Oh! That is all of me.');setMood('happy');
    await pause(520);if(id!==meeting)return;
    sound.cork();$('bottle').classList.add('popped');
    await pause(620);if(id!==meeting)return;
    busy=false;newDay();sound.tune(robot.tune);
    if(view==='practice')store.set({met:true});
    showAwake({arriving:true,firstWake});$('robot-name').focus({preventScroll:true});
    window.scrollTo?.(0,0);
  }
  function showAwake({arriving=false}={}){
    const practice=view==='practice'||view==='practised',day=session.day;
    view=practice?'practised':'done';document.body.dataset.view=view;
    $('bottle').hidden=$('talk').hidden=true;$('stand').hidden=$('card').hidden=false;$('share-text').hidden=true;$('share').textContent='Share';
    const tilts=practice?session.tilts:arriving?session.tilts:day.best.length,mood=practice?'happy':S.feeling(tilts,session.par);
    $('stand').innerHTML=`<button type="button" class="${arriving?'arrive hello':'breathing'}${mood==='dizzy'?' woozy':''}" aria-label="${robot.name}. Say hello">${R.standing(robot.look,mood)}</button>`;
    const bot=$('stand').querySelector('button');bot.addEventListener('click',()=>{sound.chirp(robot.tune);bounce(bot)});
    if(arriving)setTimeout(()=>{bot.classList.remove('arrive','hello');bot.classList.add('breathing')},2100);
    $('tilts').textContent=!practice&&key===today?'Done for today':'';$('restart').hidden=$('skip').hidden=true;
    $('robot-name').textContent=robot.name;$('robot-job').hidden=!practice;$('robot-line').textContent=robot.line;
    $('result').hidden=$('share').hidden=practice;$('again').hidden=practice||key!==today;$('onward').hidden=true;$('tomorrow').hidden=true;$('countdown').textContent='';
    if(practice){
      $('robot-place').hidden=false;$('robot-place').textContent='That is the whole game';$('robot-job').textContent='One robot washes up each day, in pieces. Everyone gets the same one.';
      onward('Open today’s bottle',()=>open(today,{focus:true}));return;
    }
    $('bottle-title').textContent=titleOf(key);
    const save_=store.read(),keys=D.weekKeys(D.weekIndex(key)),awake=keys.filter(k=>save_.days[k]?.first).length;
    $('robot-place').hidden=awake<7;$('robot-place').textContent=`${robot.crew}: that is all seven!`;
    const best=day.best.length;
    $('result').textContent=`${plural(tilts,'tilt')} · ${tilts===session.par?'the shortest!':tilts>best?`your best ${best}`:`shortest ${session.par}`}`;
    $('again').textContent='Try again';
    if(key===today){
      $('tomorrow').hidden=false;$('tomorrow-bottle').innerHTML=bottleIcon('wrapped');
    }else if(!save_.days[today]?.first)onward('Open today’s bottle',()=>open(today,{focus:true}));
    else onward(`Back to ${R.robot(today).name}`,()=>open(today,{focus:true}),true);
    drawWeek();clock();
  }
  function onward(text,action,quiet=false){const button=$('onward');button.hidden=false;button.textContent=text;button.className=`big${quiet?' second':''}`;button.onclick=()=>{sound.tap();action()}}
  function bounce(element){element.classList.remove('hop','breathing');void element.offsetWidth;element.classList.add('hop');setTimeout(()=>{element.classList.remove('hop');element.classList.add('breathing')},520)}

  /* ---------- Opening a bottle ---------- */
  function paintSea(sea){document.body.dataset.sea=String(sea);document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(document.body).getPropertyValue('--sea').trim())}
  function begin(code,saved){
    meeting++;busy=false;queue=[];moves=null;drag=null;clearTimeout(moodTimer);Object.assign(lean,{x:0,y:0,vx:0,vy:0,tx:0,ty:0});
    session=S.createSession(code,saved,today);mood='calm';
  }
  function showPlay(next){
    clearHint();view=next;document.body.dataset.view=view;$('bottle').hidden=$('talk').hidden=false;$('stand').hidden=$('card').hidden=true;
    $('skip').hidden=next!=='practice';$('nudge').hidden=next==='practice';$('restart').hidden=next==='practice';
    scene(session.bottle,robot.number>0?robot.number:0,D.rng(D.seedOf(`sand:${robot.key}`)));refresh();wake();setMood('calm');lookForParts();
  }
  const titleOf=day=>`${day===today?'Today':DAYS[D.weekday(day)]}, ${longDate(day,{day:'numeric',month:'long'})}`;
  function showAddress(){try{history.replaceState(null,'',key===today?location.pathname+location.search:`#${key}`)}catch{}}
  function open(day,{focus=false,again=false}={}){
    newDay();
    key=day===today||isAwake(day)?day:today;robot=R.robot(key);const saved=store.read().days[key];
    begin(D.bottleCode(key),saved);
    if(saved?.first&&!session.day.first){store.forget(key);if(key!==today){open(today,{focus});return}}
    paintSea(robot.sea);
    $('bottle-title').textContent=titleOf(key);
    showAddress();
    $('crew').hidden=false;
    if(session.day.first&&!(again&&key===today))showAwake();
    else{
      if(again||session.whole)session.restart();
      showPlay('play');drawWeek();
      say(line(session.tilts?'resume':session.bottle.parts.includes('crab')?'crab':'start'));
    }
    if(again||focus)window.scrollTo?.(0,0);
    if(focus)$(view==='done'?'robot-name':'bottle').focus({preventScroll:true});
  }
  function practise(){
    robot=R.botle;begin(S.PRACTICE);paintSea(0);$('crew').hidden=true;$('bottle-title').textContent='Practice bottle';
    showPlay('practice');coach();
  }

  /* ---------- The week and the shelf ---------- */
  function bottleIcon(kind){
    if(kind==='missed')return'<svg class="drifted" viewBox="0 0 44 30" aria-hidden="true" focusable="false"><path d="M5 11q8.500-9 17 0t17 0M5 24q8.500-9 17 0t17 0" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg>';
    const tint={today:'#ffc53d',wrapped:'#d9b98a'}[kind];
    return `<svg viewBox="0 0 44 60" aria-hidden="true" focusable="false"><path d="M16 9v8c0 6-11 5-11 16v17q0 7 7 7h20q7 0 7-7V33c0-11-11-10-11-16V9Z" fill="${tint}" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><rect x="15" y="3" width="14" height="10" rx="2" fill="#c98f55" stroke="${INK}" stroke-width="3"/>${kind==='wrapped'?`<path d="M6 40h32M22 20v36" stroke="#a9794a" stroke-width="3"/><path d="M22 40c-9-9-12 1 0 0 12 1 9-9 0 0Z" fill="#e9533c" stroke="${INK}" stroke-width="2"/>`:`<path d="M12 48l5-7 5 4 6-8 5 6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`;
  }
  // How each day looks from here. Only `awake` and `today` can be pressed. `open` is a
  // bottle still being finished after the date changed.
  const status=(day,days)=>days[day]?.first?'awake':day===today?'today':day===key&&view==='play'?'open':day>today?'later':day<D.FIRST?'before':'missed';
  const CAPTION={today:'today’s bottle',open:'the bottle you are finishing',missed:'missed',later:'not here yet',before:'before the first bottle'};
  const ICON={today:'today',open:'today',missed:'missed',later:'wrapped',before:'wrapped'};
  function drawWeek(){
    const {days}=store.read(),week=D.weekKeys(D.weekIndex(key)),awake=week.filter(k=>days[k]?.first).length,held=document.activeElement?.dataset?.day;
    $('crew-name').textContent=robot.crew;$('crew-count').textContent=`${awake} of 7 awake`;
    $('week').innerHTML=week.map((day,i)=>{
      const state=status(day,days),who=R.robot(day),name=DAYS[i],here=day===key?' aria-current="true"':'';
      const inside=`${state==='awake'?R.portrait(who.look,'calm'):bottleIcon(ICON[state])}${state==='missed'?'<em>missed</em>':''}<span>${name.slice(0,2)}</span>`;
      if(state==='awake'||state==='today')return `<li><button type="button" data-day="${day}" class="slot is-${state}" aria-label="${name}: ${state==='awake'?`${who.name}, awake`:CAPTION.today}"${here}>${inside}</button></li>`;
      return `<li><span role="img" class="slot is-${state}" aria-label="${name}: ${CAPTION[state]}"${here}>${inside}</span></li>`;
    }).join('');
    $('week').querySelectorAll('button').forEach(button=>{button.addEventListener('click',()=>{sound.tap();open(button.dataset.day,{focus:true})});if(button.dataset.day===held)button.focus()});
    $('shelf-count').textContent=S.stats(days,today).awake;
  }
  let hostLine=0;
  function hostSays(){$('host-line').textContent=C.BOTLE_LINES[hostLine++%C.BOTLE_LINES.length]}
  function drawShelf(){
    const {days}=store.read(),{awake,run}=S.stats(days,today),thisWeek=D.weekIndex(today);
    // This week, and every week with somebody in it. Empty weeks are not worth pointing out.
    const weeks=[...new Set([thisWeek,...Object.keys(days).filter(k=>days[k].first).map(D.weekIndex)])].sort((a,b)=>b-a);
    $('host').innerHTML=R.standing(R.botle.look,'happy');hostSays();
    $('shelf-stats').textContent=`${plural(awake,'robot')} awake.${run>1?` ${run} days in a row.`:''}`;
    let html='';
    for(const week of weeks){
      const keys=D.weekKeys(week),crew=R.robot(keys[0]).crew,count=keys.filter(k=>days[k]?.first).length;
      html+=`<section class="crew-card${count===7?' complete':''}" aria-label="${crew}"><h3>${crew}</h3><p>${longDate(keys[0],{day:'numeric',month:'short'})} to ${longDate(keys[6],{day:'numeric',month:'short'})} · ${count===7?'the whole crew!':`${count} of 7 awake`}</p><div class="crew-row">${keys.map((day,i)=>{
        const state=status(day,days),who=R.robot(day),short=DAYS[i].slice(0,2);
        if(state==='awake')return `<button type="button" class="spot breathing" data-shelf="${day}" aria-label="${who.name}, ${who.job}">${R.standing(who.look,count===7?'happy':'calm')}<span class="who">${who.name}</span><span class="when">${short}</span></button>`;
        if(state==='today')return `<button type="button" class="spot shut" data-shelf="${day}" aria-label="${DAYS[i]}: ${CAPTION.today}">${bottleIcon('today')}${short}</button>`;
        return `<span role="img" class="spot shut" aria-label="${DAYS[i]}: ${CAPTION[state]}">${bottleIcon(ICON[state])}${state==='missed'?'<em>missed</em>':''}${short}</span>`;
      }).join('')}</div><div class="crew-talk" aria-live="polite">${count===7?'Seven for seven. They have asked for a group photo, and this is it.':count?'Tap anybody.':'Nobody is up yet.'}</div></section>`;
    }
    $('shelf-crews').innerHTML=html;
    $('shelf-crews').querySelectorAll('[data-shelf]').forEach(button=>button.addEventListener('click',()=>{
      const day=button.dataset.shelf,who=R.robot(day),talk=button.closest('.crew-card').querySelector('.crew-talk'),entry=store.read().days[day];
      const go=text=>{const visit=document.createElement('button');visit.type='button';visit.textContent=text;visit.addEventListener('click',()=>{$('shelf').close();open(day,{focus:true})});talk.append(document.createElement('br'),visit)};
      if(entry?.first){talk.textContent=`${who.name}, ${who.job}: “${who.line}” ${plural(entry.best.length,'tilt')}.`;sound.chirp(who.tune);bounce(button);go(`Visit ${who.name}`)}
      else{talk.textContent=`Somebody is still in this one.`;sound.tap();go('Open today’s bottle')}
    }));
  }

  /* ---------- Sharing and time ---------- */
  async function share(){
    const text=S.shareText(robot,session,location.protocol==='file:'?'':`${location.origin}${location.pathname}`),shared=session,button=$('share');
    const still=()=>session===shared&&view==='done';
    sound.tap();
    try{
      if(navigator.share&&matchMedia('(pointer: coarse)').matches){await navigator.share({text});return}
    }catch(error){if(error?.name==='AbortError')return}
    try{
      await navigator.clipboard.writeText(text);if(!still())return;
      button.textContent='Copied!';announce('Result copied.');setTimeout(()=>{if(still())button.textContent='Share'},2000);
    }catch{
      if(!still())return;
      const box=$('share-text');box.hidden=false;box.value=text;box.focus();box.select();announce('Copying is blocked here. Your result is selected.');
    }
  }
  function clock(){
    const before=today;
    if(newDay()){
      if(view==='done'){if(key===before){const held=document.activeElement;open(today,{focus:!!(held?.closest?.('#card')||held?.closest?.('#stand'))});announce(`A new day. ${$('bottle-title').textContent}.`)}else showAwake();return}
      if(view==='play'&&!session.whole){
        // Never take a half-solved bottle out of someone's hands. An untouched one can go.
        if(!session.tilts){open(today);return}
        drawWeek();$('bottle-title').textContent=titleOf(key);
        const text='The date has changed. We can still finish this one.';say(text);announce(text);
      }
    }
    if(view==='done'&&key===today){
      const minutes=Math.ceil(D.untilTomorrow()/60000);
      $('countdown').textContent=`${R.robot(D.keyAt(D.dayIndex(today)+1)).name} arrives in ${Math.floor(minutes/60)}h ${String(minutes%60).padStart(2,'0')}m`;
    }
  }

  /* ---------- Input ---------- */
  const bottle=$('bottle');
  bottle.addEventListener('pointerdown',event=>{
    if(event.button>0||view!=='play'&&view!=='practice')return;
    // A second finger is a pinch, not a tilt.
    if(event.isPrimary===false){drag=null;lean.tx=lean.ty=0;wake();return}
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,dx:0,dy:0};try{bottle.setPointerCapture(event.pointerId)}catch{}
  });
  bottle.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    drag.dx=event.clientX-drag.x;drag.dy=event.clientY-drag.y;if(busy)return;
    const flat=Math.abs(drag.dx)>Math.abs(drag.dy),pull=v=>Math.max(-1,Math.min(1,v/70));
    lean.tx=pull(drag.dx)*(flat?1:.25);lean.ty=pull(drag.dy)*(flat?.25:1);
    if(Math.hypot(drag.dx,drag.dy)>8){const d=Math.hypot(drag.dx,drag.dy);gaze={x:drag.dx/d,y:drag.dy/d};lookAt(parts[headAt]?.inner,gaze.x,gaze.y)}
    wake();
  });
  const release=event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const {dx,dy}=drag,far=Math.max(Math.abs(dx),Math.abs(dy));drag=null;if(!busy){lean.tx=lean.ty=0;wake()}
    if(event.type==='pointercancel')return;
    if(far>=22)tilt(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'));
    else if(far<8&&!busy&&view==='play'&&event.target?.closest?.('.part')){
      const index=parts.findIndex(part=>part.element===event.target.closest('.part'));
      if(index<0)return;kick(parts[index],'y',7);wake();
      if(index===headAt){setMood('happy',700);sound.chirp(robot.tune);say(line('poke'))}else sound.land(session.bottle.parts[index],1);
    }
  };
  bottle.addEventListener('pointerup',release);bottle.addEventListener('pointercancel',release);
  document.addEventListener('pointermove',event=>{
    if(view!=='done'&&view!=='practised'||event.pointerType==='touch')return;
    const box=$('stand').getBoundingClientRect(),x=event.clientX-(box.left+box.width/2),y=event.clientY-(box.top+box.height*.2),d=Math.max(80,Math.hypot(x,y));lookAt($('stand'),x/d,y/d);
  });
  document.querySelectorAll('[data-tilt]').forEach(button=>button.addEventListener('click',()=>tilt(button.dataset.tilt)));
  $('back').addEventListener('click',back);$('restart').addEventListener('click',restart);$('nudge').addEventListener('click',nudge);
  $('skip').addEventListener('click',()=>{store.set({met:true});open(today,{focus:true})});
  $('share').addEventListener('click',share);$('again').addEventListener('click',()=>{sound.tap();open(key,{again:true,focus:true})});
  $('home').addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();sound.tap();if(view==='practice'){if(store.read().met)open(today);return}if(key!==today||view==='practised')open(today)});
  const SWIPES={arrowleft:'L',arrowright:'R',arrowup:'U',arrowdown:'D',a:'L',d:'R',w:'U',s:'D'};
  document.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||$('help').open||$('shelf').open||view!=='play'&&view!=='practice')return;
    const pressed=String(event.key).toLowerCase(),way=SWIPES[pressed];
    if(way){event.preventDefault();if(event.repeat)return;const button=document.querySelector(`[data-tilt="${way}"]`);button?.classList.add('pressed');setTimeout(()=>button?.classList.remove('pressed'),110);tilt(way)}
    else if(pressed==='z'||pressed==='backspace'){event.preventDefault();back()}
    else if(pressed==='r'&&view==='play')restart();else if(pressed==='n')nudge();
  });
  function drawSound(on){$('sound').setAttribute('aria-pressed',String(on));sound.set(on)}
  $('sound').addEventListener('click',()=>{const on=!store.read().sound;store.set({sound:on});drawSound(on);sound.tap()});
  $('help-button').addEventListener('click',()=>{sound.tap();$('help').showModal()});
  $('shelf-button').addEventListener('click',()=>{sound.tap();drawShelf();$('shelf').showModal()});
  $('host').addEventListener('click',()=>{sound.chirp(R.botle.tune);bounce($('host'));hostSays()});
  $('practice').addEventListener('click',()=>{$('help').close();practise()});
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  for(const id of ['help','shelf'])$(id).addEventListener('click',event=>{if(event.target===$(id)){const r=$(id).getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$(id).close()}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)clock()});
  // Another tab may have woken someone.
  window.addEventListener('storage',()=>{if(view==='play'||view==='done')drawWeek()});
  // A link can lead to a robot you have met. Anything else leads to today.
  const asked=()=>{const day=location.hash.slice(1);return D.isKey(day)&&isAwake(day)?day:today};
  window.addEventListener('hashchange',()=>{clock();const day=asked();if(day===key)showAddress();else open(day)});

  /* ---------- Begin ---------- */
  const mini=(content,view='0 0 200 200')=>`<svg viewBox="${view}" aria-hidden="true">${content}</svg>`,look=R.botle.look,at=(x,y,art,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
  const arrow=(x,y,turn=0)=>`<path transform="translate(${x} ${y}) rotate(${turn})" d="M-26 0h48M8-15 24 0 8 15" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
  $('help-tilt').innerHTML=mini(at(6,0,R.part('legs',look))+arrow(140,30)+arrow(140,76),'0 -4 176 112');
  $('help-snap').innerHTML=mini(at(52,0,R.part('head',look,'happy'))+at(52,100,R.part('body',look))+`<path d="M22 72 6 60M20 100H0M22 128 6 140M182 72l16-12M184 100h20M182 128l16 12" stroke="#e9533c" stroke-width="9" stroke-linecap="round"/>`);
  $('rule-picture').innerHTML=$('help-wake').innerHTML=R.standing(look,'happy');
  const saved=store.read();drawSound(saved.sound);
  if(saved.met||Object.keys(saved.days).length)open(asked());else{open(today);practise()}
  drawWeek();clock();setInterval(clock,15000);setTimeout(blink,2000);
})();
