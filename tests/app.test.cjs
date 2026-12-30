const test=require('node:test'),assert=require('node:assert/strict');
const {createHarness}=require('./helpers/app-harness.cjs');
const E=require('../dist/engine.js'),D=require('../dist/daily.js'),R=require('../dist/robots.js');
const TODAY='2026-12-29',MONDAY='2026-12-28',route=key=>E.solve(E.parse(D.bottleCode(key))),met=()=>new Map([['botle:v2','{"met":true}']]);

test('a new visitor puts Botle together, then opens today’s bottle',async()=>{
  const app=createHarness();
  assert.equal(app.text('bottle-title'),'Practice bottle');assert.equal(app.shown('crew'),false);assert.match(app.text('say'),/Swipe right/);
  await app.play('RUR');await app.advance(2000);
  assert.equal(app.text('robot-name'),'Botle');assert.equal(app.shown('share'),false);assert.equal(app.save().met,true);
  app.click('onward');assert.match(app.text('bottle-title'),/^Today/);assert.equal(app.shown('bottle'),true);assert.equal(app.text('tilts'),'0 tilts');
});
test('practice can be skipped, never traps you, and is not repeated',async()=>{
  const app=createHarness();await app.play('L');assert.match(app.text('say'),/cannot get stuck/);
  app.click('skip');assert.match(app.text('bottle-title'),/^Today/);assert.equal(app.shown('skip'),false);
  assert.match(createHarness({values:app.values}).text('bottle-title'),/^Today/);
});
test('waking today’s robot shows it, the result and the real tomorrow, and survives a reload',async()=>{
  const app=createHarness({values:met()});await app.play(route(TODAY));await app.advance(3000);
  const check=page=>{
    const robot=R.robot(TODAY),next=R.robot('2026-12-30');
    assert.equal(page.text('robot-name'),robot.name);assert.equal(page.text('robot-line'),robot.line);assert.equal(page.text('result'),`${route(TODAY).length} tilts · the shortest!`);
    assert.equal(page.shown('bottle'),false);assert.equal(page.text('crew-count'),'1 of 7 awake');assert.equal(page.text('shelf-count'),'1');assert.equal(page.text('countdown'),`${next.name} arrives in 12h 00m`);
  };
  check(app);assert.equal(app.save().days[TODAY].first.route,route(TODAY));check(createHarness({values:app.values}));
});
test('swipes, buttons and keys all tilt; short drags do not',async()=>{
  const app=createHarness({values:met()}),[first]=route(TODAY),step={L:[-60,0],R:[60,0],U:[0,-60],D:[0,60]};
  app.swipe(10,4);await app.advance(700);assert.equal(app.text('tilts'),'0 tilts');
  app.swipe(...step[first]);await app.advance(700);assert.equal(app.text('tilts'),'1 tilt');
  app.click('back');await app.advance(400);assert.equal(app.text('tilts'),'0 tilts');
  app.document.querySelector(`[data-tilt="${first}"]`).dispatch('click');await app.advance(700);assert.equal(app.text('tilts'),'1 tilt');
  app.key('r');await app.advance(400);assert.equal(app.text('tilts'),'0 tilts');
});
test('a tilt made while things are still moving is remembered, not lost',async()=>{
  const app=createHarness({values:met()});const [a,b]=route(TODAY),keys={L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'};
  app.key(keys[a]);app.key(keys[b]);await app.advance(1500);assert.equal(app.text('tilts'),'2 tilts');assert.equal(app.save().days[TODAY].route,a+b);
});
test('an unfinished route survives a reload, and positions are described',async()=>{
  const app=createHarness({values:met()});await app.play(route(TODAY).slice(0,3));
  const again=createHarness({values:app.values});assert.equal(again.text('tilts'),'3 tilts');
  assert.match(again.$('bottle').getAttribute('aria-label'),/head at row \d column \d.*1 of 2 joints.*Rocks at/);
  assert.match(app.text('announce'),/Tilt (left|right|up|down).*head at row/);
});
test('blocked storage still allows a full game',async()=>{
  const app=createHarness({denyStorage:true});app.click('skip');await app.play(route(TODAY));await app.advance(3000);
  assert.equal(app.text('robot-name'),R.robot(TODAY).name);assert.equal(app.text('shelf-count'),'1');
});
test('data from the old game and broken saves are ignored',()=>{
  const old=[['daily-bot:2026-12-29:easy','{"program":["F"],"solved":true,"solveLength":9}'],['daily-bot:level','"hard"']];
  for(const raw of [undefined,'{','[]','{"met":true,"days":{"2026-12-29":{"route":"<b>","first":{"route":"LLLL","on":"2026-12-29"},"best":7}}}'])
    assert.equal(createHarness({values:new Map(raw?[...old,['botle:v2',raw]]:old)}).shown('bottle'),true);
  for(const hash of ['#hard','#__proto__','#2099-01-01','#2020-01-01'])assert.match(createHarness({values:met(),url:`https://botle.test/${hash}`}).text('bottle-title'),/^Today/);
});
const woke=(key,on=key)=>({route:'',nudges:0,first:{route:route(key),nudges:0,on},best:route(key)});
const saved=days=>new Map([['botle:v2',JSON.stringify({met:true,days})]]);
const onToday=(app,message)=>{assert.match(app.text('bottle-title'),/^Today, December 29/,message);assert.equal(app.location.hash,'',message)};

test('a past day that was not finished cannot be opened by any route',async()=>{
  // Never opened, and started but not finished: both are simply missed.
  for(const values of [met(),saved({[MONDAY]:{route:route(MONDAY).slice(0,2),nudges:1,first:null,best:null}})]){
    const app=createHarness({values,url:`https://botle.test/#${MONDAY}`});onToday(app,'link on load');
    app.hash(`#${MONDAY}`);onToday(app,'link while open');
    assert.equal(app.day(MONDAY),null);assert.equal(app.slot(0).tagName,'SPAN');assert.equal(app.slot(0).getAttribute('aria-label'),'Monday: missed');assert.match(app.slot(0).textContent,/missed/);
    app.click('shelf-button');assert.equal(app.document.querySelector(`[data-shelf="${MONDAY}"]`),null);assert.match(app.$('shelf-crews').innerText??app.$('shelf-crews').textContent,/missed/);app.$('shelf').close();
    await app.play(route(TODAY));await app.advance(3000);assert.equal(app.shown('onward'),false,'nothing further to open');
    app.hash(`#${MONDAY}`);onToday(app,'link after finishing');assert.equal(app.text('robot-name'),R.robot(TODAY).name);
    assert.equal(app.save().days[MONDAY]?.first??null,null);
  }
  // A record that claims a finish this bottle could not have had is not a way in either.
  const forged=createHarness({values:saved({[MONDAY]:{route:'',nudges:0,first:{route:'LLLL',nudges:0,on:MONDAY},best:'LLLL'}}),url:`https://botle.test/#${MONDAY}`});
  onToday(forged,'forged');assert.equal(forged.day(MONDAY),null);
});
test('days that have not come yet cannot be opened',()=>{
  const app=createHarness({values:met(),url:'https://botle.test/#2026-12-30'});onToday(app);
  assert.equal(app.day('2026-12-30'),null);assert.equal(app.slot(2).getAttribute('aria-label'),'Wednesday: not here yet');
});
test('a robot woken on an earlier day can be visited, but not tilted again',async()=>{
  const app=createHarness({values:saved({[MONDAY]:woke(MONDAY)})});app.day(MONDAY).dispatch('click');
  assert.equal(app.text('robot-name'),R.robot(MONDAY).name);assert.equal(app.location.hash,`#${MONDAY}`);assert.equal(app.shown('bottle'),false);assert.equal(app.shown('again'),false);assert.equal(app.shown('tomorrow'),false);
  app.click('again');assert.equal(app.shown('bottle'),false,'even if the hidden button is pressed');
  app.key('ArrowLeft');await app.advance(700);assert.equal(app.save().days[MONDAY].best,route(MONDAY));
  assert.equal(createHarness({values:app.values,url:`https://botle.test/#${MONDAY}`}).text('robot-name'),R.robot(MONDAY).name);
  app.click('shelf-button');app.document.querySelector(`[data-shelf="${MONDAY}"]`).dispatch('click');assert.match(app.$('shelf-crews').textContent,/Visit/);
  assert.equal(app.text('onward'),'Open today’s bottle');app.click('onward');onToday(app);assert.equal(app.shown('bottle'),true);
});
test('finishing says done for today, and still allows a shorter try',async()=>{
  const app=createHarness({values:met()});await app.play(route(TODAY));await app.advance(3000);
  assert.equal(app.text('tilts'),'Done for today');assert.equal(app.text('countdown'),`${R.robot('2026-12-30').name} arrives in 12h 00m`);assert.equal(app.shown('onward'),false);
  assert.equal(app.shown('again'),true);app.click('again');assert.equal(app.shown('bottle'),true);assert.equal(app.text('tilts'),'0 tilts');
});
test('a longer second trip never replaces the best one',async()=>{
  const app=createHarness({values:met()});await app.play(route(TODAY));await app.advance(3000);
  app.click('again');assert.equal(app.text('tilts'),'0 tilts');app.click('nudge');await app.advance(900);assert.match(app.text('announce'),/shortest route from here starts/);
  app.key('ArrowLeft');await app.advance(700);
  const page=createHarness({values:app.values});assert.match(page.text('result'),/the shortest!/);
});
test('midnight moves on a finished page and an untouched bottle',async()=>{
  const done=createHarness({values:met()});await done.play(route(TODAY));await done.advance(3000);
  done.setDate('2026-12-30T00:00:05Z');done.tick();assert.match(done.text('bottle-title'),/^Today, December 30/);assert.equal(done.shown('bottle'),true);
  const idle=createHarness({values:met()});idle.setDate('2026-12-30T07:00:00Z');idle.resume();assert.match(idle.text('bottle-title'),/^Today, December 30/);
});
test('a bottle in progress at midnight can be finished, counts for its own day, and is then closed',async()=>{
  const app=createHarness({values:met()}),all=route(TODAY);await app.play(all.slice(0,2));
  app.setDate('2026-12-30T00:00:05Z');app.tick();
  assert.equal(app.text('tilts'),'2 tilts');assert.match(app.text('bottle-title'),/^Tuesday/);assert.match(app.text('say'),/still finish/);
  assert.equal(app.slot(1).tagName,'SPAN');assert.match(app.slot(1).getAttribute('aria-label'),/finishing/);assert(app.day('2026-12-30'));
  const values=new Map(app.values);
  await app.play(all.slice(2));await app.advance(3000);
  assert.equal(app.text('robot-name'),R.robot(TODAY).name);assert.deepEqual(app.save().days[TODAY].first,{route:all,nudges:0,on:TODAY});
  assert.equal(app.shown('again'),false);assert.equal(app.shown('tomorrow'),false);app.tick();assert.equal(app.text('robot-name'),R.robot(TODAY).name,'the result is not snatched away');
  app.click('onward');assert.match(app.text('bottle-title'),/^Today, December 30/);
  // Reloading instead gives up the old bottle.
  const reloaded=createHarness({values,now:'2026-12-30T00:01:00Z'});assert.match(reloaded.text('bottle-title'),/^Today, December 30/);assert.equal(reloaded.slot(1).getAttribute('aria-label'),'Tuesday: missed');
});
test('finishing just after midnight, before the page has noticed, is not lost or replayable',async()=>{
  const app=createHarness({values:met()}),all=route(TODAY);await app.play(all.slice(0,-1));app.setDate('2026-12-30T00:00:01Z');
  await app.play(all.at(-1));await app.advance(3000);assert.equal(app.save().days[TODAY].first.on,TODAY);assert.equal(app.shown('again'),false);
  app.tick();assert.equal(app.text('robot-name'),R.robot(TODAY).name);assert.equal(app.text('onward'),'Open today’s bottle');
});
test('leaving while a robot wakes cannot change another day',async()=>{
  const app=createHarness({values:saved({[MONDAY]:woke(MONDAY)})}),all=route(TODAY);await app.play(all.slice(0,-1));
  app.key({L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'}[all.at(-1)]);await app.advance(500);app.day(MONDAY).dispatch('click');await app.advance(4000);
  assert.match(app.text('bottle-title'),/^Monday/);assert.equal(app.text('robot-name'),R.robot(MONDAY).name);assert(app.save().days[TODAY].first);
});
test('sharing copies the result, and offers selected text when copying is blocked',async()=>{
  let copied='';const app=createHarness({values:met(),writeClipboard:async text=>{copied=text}});await app.play(route(TODAY));await app.advance(3000);
  await app.click('share');assert.match(copied,/^botle 2 · /);assert.equal(app.text('share'),'Copied!');
  const blocked=createHarness({values:app.values,writeClipboard:async()=>{throw new Error('NotAllowedError')}});await blocked.click('share');
  assert.equal(blocked.$('share-text').hidden,false);assert.equal(blocked.$('share-text').value,copied);assert.equal(blocked.$('share-text').selected,true);
});
test('the shelf lists robots, today’s bottle and missed days, and celebrates a full crew',async()=>{
  const values=met(),days={};for(const key of D.weekKeys(0))days[key]={route:'',nudges:0,first:{route:route(key),nudges:0,on:key},best:route(key)};
  values.set('botle:v2',JSON.stringify({met:true,days}));
  const app=createHarness({values,now:'2027-01-05T09:00:00Z'});app.click('shelf-button');assert.equal(app.$('shelf').open,true);
  const cards=app.document.querySelectorAll('.crew-card');assert.equal(cards.length,2);assert(cards[1].classList.contains('complete'));assert.match(cards[1].textContent,/whole crew/);
  app.document.querySelector(`[data-shelf="${TODAY}"]`).dispatch('click');assert(cards[1].textContent.includes(R.robot(TODAY).line));
  assert.match(cards[0].textContent,/missed/);assert.equal(app.document.querySelector('[data-shelf="2027-01-04"]'),null);
  app.document.querySelector('[data-shelf="2027-01-05"]').dispatch('click');assert.match(cards[0].textContent,/Open today’s bottle/);
  // Weeks with nobody in them are left out, so a long absence is not a wall of misses.
  const later=createHarness({values,now:'2027-03-03T09:00:00Z'});later.click('shelf-button');assert.equal(later.document.querySelectorAll('.crew-card').length,2);
});
test('reduced motion still plays to the end',async()=>{
  const app=createHarness({values:met(),reducedMotion:true});await app.play(route(TODAY));await app.advance(1000);assert.equal(app.text('robot-name'),R.robot(TODAY).name);
});
test('tilts still finish when the browser stops drawing frames',async()=>{
  const app=createHarness({values:met(),noFrames:true});for(const way of route(TODAY)){app.key({L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'}[way]);await app.advance(1500)}
  await app.advance(3000);assert.equal(app.text('robot-name'),R.robot(TODAY).name);
});
const KEYS={L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'},lit=app=>app.document.querySelectorAll('.hinted').length;
test('a hint never carries over to a bottle that did not ask for one',async()=>{
  const app=createHarness();assert.equal(lit(app),1);app.click('skip');assert.equal(lit(app),0);
  app.click('nudge');assert.equal(lit(app),1);await app.advance(900);app.day(TODAY).dispatch('click');assert.equal(lit(app),0);
  app.click('practice');assert.equal(lit(app),1,'practice still gets its own');
});
test('a whole route typed at once is played in order, and so are quick steps back',async()=>{
  const app=createHarness({values:met()}),all=route(TODAY);
  for(const way of all.slice(0,-1))app.key(KEYS[way]);await app.advance(6000);assert.equal(app.save().days[TODAY].route,all.slice(0,-1));
  for(let i=0;i<3;i++)app.key('z');await app.advance(3000);assert.equal(app.save().days[TODAY].route,all.slice(0,-4));
  app.key('z');app.key(KEYS[all[all.length-5]]);await app.advance(3000);assert.equal(app.save().days[TODAY].route,all.slice(0,-4),'a tilt right after a step back counts');
});
test('a waiting tilt that moves nothing does not hold up the next one',async()=>{
  const app=createHarness({values:met()}),bottle=E.parse(D.bottleCode(TODAY)),[a,b]=route(TODAY),after=E.replay(bottle,a).cells;
  const still=E.KEYS.find(way=>E.tilt(bottle,after,way).distance.every(d=>d===0));assert(still);
  for(const way of [a,still,b])app.key(KEYS[way]);await app.advance(3000);assert.equal(app.save().days[TODAY].route,a+b);
});
test('an untouched bottle is not started after its day is over',async()=>{
  const app=createHarness({values:met()});app.setDate('2026-12-30T07:00:00Z');app.key(KEYS[route(TODAY)[0]]);await app.advance(700);
  assert.match(app.text('bottle-title'),/^Today, December 30/);assert.equal(app.text('tilts'),'0 tilts');assert.equal(app.save().days?.[TODAY],undefined);
});
test('a robot that wakes as the date changes is not titled today',async()=>{
  const app=createHarness({values:met()}),all=route(TODAY);await app.play(all.slice(0,-1));app.setDate('2026-12-29T23:59:59.800Z');
  await app.play(all.at(-1));await app.advance(3000);assert.match(app.text('bottle-title'),/^Tuesday, December 29/);assert(app.save().days[TODAY].first);
});
test('the logo leaves practice once you have met Botle',async()=>{
  const app=createHarness({values:met()});app.click('practice');assert.equal(app.text('bottle-title'),'Practice bottle');app.click('home');onToday(app);assert.equal(app.shown('crew'),true);
});
test('running out of tilts is explained',async()=>{
  const bottle=E.parse(D.bottleCode(TODAY));let cells=bottle.start,long='';
  while(long.length<2000){const way=E.KEYS.find(k=>{const r=E.tilt(bottle,cells,k);return k!==long.at(-1)&&r.distance.some(Boolean)&&!E.isWhole(bottle,r.cells)});assert(way);long+=way;cells=E.tilt(bottle,cells,way).cells}
  const app=createHarness({values:saved({[TODAY]:{route:long,nudges:0,first:null,best:null}})});assert.equal(app.text('tilts'),'2000 tilts');
  await app.play('LRUD');assert.match(app.text('say'),/lost count/);assert.equal(app.text('tilts'),'2000 tilts');app.click('back');await app.advance(400);assert.equal(app.text('tilts'),'1999 tilts');
});
