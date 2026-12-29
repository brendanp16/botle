const test=require('node:test'),assert=require('node:assert/strict');
const {createHarness}=require('./helpers/app-harness.cjs');
const D=require('../dist/daily.js'),E=require('../dist/engine.js'),R=require('../dist/robots.js'),S=require('../dist/session.js');
const route=key=>E.solve(E.parse(D.bottleCode(key))),met=()=>new Map([['botle:v2','{"met":true}']]);
const inZone=(zone,check)=>{const before=process.env.TZ;process.env.TZ=zone;try{return check()}finally{if(before===undefined)delete process.env.TZ;else process.env.TZ=before}};
const HOUR=3600000,key=iso=>D.dayKey(new Date(iso)),left=iso=>D.untilTomorrow(new Date(iso));

test('today is the local calendar date, just before and after local midnight',()=>{
  // Kiritimati is UTC+14, Los Angeles UTC-8 in winter, Kathmandu UTC+5:45.
  for(const [zone,midnight] of [['Pacific/Kiritimati','2026-12-29T10:00:00Z'],['America/Los_Angeles','2026-12-30T08:00:00Z'],['Asia/Kathmandu','2026-12-29T18:15:00Z'],['UTC','2026-12-30T00:00:00Z']])inZone(zone,()=>{
    const at=Date.parse(midnight);
    assert.equal(D.dayKey(new Date(at-1)),'2026-12-29',zone);assert.equal(D.dayKey(new Date(at)),'2026-12-30',zone);
    assert.equal(D.untilTomorrow(new Date(at-1)),1,zone);assert.equal(D.untilTomorrow(new Date(at)),24*HOUR,zone);
  });
});
test('one date is the same bottle, robot, number and week in every zone',()=>{
  const read=()=>['2026-12-28','2027-01-03','2027-03-14','2027-11-07','2028-02-29'].map(day=>[D.bottleCode(day),R.robot(day),D.weekday(day),D.weekKeys(D.weekIndex(day)),D.keyAt(D.dayIndex(day)),D.isKey(day)]);
  const home=inZone('UTC',read);for(const zone of ['Pacific/Kiritimati','America/Los_Angeles','Pacific/Pago_Pago','Asia/Kathmandu'])assert.deepEqual(inZone(zone,read),home,zone);
  // Every date is reached exactly once, straight through both clock changes.
  inZone('America/Los_Angeles',()=>{for(let i=0;i<400;i++)assert.equal(key(new Date(2026,11,28+i,12)),D.keyAt(i))});
});
test('the countdown is right on days of 23 and 25 hours',()=>{
  inZone('America/Los_Angeles',()=>{
    assert.equal(left('2027-03-14T08:00:00Z'),23*HOUR);assert.equal(left('2027-03-14T11:00:00Z'),20*HOUR);assert.equal(key('2027-03-15T06:59:59Z'),'2027-03-14');assert.equal(key('2027-03-15T07:00:00Z'),'2027-03-15');
    assert.equal(left('2027-11-07T07:00:00Z'),25*HOUR);assert.equal(key('2027-11-08T07:59:59Z'),'2027-11-07');assert.equal(key('2027-11-08T08:00:00Z'),'2027-11-08');
  });
  // In Santiago the clocks skip midnight itself, so the day starts at one o'clock.
  inZone('America/Santiago',()=>{assert.equal(left('2026-09-06T03:59:00Z'),60000);assert.equal(key('2026-09-06T04:00:00Z'),'2026-09-06')});
});
test('the page shows, counts down to and rolls over at local midnight',async()=>{
  for(const [zone,before,after] of [['Pacific/Kiritimati','2026-12-29T09:59:00Z','2026-12-29T10:00:01Z'],['America/Los_Angeles','2026-12-30T07:59:00Z','2026-12-30T08:00:01Z']]){
    const app=createHarness({values:met(),zone,now:before});assert.match(app.text('bottle-title'),/^Today, December 29/,zone);
    await app.play(route('2026-12-29'));await app.advance(3000);assert.match(app.text('countdown'),/arrives in 0h 01m/,zone);assert.equal(app.save().days['2026-12-29'].first.on,'2026-12-29');
    app.setDate(after);app.tick();assert.match(app.text('bottle-title'),/^Today, December 30/,zone);assert.equal(app.shown('bottle'),true);
  }
  for(const [now,text] of [['2027-03-14T08:00:00Z','23h 00m'],['2027-11-07T07:00:00Z','25h 00m']]){
    const day=now.slice(0,10),done={met:true,days:{[day]:{route:'',nudges:0,first:{route:route(day),nudges:0,on:day},best:route(day)}}};
    assert(createHarness({values:new Map([['botle:v2',JSON.stringify(done)]]),zone:'America/Los_Angeles',now}).text('countdown').includes(text));
  }
});
test('flying west moves the date back without losing or repeating anything',async()=>{
  // Finish the 29th and the 30th in Kiritimati, then land in Los Angeles, where it is still the 29th.
  const app=createHarness({values:met(),zone:'Pacific/Kiritimati',now:'2026-12-29T09:00:00Z'});await app.play(route('2026-12-29'));await app.advance(3000);
  app.setDate('2026-12-29T10:30:00Z');app.tick();await app.play(route('2026-12-30'));await app.advance(3000);const before=app.save();
  process.env.TZ='America/Los_Angeles';app.tick();
  assert.match(app.text('bottle-title'),/^Today, December 29/);assert.equal(app.text('robot-name'),R.robot('2026-12-29').name);assert.deepEqual(app.save(),before);
  app.day('2026-12-30').dispatch('click');assert.equal(app.text('robot-name'),R.robot('2026-12-30').name);assert.equal(app.shown('again'),false);
  const page=createHarness({values:app.values,zone:'America/Los_Angeles',now:'2026-12-29T18:00:00Z'});assert.equal(page.text('robot-name'),R.robot('2026-12-29').name);assert.equal(page.text('shelf-count'),'2');
  page.click('shelf-button');assert(page.document.querySelector('[data-shelf="2026-12-30"]'));page.$('shelf').close();
  assert.deepEqual(S.stats(page.save().days,'2026-12-29'),{awake:2,run:2});
  // When the 30th comes round again, it is already finished.
  page.setDate('2026-12-30T09:00:00Z');page.tick();assert.equal(page.text('robot-name'),R.robot('2026-12-30').name);assert.deepEqual(page.save().days,before.days);
});
test('a bottle in progress survives the date moving back',async()=>{
  const day='2026-12-30',app=createHarness({values:met(),zone:'Pacific/Kiritimati',now:'2026-12-29T12:00:00Z'});await app.play(route(day).slice(0,2));
  process.env.TZ='America/Los_Angeles';app.tick();assert.equal(app.text('tilts'),'2 tilts');
  await app.play(route(day).slice(2));await app.advance(3000);assert.equal(app.save().days[day].first.route,route(day));app.click('onward');assert.match(app.text('bottle-title'),/^Today, December 29/);
});
