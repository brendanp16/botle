const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../dist/daily.js'),R=require('../dist/robots.js'),C=require('../dist/crews.js');

test('dates map to bottles, weekdays and weeks, before and after the first one',()=>{
  assert.equal(D.weekday(D.FIRST),0);assert.equal(R.robot(D.FIRST).number,1);assert.equal(R.robot('2026-12-29').number,2);
  assert.equal(D.keyAt(D.dayIndex('2028-02-29')),'2028-02-29');
  assert.deepEqual(D.weekKeys(D.weekIndex('2027-01-01')),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  for(const early of ['2026-12-27','2020-02-29'])assert.doesNotThrow(()=>{D.bottleCode(early);R.robot(early)});
  assert.equal(D.dayKey(new Date('2026-12-29T23:59:59Z')),'2026-12-29');
  for(const bad of ['2026-02-30','__proto__','2026-1-1',null,7,''])assert.equal(D.isKey(bad),false);
});
test('mirroring twice gives the same bottle back',()=>{
  const code=D.bottleCode('2027-01-03');assert.notEqual(D.mirror(code),code);assert.equal(D.mirror(D.mirror(code)),code);
});
test('four hundred days of robots: same for everyone, no repeated look, complete crews',()=>{
  const looks=new Set();
  for(let i=0;i<400;i++){const key=D.keyAt(i),robot=R.robot(key);assert.deepEqual(robot,R.robot(key));looks.add(JSON.stringify(robot.look));assert(robot.name&&robot.job&&robot.line&&robot.handoff.includes('{name}'))}
  assert(looks.size===400,`${400-looks.size} repeated looks`);
  for(let week=0;week<57;week++){
    const crew=D.weekKeys(week).map(R.robot);
    for(const field of [r=>r.name,r=>r.job,r=>r.look.paint,r=>r.look.top])assert.equal(new Set(crew.map(field)).size,7);
    assert.equal(new Set(crew.map(r=>r.crew)).size,1);
  }
});
test('the writing is complete: 26 crews of seven, and no doubled names or jobs',()=>{
  assert.equal(C.CREWS.length,26);assert.equal(new Set(C.NAMES).size,C.NAMES.length);
  const roles=C.CREWS.flatMap(([,...crew])=>{assert.equal(crew.length,7);return crew});
  for(const role of roles){assert.equal(role.split('|').length,2,role);assert(role.split('|')[1].length<=90,role)}
  assert.equal(new Set(roles.map(role=>role.split('|')[0])).size,182);
});
test('every combination of parts and moods draws clean markup with no inline styles',()=>{
  for(let i=0;i<120;i++){const {look}=R.robot(D.keyAt(i));for(const mood of ['calm','wide','ouch','happy','blink','dizzy']){
    const svg=R.standing(look,mood)+R.portrait(look,mood)+R.part('crab');
    assert(!/undefined|NaN|\sstyle=/.test(svg));assert.equal((svg.match(/<g[ >]/g)||[]).length,(svg.match(/<\/g>/g)||[]).length);
  }}
});
