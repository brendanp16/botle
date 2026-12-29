/* Bottle rules: tilt, slide, snap. Pure functions with no DOM and no dates. */
(function(root){
  'use strict';
  // Tilt directions. Cells are numbered left to right, top to bottom.
  const DIRS={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1]};
  const KEYS=['L','R','U','D'];
  // Where each part belongs in a finished robot. A stowaway crab belongs nowhere.
  const FIT={head:[0,0],body:[0,1],legs:[0,2],crab:null};
  const LETTER={h:'head',b:'body',l:'legs',c:'crab'};

  // "WxH:walls:parts", e.g. "5x5:3.7.12:h0b9l21c4". Easy to read, diff and test.
  function parse(code){
    const match=/^(\d)x(\d):([\d.]*):((?:[hblc]\d+)+)$/.exec(code);
    if(!match)throw new Error('Bad bottle code');
    const w=Number(match[1]),h=Number(match[2]),wall=new Uint8Array(w*h);
    if(match[3])for(const cell of match[3].split('.'))wall[Number(cell)]=1;
    const parts=[],start=[];
    for(const [,letter,cell] of match[4].matchAll(/([hblc])(\d+)/g)){parts.push(LETTER[letter]);start.push(Number(cell))}
    return{w,h,wall,parts,start};
  }
  // Two parts are joined when they rest exactly as they sit in the finished robot.
  function joined(bottle,cells,a,b){
    const p=FIT[bottle.parts[a]],q=FIT[bottle.parts[b]];
    if(!p||!q)return false;
    const dx=q[0]-p[0],dy=q[1]-p[1],w=bottle.w;
    if(Math.abs(dx)+Math.abs(dy)!==1)return false;
    return cells[b]%w-cells[a]%w===dx&&Math.floor(cells[b]/w)-Math.floor(cells[a]/w)===dy;
  }
  // One label per part; parts sharing a label move as a single piece.
  function groups(bottle,cells){
    const label=cells.map((_,i)=>i);
    for(let a=0;a<cells.length;a++)for(let b=a+1;b<cells.length;b++)if(joined(bottle,cells,a,b)){
      const from=label[b],to=label[a];for(let i=0;i<label.length;i++)if(label[i]===from)label[i]=to;
    }
    return label;
  }
  function joints(bottle,cells){
    let count=0;for(let a=0;a<cells.length;a++)for(let b=a+1;b<cells.length;b++)if(joined(bottle,cells,a,b))count++;return count;
  }
  const isWhole=(bottle,cells)=>joints(bottle,cells)===bottle.parts.filter(part=>FIT[part]).length-1;
  // Everything loose slides at once, one cell at a time, until nothing can move.
  // A stopped piece never restarts, so each part has one distance to animate.
  function tilt(bottle,cells,key){
    const [dx,dy]=DIRS[key],{w,h,wall}=bottle,count=cells.length,label=groups(bottle,cells),next=cells.slice(),distance=new Array(count).fill(0),stopped=new Array(count).fill(false);
    for(;;){
      for(let changed=true;changed;){
        changed=false;
        for(let i=0;i<count;i++){
          if(stopped[label[i]])continue;
          const x=next[i]%w+dx,y=Math.floor(next[i]/w)+dy;
          let block=x<0||x>=w||y<0||y>=h||wall[y*w+x]===1;
          if(!block){const other=next.indexOf(y*w+x);block=other>=0&&label[other]!==label[i]&&stopped[label[other]]}
          if(block){stopped[label[i]]=true;changed=true}
        }
      }
      let moved=false;
      for(let i=0;i<count;i++)if(!stopped[label[i]]){next[i]+=dy*w+dx;distance[i]++;moved=true}
      if(!moved)return{cells:next,distance};
    }
  }
  // Breadth-first search, so the first finished state found is a shortest route.
  function solve(bottle,from=bottle.start){
    if(isWhole(bottle,from))return'';
    const queue=[{cells:from,previous:-1,key:''}],seen=new Set([from.join()]);
    for(let i=0;i<queue.length;i++)for(const key of KEYS){
      const cells=tilt(bottle,queue[i].cells,key).cells,id=cells.join();
      if(seen.has(id))continue;seen.add(id);queue.push({cells,previous:i,key});
      if(isWhole(bottle,cells)){let route='',at=queue.length-1;while(queue[at].previous>=0){route=queue[at].key+route;at=queue[at].previous}return route}
    }
    return null;
  }
  // Replays a route. Returns null for tilts that do nothing or go past the finish.
  function replay(bottle,route){
    let cells=bottle.start;const steps=[];
    for(const key of route){
      if(!Object.hasOwn(DIRS,key)||isWhole(bottle,cells))return null;
      const before=joints(bottle,cells),result=tilt(bottle,cells,key);
      if(result.distance.every(d=>d===0))return null;
      cells=result.cells;steps.push({key,snaps:joints(bottle,cells)-before});
    }
    return{cells,steps,whole:isWhole(bottle,cells)};
  }
  const api={DIRS,KEYS,FIT,parse,joined,groups,joints,isWhole,tilt,solve,replay};
  if(typeof module!=='undefined')module.exports=api;else root.BotleEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
