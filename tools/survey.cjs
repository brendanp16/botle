// Explores one bottle completely. Used offline to choose good bottles, and by the tests.
const E=require('../dist/engine.js');
// With min/max it gives up as soon as the shortest route falls outside that band.
function survey(bottle,{cap=20000,min=0,max=99}={}){
  const index=new Map([[bottle.start.join(),0]]),states=[bottle.start],depth=[0],next=[],whole=[E.isWhole(bottle,bottle.start)];
  let found=false;
  for(let i=0;i<states.length;i++){
    if(whole[i]){if(!found&&depth[i]<min)return null;found=true;next.push(null);continue}
    if(!found&&depth[i]>=max)return null;
    const edges=[];
    for(const key of E.KEYS){
      const cells=E.tilt(bottle,states[i],key).cells,id=cells.join();let j=index.get(id);
      if(j===undefined){j=states.length;if(j>cap)return null;index.set(id,j);states.push(cells);depth.push(depth[i]+1);whole.push(E.isWhole(bottle,cells))}
      edges.push(j);
    }
    next.push(edges);
  }
  const n=states.length,reverse=Array.from({length:n},()=>[]);
  next.forEach((edges,i)=>edges&&edges.forEach(j=>{if(j!==i)reverse[j].push(i)}));
  const toGo=new Array(n).fill(-1),queue=[];whole.forEach((w,i)=>{if(w){toGo[i]=0;queue.push(i)}});
  for(let q=0;q<queue.length;q++)for(const i of reverse[queue[q]])if(toGo[i]<0){toGo[i]=toGo[queue[q]]+1;queue.push(i)}
  const stuck=toGo.filter(d=>d<0).length;
  // Count shortest routes from the start.
  const ways=new Array(n).fill(0);ways[0]=1;let routes=0;
  for(let i=0;i<n;i++){if(whole[i]){if(depth[i]===toGo[0])routes+=ways[i];continue}
    for(const j of new Set(next[i]))if(j!==i&&depth[j]===depth[i]+1&&toGo[j]===toGo[i]-1)ways[j]+=ways[i]}
  return{par:toGo[0],states:n,stuck,routes,next,whole,toGo};
}
// How long aimless tilting takes: a high number means the puzzle needs thought.
function wander(s,random,walks=60,limit=600){
  const lengths=[];
  for(let k=0;k<walks;k++){let at=0,steps=0;while(!s.whole[at]&&steps<limit){const j=s.next[at][Math.floor(random()*4)];if(j===at)continue;at=j;steps++}lengths.push(steps)}
  lengths.sort((a,b)=>a-b);return lengths[walks>>1];
}
module.exports={survey,wander};
