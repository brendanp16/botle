const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../dist/session.js'),E=require('../dist/engine.js'),D=require('../dist/daily.js'),R=require('../dist/robots.js');
const DAY='2026-12-29',code=D.bottleCode(DAY),bottle=E.parse(code),best=E.solve(bottle);
const disk=(values=new Map())=>({values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)});
const play=(session,route)=>[...route].map(key=>session.tilt(key)).at(-1);
// A real but longer route: go one way and come back to a state that still solves.
const longer=(()=>{for(const a of 'LRUD')for(const b of 'LRUD')for(const c of 'LRUD'){const start=E.replay(bottle,a+b+c);if(start&&!start.whole){const route=a+b+c+E.solve(bottle,start.cells);if(route.length>best.length&&E.replay(bottle,route)?.whole)return route}}})();

test('blocked storage keeps progress for the visit; a full disk does not bring back stale data',()=>{
  const blocked=S.createStore(()=>{throw new Error('SecurityError')});
  blocked.setDay(DAY,{route:'LR',nudges:0,first:null,best:null});blocked.set({met:true});
  assert.equal(blocked.read().days[DAY].route,'LR');assert.equal(blocked.read().met,true);
  const full=S.createStore(()=>({getItem:()=>'{"days":{}}',setItem(){throw new Error('QuotaExceededError')}}));
  full.setDay(DAY,{route:'U',nudges:0,first:null,best:null});assert.equal(full.read().days[DAY].route,'U');
});
test('malformed, hostile and old saves load as a clean slate',()=>{
  for(const raw of ['{','null','7','[]','"x"','{"days":[]}','{"days":{"2026-12-29":7,"__proto__":{},"nope":{"route":"L"}}}']){
    const store=S.createStore(()=>disk(new Map([[S.KEY,raw],['daily-bot:2026-12-29:easy','{"solved":true}'],['daily-bot:level','"hard"']])));
    assert.deepEqual(store.read(),{met:false,sound:true,days:{}},raw);
  }
  const {days}=S.clean({days:{[DAY]:{route:'<img>',nudges:-4,first:{route:'LLXX',on:DAY},best:'L'}}});
  assert.deepEqual(days[DAY],{route:'',nudges:0,first:null,best:null});
});
test('a session replays its saved route and refuses one that cannot have happened',()=>{
  const half=best.slice(0,3),session=S.createSession(code,{route:half,nudges:1,first:null,best:null},DAY);
  assert.equal(session.tilts,3);assert.deepEqual(session.cells,E.replay(bottle,half).cells);assert.equal(session.day.nudges,1);
  assert.equal(S.createSession(code,{route:'LLLLLL',nudges:0,first:null,best:null},DAY).tilts,0);
  const forged=S.createSession(code,{route:'',nudges:0,first:{route:'LR',nudges:0,on:DAY},best:'LR'},DAY);assert.equal(forged.day.first,null);assert.equal(forged.day.best,null);
});
test('back and start over are free, and tilts that move nothing do not count',()=>{
  const session=S.createSession(code,undefined,DAY);assert.equal(session.back(),false);
  play(session,best.slice(0,2));const before=session.cells;session.tilt(best[2]);session.back();assert.deepEqual(session.cells,before);assert.equal(session.tilts,2);
  const stuck=E.KEYS.find(key=>E.tilt(bottle,session.cells,key).distance.every(d=>d===0));
  assert(stuck);assert.deepEqual(session.tilt(stuck),{moved:false});assert.equal(session.tilts,2);
  session.restart();assert.equal(session.tilts,0);assert.deepEqual(session.cells,bottle.start);
});
test('the first wake-up is kept for good, and a shorter trip becomes the best',()=>{
  const session=S.createSession(code,undefined,DAY),end=play(session,longer);
  assert.equal(end.whole,true);assert.equal(end.firstWake,true);assert.equal(session.tilt('L'),null);
  assert.equal(session.day.first.route,longer);session.restart();
  const again=play(session,best);assert.equal(again.firstWake,false);assert.equal(session.day.first.route,longer);assert.equal(session.day.best,best);
  session.restart();play(session,longer);assert.equal(session.day.best,best);
});
test('nudges always point along a shortest route, from any position',()=>{
  const session=S.createSession(code,undefined,DAY);play(session,longer.slice(0,3));const start=E.solve(bottle,session.cells).length;
  let nudges=0;while(!session.whole){session.tilt(session.nudge());nudges++}
  assert.equal(nudges,start);assert.equal(session.day.first.nudges,nudges);
});
test('asking for the same hint again does not count again',()=>{
  const session=S.createSession(code,undefined,DAY),way=session.nudge();
  for(let i=0;i<30;i++)assert.equal(session.nudge(),way);assert.equal(session.day.nudges,1);
  session.tilt(way);session.nudge();assert.equal(session.day.nudges,2);
  while(!session.whole)session.tilt(session.nudge());assert.match(S.shareText(R.robot(DAY),session),new RegExp(` · ${best.length} nudges$`));
});
test('another tab cannot erase a wake-up or lose a better route',()=>{
  const values=new Map(),one=S.createStore(()=>disk(values)),two=S.createStore(()=>disk(values));
  one.setDay(DAY,{route:longer,nudges:0,first:{route:longer,nudges:0,on:DAY},best});
  const merged=two.setDay(DAY,{route:'L',nudges:0,first:{route:best,nudges:3,on:'2026-12-30'},best:longer});
  assert.equal(merged.first.route,longer);assert.equal(merged.first.on,DAY);assert.equal(merged.best,best);assert.equal(one.read().days[DAY].route,'L');
});
test('sharing shows the rhythm and result, never the directions',()=>{
  const session=S.createSession(code,undefined,DAY);play(session,longer);session.restart();play(session,best);
  const text=S.shareText(R.robot(DAY),session,'https://botle.test/');
  assert.match(text,/^botle 2 · Ziggy, candle counter\n/);assert.match(text,new RegExp(`${longer.length} tilts · shortest is ${best.length}`));
  assert.match(text,new RegExp(`then ${best.length} on another go`));assert(text.endsWith('\nhttps://botle.test/'));
  assert(!text.includes(best));assert(!/[←→↑↓]/.test(text));
  const marks=S.rhythm(bottle,best).replace(/\n/g,'');assert.equal([...marks].length,best.length);assert(marks.endsWith('💡'));assert.equal([...marks].filter(m=>m==='🔩').length,1);
  const clean=S.createSession(code,undefined,DAY);play(clean,best);assert.match(S.shareText(R.robot(DAY),clean),/the shortest there is$/);
});
test('feelings follow the extra tilts',()=>{assert.deepEqual([6,9,15,16].map(t=>S.feeling(t,6)),['happy','happy','calm','dizzy'])});
test('days in a row count only robots woken on their own day; the total never drops',()=>{
  const woke=on=>({route:'',nudges:0,first:{route:'LR',nudges:0,on},best:'LR'}),days={'2026-12-28':woke('2026-12-28'),'2026-12-29':woke('2026-12-29'),'2026-12-30':woke('2026-12-31'),'2026-12-31':woke('2026-12-31')};
  assert.deepEqual(S.stats(days,'2026-12-31'),{awake:4,run:1});assert.deepEqual(S.stats(days,'2027-01-01'),{awake:4,run:1});assert.deepEqual(S.stats(days,'2027-01-09'),{awake:4,run:0});
  assert.deepEqual(S.stats({'2026-12-28':days['2026-12-28'],'2026-12-29':days['2026-12-29']},'2026-12-30'),{awake:2,run:2});
});
