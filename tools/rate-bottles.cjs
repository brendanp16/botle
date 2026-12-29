// How hard is each weekday for someone thinking two tilts ahead, who takes any join
// they can see and avoids positions they remember? node tools/rate-bottles.cjs <weekday 0-6>
const E=require('../dist/engine.js'),BOTTLES=require('../dist/bottles.js'),PLAN=require('./week-plan.cjs');
const day=Number(process.argv[2]??0),medians=[];
const options=(bottle,cells)=>E.KEYS.map(key=>E.tilt(bottle,cells,key).cells).filter(next=>next.join()!==cells.join());
function promise(bottle,cells,depth){
  const joints=E.joints(bottle,cells);let best=joints*10;
  if(depth&&joints<2)for(const next of options(bottle,cells))best=Math.max(best,promise(bottle,next,depth-1)-1);
  return best;
}
for(const code of BOTTLES[day]){
  const bottle=E.parse(code),runs=[];
  for(let k=0;k<7;k++){
    let cells=bottle.start,tilts=0;const memory=new Map();
    while(!E.isWhole(bottle,cells)&&tilts<300){
      let best=-Infinity,pick;
      for(const next of options(bottle,cells)){const value=promise(bottle,next,1)-4*(memory.get(next.join())??0)+Math.random();if(value>best){best=value;pick=next}}
      cells=pick;memory.set(cells.join(),(memory.get(cells.join())??0)+1);tilts++;
    }
    runs.push(tilts);
  }
  medians.push(runs.sort((a,b)=>a-b)[3]);
}
medians.sort((a,b)=>a-b);
console.log(`${PLAN[day].day}: typical ${medians[28]} tilts (easiest tenth ${medians[5]}, hardest tenth ${medians[50]})`);
