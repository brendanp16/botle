/* Deterministic daily boards and an orientation-aware shortest-path solver. */
(function(root){
  'use strict';
  const SIZE=5, LIMIT=24, DELTAS=[[0,-1],[1,0],[0,1],[-1,0]];
  const LEVELS={
    easy:{label:'Easy',size:4,walls:3,min:7,max:9,limit:16},
    medium:{label:'Medium',size:5,walls:6,min:12,max:16,limit:24},
    hard:{label:'Hard',size:6,walls:11,min:19,max:24,limit:32}
  };
  function dayKey(date=new Date()){return date.toISOString().slice(0,10)}
  function seedOf(key){let h=2166136261;for(const c of key){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
  function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function move(state,command,walls,size=SIZE){
    let {x,y,dir}=state;
    if(command==='L')dir=(dir+3)%4;
    else if(command==='R')dir=(dir+1)%4;
    else if(command==='F'){
      x+=DELTAS[dir][0];y+=DELTAS[dir][1];
      if(x<0||x>=size||y<0||y>=size)return{...state,error:'edge'};
      if(walls.includes(y*size+x))return{...state,error:'wall'};
    }else throw new Error('Unknown command');
    return{x,y,dir};
  }
  function solve(walls,size=SIZE){
    const start={x:0,y:size-1,dir:1},queue=[{state:start,route:[]}],seen=new Set([`0,${size-1},1`]);
    for(let i=0;i<queue.length;i++){
      const {state,route}=queue[i];if(state.x===size-1&&state.y===0)return route;
      for(const command of ['F','L','R']){
        const next=move(state,command,walls,size),key=[next.x,next.y,next.dir].join(',');
        if(next.error||seen.has(key))continue;seen.add(key);queue.push({state:next,route:[...route,command]});
      }
    }return null;
  }
  function makePuzzle(key,difficulty='medium'){
    if(!Object.hasOwn(LEVELS,difficulty))throw new Error('Unknown difficulty');
    const config=LEVELS[difficulty],{size,limit}=config;
    // Preserve the original daily boards as Medium, including saved routes.
    const random=rng(seedOf(difficulty==='medium'?key:`${key}:${difficulty}`));
    for(let attempt=0;attempt<2000;attempt++){
      const cells=Array.from({length:size*size},(_,i)=>i).filter(i=>i!==size*(size-1)&&i!==size-1);
      for(let i=cells.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}
      const walls=cells.slice(0,config.walls),solution=solve(walls,size);
      if(solution&&solution.length>=config.min&&solution.length<=config.max)return{key,difficulty,size,limit,walls,solution};
    }
    const fallbacks={easy:[10,13,1],medium:[18,6,17,22,2,13],hard:[25,35,19,11,21,10,22,2,1,14,12]};
    const walls=fallbacks[difficulty];return{key,difficulty,size,limit,walls,solution:solve(walls,size)};
  }
  const api={SIZE,LIMIT,LEVELS,dayKey,move,solve,makePuzzle};
  if(typeof module!=='undefined')module.exports=api;else root.BotPuzzle=api;
})(typeof globalThis!=='undefined'?globalThis:this);
