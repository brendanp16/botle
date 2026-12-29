// Combines search output into dist/bottles.js: node tools/pack-bottles.cjs <weekday>:<file> ...
// Drops repeats, including mirror images, and keeps the same number for every weekday.
const fs=require('node:fs'),path=require('node:path'),PLAN=require('./week-plan.cjs'),E=require('../dist/engine.js'),{mirror}=require('../dist/daily.js');
// The same bottle is used again mirrored, and its shortest route can then differ.
const paced=code=>{const bottle=E.parse(code),steps=E.replay(bottle,E.solve(bottle)).steps;return steps[0].snaps===0&&steps.every(step=>step.snaps<2)};
// A head that starts right on top of the legs looks joined when it is not.
const clear=code=>{const {w,parts,start}=E.parse(code),at=kind=>start[parts.indexOf(kind)];return at('legs')-at('head')!==w};
const KEEP=56,bank=PLAN.map(()=>[]),seen=new Set();
for(const arg of process.argv.slice(2)){
  const [day,file]=[Number(arg[0]),arg.slice(2)];
  for(const line of fs.readFileSync(file,'utf8').split('\n').filter(Boolean)){
    const {code,wander}=JSON.parse(line);if(seen.has(code)||seen.has(mirror(code))||!clear(code)||!paced(code)||!paced(mirror(code)))continue;
    seen.add(code);bank[day].push({code,miss:Math.abs(wander-PLAN[day].wander)});
  }
}
const kept=bank.map((list,day)=>{
  if(list.length<KEEP)throw new Error(`${PLAN[day].day}: only ${list.length} bottles`);
  // Drop the poorest matches, but leave the rest in the order they were found.
  const worst=new Set(list.slice().sort((a,b)=>b.miss-a.miss).slice(0,list.length-KEEP));
  return list.filter(item=>!worst.has(item)).map(item=>item.code);
});
fs.writeFileSync(path.join(__dirname,'../dist/bottles.js'),`/* ${KEEP} hand-picked-by-search bottles for each weekday, Monday first. See tools/find-bottles.cjs. */
(function(root){
  'use strict';
  const BOTTLES=${JSON.stringify(kept,null,1)};
  if(typeof module!=='undefined')module.exports=BOTTLES;else root.BotleBottles=BOTTLES;
})(typeof globalThis!=='undefined'?globalThis:this);
`);
console.log(kept.map(list=>list.length).join(' '));
