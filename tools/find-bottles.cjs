// Offline search for good bottles: node tools/find-bottles.cjs <weekday 0-6> <count> <seconds> [seed]
// Prints one JSON line per bottle. Random boards find a start; small changes then improve it.
const E=require('../dist/engine.js'),{survey,wander}=require('./survey.cjs'),PLAN=require('./week-plan.cjs');
const [,,weekday,count,seconds,seed='1']=process.argv,plan=PLAN[weekday],size=plan.w*plan.h;
let state=Number(seed)*7919+Number(weekday)*104729+1;
const random=()=>{state|=0;state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=n=>Math.floor(random()*n);
const encode=(walls,cells)=>`${plan.w}x${plan.h}:${walls.slice().sort((a,b)=>a-b).join('.')}:${[...plan.parts].map((p,i)=>p+cells[i]).join('')}`;
function connected(walls){
  const open=new Set([...Array(size).keys()].filter(c=>!walls.includes(c))),stack=[[...open][0]],seen=new Set(stack);
  while(stack.length){const c=stack.pop(),x=c%plan.w;for(const n of [x>0&&c-1,x<plan.w-1&&c+1,c-plan.w,c+plan.w])if(n!==false&&open.has(n)&&!seen.has(n)){seen.add(n);stack.push(n)}}
  return seen.size===open.size;
}
function judge(board){
  if(!connected(board.walls))return null;
  const code=encode(board.walls,board.cells),bottle=E.parse(code);
  if(E.joints(bottle,bottle.start))return null;
  const s=survey(bottle,{cap:4000,min:plan.min,max:plan.max});
  if(!s||s.par<0||s.stuck)return null;                   // solvable from everywhere, always
  const steps=E.replay(bottle,E.solve(bottle)).steps,first=steps.findIndex(step=>step.snaps)+1;
  if(first<2||first>s.par-1)return null;                 // two separate snaps, neither on the opening tilt
  return{code,par:s.par,routes:s.routes,states:s.states,wander:wander(s,random,30,400),first};
}
const score=j=>-Math.abs(j.wander-plan.wander)-12*(j.routes-1);
const fresh=()=>{const c=[...Array(size).keys()];for(let i=c.length-1;i>0;i--){const j=pick(i+1);[c[i],c[j]]=[c[j],c[i]]}return{walls:c.slice(0,plan.walls),cells:c.slice(plan.walls,plan.walls+plan.parts.length)}};
const nudge=board=>{
  const walls=board.walls.slice(),cells=board.cells.slice(),used=new Set([...walls,...cells]);let spot;do spot=pick(size);while(used.has(spot));
  const k=pick(walls.length+cells.length);if(k<walls.length)walls[k]=spot;else cells[k-walls.length]=spot;return{walls,cells};
};
const end=Date.now()+seconds*1000,slice=seconds*1000/count,seen=new Set();
for(let n=0;n<count;n++){
  const until=Math.min(end,Date.now()+slice);let best=null,board=null;
  while(Date.now()<until||(!best&&Date.now()<end+20000)){
    const candidate=best&&random()<.85?nudge(board):fresh(),j=judge(candidate);
    if(j&&!seen.has(j.code)&&(!best||score(j)>score(best))){best=j;board=candidate}
  }
  if(best){seen.add(best.code);console.log(JSON.stringify(best))}
}
