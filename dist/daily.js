/* Which bottle and which crew belong to a calendar date. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const DAY=86400000,FIRST='2026-12-28'; // Bottle No. 1, a Monday.
  // The player's own calendar date. This and untilTomorrow are the only places that
  // look at a time zone. Everything else is arithmetic on plain dates, so a date means
  // the same bottle everywhere.
  const dayKey=(date=new Date())=>`${String(date.getFullYear()).padStart(4,'0')}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  // Milliseconds to the next local midnight, on days of 23, 24 or 25 hours.
  const untilTomorrow=(date=new Date())=>new Date(date.getFullYear(),date.getMonth(),date.getDate()+1).getTime()-date.getTime();
  const plainKey=time=>new Date(time).toISOString().slice(0,10);
  const isKey=key=>typeof key==='string'&&/^\d{4}-\d\d-\d\d$/.test(key)&&!Number.isNaN(Date.parse(key))&&plainKey(Date.parse(key))===key;
  // Days since the first bottle. Negative before it, which still works everywhere below.
  const dayIndex=key=>Math.round((Date.parse(key)-Date.parse(FIRST))/DAY);
  const keyAt=index=>plainKey(Date.parse(FIRST)+index*DAY);
  const mod=(n,size)=>((n%size)+size)%size;
  const weekday=key=>mod(dayIndex(key),7); // 0 is Monday
  const weekIndex=key=>Math.floor(dayIndex(key)/7);
  const weekKeys=week=>Array.from({length:7},(_,i)=>keyAt(week*7+i));
  // Swapping left and right keeps a bottle fair: robots assemble top to bottom.
  function mirror(code){
    const [size,walls,parts]=code.split(':'),w=Number(size[0]);
    const flip=cell=>Number(cell)-Number(cell)%w+w-1-Number(cell)%w;
    return[size,walls?walls.split('.').map(flip).sort((a,b)=>a-b).join('.'):'',parts.replace(/\d+/g,flip)].join(':');
  }
  function bottleCode(key,bank=node?require('./bottles.js'):root.BotleBottles){
    const list=bank[weekday(key)],week=weekIndex(key),code=list[mod(week,list.length)];
    return mod(Math.floor(week/list.length),2)?mirror(code):code;
  }
  function seedOf(text){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
  function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function shuffled(count,random){const list=Array.from({length:count},(_,i)=>i);for(let i=count-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
  const api={FIRST,dayKey,untilTomorrow,isKey,dayIndex,keyAt,mod,weekday,weekIndex,weekKeys,mirror,bottleCode,seedOf,rng,shuffled};
  if(node)module.exports=api;else root.BotleDaily=api;
})(typeof globalThis!=='undefined'?globalThis:this);
