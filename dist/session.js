/* Saved progress and one play-through of a bottle. No DOM. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const E=node?require('./engine.js'):root.BotleEngine,D=node?require('./daily.js'):root.BotleDaily;
  const KEY='botle:v2',PRACTICE='4x4:6.12:h2b10l9',LONGEST=2000;
  const isRoute=value=>typeof value==='string'&&value.length<=LONGEST&&/^[LRUD]*$/.test(value);
  const count=value=>Number.isSafeInteger(value)&&value>=0?Math.min(value,9999):0;
  const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);

  // Progress is optional: keep a copy in memory if storage is blocked or full.
  function createStorage(getBackend){
    const memory=new Map(),pending=new Set();
    return{
      get(key){
        let raw=memory.get(key)??null;
        if(!pending.has(key))try{const stored=getBackend().getItem(key);if(stored!==null){raw=stored;memory.set(key,stored)}}catch{}
        try{return raw===null?null:JSON.parse(raw)}catch{return null}
      },
      set(key,value){
        const raw=JSON.stringify(value);memory.set(key,raw);
        try{getBackend().setItem(key,raw);pending.delete(key)}catch{pending.add(key)}
      }
    };
  }
  function cleanDay(value){
    if(!plain(value))return null;
    const day={route:isRoute(value.route)?value.route:'',nudges:count(value.nudges),first:null,best:null};
    if(plain(value.first)&&isRoute(value.first.route)&&value.first.route.length>1&&D.isKey(value.first.on)){
      day.first={route:value.first.route,nudges:count(value.first.nudges),on:value.first.on};
      const best=value.best;day.best=isRoute(best)&&best.length>1&&best.length<=day.first.route.length?best:day.first.route;
    }
    return day;
  }
  function clean(value){
    const save={met:false,sound:true,days:{}};
    if(!plain(value))return save;
    save.met=value.met===true;save.sound=value.sound!==false;
    if(plain(value.days))for(const [key,raw] of Object.entries(value.days)){const day=D.isKey(key)&&cleanDay(raw);if(day)save.days[key]=day}
    return save;
  }
  function createStore(getBackend){
    const storage=createStorage(getBackend);
    const read=()=>clean(storage.get(KEY));
    return{
      read,
      set(change){storage.set(KEY,{...read(),...change})},
      // Re-read first, so a second tab can never undo a wake-up or lose a better route.
      setDay(key,day){
        const save=read(),old=save.days[key],next={...day};
        if(old?.first){next.first=old.first;next.best=[old.best,day.best].filter(Boolean).sort((a,b)=>a.length-b.length)[0]}
        save.days[key]=next;storage.set(KEY,save);return next;
      },
      forget(key){const save=read();delete save.days[key];storage.set(KEY,save)}
    };
  }

  function createSession(code,saved,today){
    const bottle=E.parse(code),par=E.solve(bottle).length;
    const finished=route=>{const run=isRoute(route)?E.replay(bottle,route):null;return run?.whole?run:null};
    const day={route:'',nudges:0,first:null,best:null,...saved};
    // Trust nothing that does not replay on this bottle.
    if(day.first&&!finished(day.first.route)){day.first=null;day.best=null}
    if(day.first&&!finished(day.best))day.best=day.first.route;
    if(!E.replay(bottle,day.route))day.route='';
    let past=[bottle.start],hinted=null;for(const key of day.route)past.push(E.tilt(bottle,past.at(-1),key).cells);
    return{
      bottle,par,day,
      get cells(){return past.at(-1)},
      get tilts(){return day.route.length},
      get whole(){return E.isWhole(bottle,past.at(-1))},
      get joints(){return E.joints(bottle,past.at(-1))},
      tilt(key){
        if(this.whole||day.route.length>=LONGEST)return null;
        const from=past.at(-1),result=E.tilt(bottle,from,key),before=E.joints(bottle,from);
        if(result.distance.every(d=>d===0))return{moved:false};
        past.push(result.cells);day.route+=key;
        const whole=this.whole;let firstWake=false;
        if(whole){
          if(!day.first){day.first={route:day.route,nudges:day.nudges,on:today};day.best=day.route;firstWake=true}
          else if(day.route.length<day.best.length)day.best=day.route;
        }
        return{moved:true,from,cells:result.cells,distance:result.distance,snaps:E.joints(bottle,result.cells)-before,whole,firstWake};
      },
      back(){if(!day.route)return false;past.pop();day.route=day.route.slice(0,-1);return true},
      restart(){day.route='';past=[bottle.start]},
      // Asking again from the same spot shows the same hint, so it counts once.
      nudge(){const route=E.solve(bottle,past.at(-1));if(!route)return null;if(hinted!==day.route){day.nudges++;hinted=day.route}return route[0]}
    };
  }
  // How the trip felt from the inside. It shows on the robot's face.
  const feeling=(tilts,par)=>tilts<=par+3?'happy':tilts<=par+9?'calm':'dizzy';
  // The rhythm of the route: when things joined, never which way it went.
  function rhythm(bottle,route){
    const run=E.replay(bottle,route);if(!run)return'';
    const marks=run.steps.map((step,i)=>i===run.steps.length-1?'💡':step.snaps?'🔩':'🌊');
    const shown=marks.length>40?[...marks.slice(0,30),'…',...marks.slice(-9)]:marks,rows=[];
    for(let i=0;i<shown.length;i+=10)rows.push(shown.slice(i,i+10).join(''));
    return rows.join('\n');
  }
  function shareText(robot,session,link=''){
    const {first,best}=session.day,{par}=session,plural=n=>`${n} tilt${n===1?'':'s'}`;
    let result=first.route.length===par?`${plural(par)}, the shortest there is`:`${plural(first.route.length)} · shortest is ${par}`;
    if(first.nudges)result+=` · ${first.nudges} nudge${first.nudges===1?'':'s'}`;
    if(best.length<first.route.length)result+=`\nthen ${best.length} on another go`;
    return `botle ${robot.number} · ${robot.name}, ${robot.job}\n${rhythm(session.bottle,first.route)}\n${result}${link?`\n${link}`:''}`;
  }
  // `run` counts days in a row on which that day's own robot was woken.
  function stats(days,today){
    const awake=Object.keys(days).filter(key=>days[key].first),onTime=new Set(awake.filter(key=>days[key].first.on===key));
    let at=D.dayIndex(today),run=0;if(!onTime.has(today))at--;
    // Travelling west can put today behind a robot that is already awake.
    while(onTime.has(D.keyAt(at+1)))at++;
    while(onTime.has(D.keyAt(at))){run++;at--}
    return{awake:awake.length,run};
  }
  const api={KEY,PRACTICE,createStorage,createStore,clean,createSession,feeling,rhythm,shareText,stats};
  if(node)module.exports=api;else root.BotleSession=api;
})(typeof globalThis!=='undefined'?globalThis:this);
