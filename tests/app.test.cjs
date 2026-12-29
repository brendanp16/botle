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
    assert.equal(page.text('robot-name'),robot.name);assert.equal(page.text('robot-line'),robot.line);assert.match(page.text('feeling'),/Flawless.*the shortest there is/);
    assert(page.text('tomorrow-who').includes(`${next.name}, ${next.job}`));assert(page.text('handoff').includes(next.name)||!robot.handoff.includes('{name}'));
    assert.equal(page.shown('bottle'),false);assert.equal(page.text('crew-count'),'1 of 7 awake');assert.equal(page.text('shelf-count'),'1');assert.match(page.text('countdown'),/\dh \d\dm/);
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
test('missed bottles stay open, future ones stay shut',async()=>{
  const app=createHarness({values:met()});assert.equal(app.day('2026-12-30').disabled,true);assert.equal(app.day(MONDAY).disabled,false);
  app.day(MONDAY).dispatch('click');assert.match(app.text('bottle-title'),/^Monday/);assert.equal(app.location.hash,`#${MONDAY}`);
  await app.play(route(MONDAY));await app.advance(3000);assert.equal(app.save().days[MONDAY].first.on,TODAY);
  assert.equal(app.shown('tomorrow'),false);assert.equal(app.text('onward'),'Open today’s bottle');app.click('onward');assert.match(app.text('bottle-title'),/^Today/);
});
test('a longer second trip never replaces the best one',async()=>{
  const app=createHarness({values:met()});await app.play(route(TODAY));await app.advance(3000);
  app.click('again');assert.equal(app.text('tilts'),'0 tilts');app.click('nudge');await app.advance(900);assert.match(app.text('announce'),/shortest route from here starts/);
  app.key('ArrowLeft');await app.advance(700);
  const page=createHarness({values:app.values});assert.match(page.text('feeling'),/Flawless/);
});
test('midnight moves a finished page on, but leaves a bottle in progress alone',async()=>{
  const done=createHarness({values:met()});await done.play(route(TODAY));await done.advance(3000);
  done.setDate('2026-12-30T00:00:05Z');done.tick();assert.match(done.text('bottle-title'),/^Today, December 30/);assert.equal(done.shown('bottle'),true);
  const busy=createHarness({values:met()});await busy.play(route(TODAY).slice(0,2));
  busy.setDate('2026-12-30T00:00:05Z');busy.tick();assert.equal(busy.text('tilts'),'2 tilts');assert.match(busy.text('bottle-title'),/^Tuesday/);assert.equal(busy.day('2026-12-30').disabled,false);
});
test('leaving mid-wake or mid-tilt cannot change another bottle',async()=>{
  const app=createHarness({values:met()}),all=route(TODAY);await app.play(all.slice(0,-1));
  app.key({L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'}[all.at(-1)]);await app.advance(500);app.day(MONDAY).dispatch('click');await app.advance(4000);
  assert.match(app.text('bottle-title'),/^Monday/);assert.equal(app.shown('bottle'),true);assert.equal(app.text('tilts'),'0 tilts');assert(app.save().days[TODAY].first);
});
test('sharing copies the result, and offers selected text when copying is blocked',async()=>{
  let copied='';const app=createHarness({values:met(),writeClipboard:async text=>{copied=text}});await app.play(route(TODAY));await app.advance(3000);
  await app.click('share');assert.match(copied,/^botle 2 · /);assert.equal(app.text('share'),'Copied!');
  const blocked=createHarness({values:app.values,writeClipboard:async()=>{throw new Error('NotAllowedError')}});await blocked.click('share');
  assert.equal(blocked.$('share-text').hidden,false);assert.equal(blocked.$('share-text').value,copied);assert.equal(blocked.$('share-text').selected,true);
});
test('the shelf lists robots and unopened bottles, and celebrates a full crew',async()=>{
  const values=met(),days={};for(const key of D.weekKeys(0))days[key]={route:'',nudges:0,first:{route:route(key),nudges:0,on:key},best:route(key)};
  values.set('botle:v2',JSON.stringify({met:true,days}));
  const app=createHarness({values,now:'2027-01-05T09:00:00Z'});app.click('shelf-button');assert.equal(app.$('shelf').open,true);
  const cards=app.document.querySelectorAll('.crew-card');assert.equal(cards.length,2);assert(cards[1].classList.contains('complete'));assert.match(cards[1].textContent,/whole crew/);
  app.document.querySelector(`[data-shelf="${TODAY}"]`).dispatch('click');assert(cards[1].textContent.includes(R.robot(TODAY).line));
  app.document.querySelector('[data-shelf="2027-01-04"]').dispatch('click');assert.match(cards[0].textContent,/Open this bottle/);
});
test('reduced motion still plays to the end',async()=>{
  const app=createHarness({values:met(),reducedMotion:true});await app.play(route(TODAY));await app.advance(1000);assert.equal(app.text('robot-name'),R.robot(TODAY).name);
});
test('tilts still finish when the browser stops drawing frames',async()=>{
  const app=createHarness({values:met(),noFrames:true});for(const way of route(TODAY)){app.key({L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'}[way]);await app.advance(1500)}
  await app.advance(3000);assert.equal(app.text('robot-name'),R.robot(TODAY).name);
});
