// Exhaustive fairness check for every bottle a weekday uses over the whole 784-day cycle.
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../../dist/engine.js'),D=require('../../dist/daily.js'),PLAN=require('../../tools/week-plan.cjs'),{survey}=require('../../tools/survey.cjs');
module.exports=function checkWeekday(day){
  const plan=PLAN[day];
  test(`${plan.day}: 112 weeks of bottles are fair, and never leave anyone stuck`,()=>{
    const codes=new Set();
    for(let week=0;week<112;week++){
      const key=D.keyAt(week*7+day),code=D.bottleCode(key),bottle=E.parse(code);codes.add(code);
      assert.equal(D.bottleCode(key),code);assert.equal(new Date(`${key}T00:00:00Z`).getUTCDay(),(day+1)%7);
      assert.equal(bottle.w,plan.w);assert.equal(bottle.h,plan.h);assert.equal(bottle.parts.map(p=>p[0]).join(''),plan.parts);
      assert.equal(new Set(bottle.start).size,bottle.start.length);assert(bottle.start.every(cell=>cell<plan.w*plan.h&&!bottle.wall[cell]));
      assert.notEqual(bottle.start[bottle.parts.indexOf('legs')]-bottle.start[0],plan.w,`${key}: head starts on the legs`);
      const route=E.solve(bottle),run=E.replay(bottle,route);
      assert(run.whole,`${key} must be solvable`);assert(route.length>=plan.min&&route.length<=plan.max,`${key}: ${route.length} tilts`);
      assert.deepEqual(run.steps.map(step=>step.snaps).filter(Boolean),[1,1],`${key}: two separate snaps`);assert.equal(run.steps[0].snaps,0);
      // The second year mirrors the first, so walking every position once covers both.
      if(week<56){const all=survey(bottle);assert(all,`${key}: too large to check`);assert.equal(all.stuck,0,`${key}: some positions cannot be finished`);assert.equal(all.par,route.length)}
      else assert.equal(D.mirror(code),D.bottleCode(D.keyAt((week-56)*7+day)));
    }
    assert.equal(codes.size,112);
  });
};
