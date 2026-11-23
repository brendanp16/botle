const test=require('node:test');
const assert=require('node:assert/strict');
const {createHarness}=require('./helpers/app-harness.cjs');
const {makePuzzle}=require('../dist/puzzle.js');

test('home, deep links, and browser back preserve the route and fixed tab title',()=>{
  const app=createHarness({url:'https://botle.test/index.html'});
  assert.equal(app.elements.get('home-view').hidden,false);
  app.homeLevel('medium');app.command('F');app.command('L');
  assert.equal(app.location.hash,'#medium');assert.equal(app.document.title,'botle');
  app.history.back();assert.equal(app.elements.get('play-view').hidden,true);
  app.click('play-today');assert.equal(app.elements.get('command-count').textContent,'2 / 24');
  assert.equal(app.document.title,'botle');
});
test('canceling during the initial delay cannot change another level',async()=>{
  const app=createHarness();app.command('F');app.click('run');app.level('hard');
  await app.advance(3000);
  assert.equal(app.elements.get('command-count').textContent,'0 / 32');
  assert.equal(app.elements.get('status').textContent,'Facing right.');
  assert.match(app.elements.get('board').attributes['aria-label'],/^Hard, 6 by 6/);
});
test('leaving a running puzzle clears its running status and retains its commands',async()=>{
  const app=createHarness();app.command('L');app.command('F');app.click('run');
  await app.advance(250);app.click('back-home');await app.advance(3000);
  app.click('play-today');assert.equal(app.elements.get('status').textContent,'Facing right.');
  assert.equal(app.elements.get('run').querySelector('span').textContent,'Run your route');
  assert.equal(app.elements.get('command-count').textContent,'2 / 16');
});
test('blocked localStorage still preserves all three levels for this visit',()=>{
  const app=createHarness({denyStorage:true});
  app.command('L');app.level('medium');app.command('F');app.command('R');
  app.level('hard');app.command('R');app.command('R');app.command('F');
  app.level('easy');assert.equal(app.elements.get('command-count').textContent,'1 / 16');
  app.level('medium');assert.equal(app.elements.get('command-count').textContent,'2 / 24');
  app.level('hard');assert.equal(app.elements.get('command-count').textContent,'3 / 32');
});
test('all difficulties can be solved, and the next-day reset keeps the previous saves',async()=>{
  const app=createHarness();
  for(const level of ['easy','medium','hard']){
    app.level(level);for(const command of makePuzzle('2026-11-23',level).solution)app.command(command);
    app.click('run');await app.advance(15000);
    assert.equal(app.elements.get('status').textContent,'Solved.');
    assert.equal(app.elements.get('success').hidden,false);
  }
  assert.equal(app.elements.get('daily-progress').textContent,'3 of 3 solved');
  app.setDate('2026-11-24T00:01:00Z');app.resume();
  assert.equal(app.elements.get('daily-progress').textContent,'0 of 3 solved');
  assert.equal(app.elements.get('home-date').dateTime,'2026-11-24');
  assert.equal(app.elements.get('command-count').textContent,'0 / 32');
  assert.equal(JSON.parse(app.values.get('daily-bot:2026-11-23:easy')).solved,true);
});
test('opening the same difficulty after midnight immediately loads the new day',()=>{
  const app=createHarness();app.command('L');app.click('back-home');
  app.setDate('2026-11-24T00:00:01Z');app.click('play-today');
  assert.equal(app.elements.get('home-date').dateTime,'2026-11-24');
  assert.equal(app.elements.get('command-count').textContent,'0 / 16');
});
test('bad saved scores and unknown hash values do not break initialization',()=>{
  const values=new Map([['daily-bot:2026-11-23:easy',JSON.stringify({solved:true,solveLength:-1,program:['<script>','F']})]]);
  const app=createHarness({values,url:'https://botle.test/#__proto__'});
  assert.equal(app.elements.get('home-view').hidden,false);
  assert.equal(app.elements.get('daily-progress').textContent,'0 of 3 solved');
  app.homeLevel('easy');assert.equal(app.elements.get('command-count').textContent,'1 / 16');
});
test('a stale tab cannot overwrite a solve from another tab',()=>{
  const app=createHarness();
  app.values.set('daily-bot:2026-11-23:easy',JSON.stringify({solved:true,solveLength:9,program:[]}));
  app.command('L');
  assert.equal(JSON.parse(app.values.get('daily-bot:2026-11-23:easy')).solved,true);
  assert.equal(app.elements.get('daily-progress').textContent,'1 of 3 solved');
});
test('a delayed clipboard failure cannot insert an old result into a new level',async()=>{
  let reject;
  const values=new Map([['daily-bot:2026-11-23:easy',JSON.stringify({solved:true,solveLength:9,program:[]})]]);
  const app=createHarness({values,writeClipboard:()=>new Promise((_resolve,fail)=>reject=fail)});
  const sharing=app.click('share');app.level('medium');reject(new Error('NotAllowedError'));await sharing;
  assert.equal(app.elements.get('success').querySelector('textarea'),null);
  assert.equal(app.elements.get('status').textContent,'Facing right.');
});
test('clipboard failure offers a selectable plain-text result',async()=>{
  const values=new Map([['daily-bot:2026-11-23:easy',JSON.stringify({solved:true,solveLength:9,program:[]})]]);
  const app=createHarness({values,writeClipboard:async()=>{throw new Error('NotAllowedError')}});
  await app.click('share');const text=app.elements.get('success').querySelector('textarea');
  assert.equal(text.className,'share-result');assert.equal(text.selected,true);
  assert.match(text.value,/botle · 2026-11-23 · Easy/);
});
