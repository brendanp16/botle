const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../dist/engine.js');
const move=(code,route)=>{const bottle=E.parse(code);let cells=bottle.start;for(const key of route)cells=E.tilt(bottle,cells,key).cells;return{bottle,cells}};

test('everything loose slides at once, until rock, glass or another piece',()=>{
  // Row of five: head, gap, body, gap, rock.
  const {cells}=move('5x1:4:h0b2','R');assert.deepEqual(cells,[2,3]);
  assert.deepEqual(move('5x1:4:h0b2','RL').cells,[0,1]);
  assert.deepEqual(E.tilt(E.parse('5x1:4:h0b2'),[0,2],'R').distance,[2,1]);
});
test('parts join only in the right order, and only top to bottom',()=>{
  const joints=code=>E.joints(E.parse(code),E.parse(code).start);
  assert.equal(joints('1x3::h0b1l2'),2);assert.equal(joints('1x3::b0h1l2'),0);assert.equal(joints('1x3::h0l1b2'),0);
  assert.equal(joints('3x1::h0b1l2'),0);assert.equal(joints('2x3::h0b3l5'),1);
  assert.equal(joints('1x3::h0c1b2'),0);
});
test('joined parts move as one piece and stop together',()=>{
  // Head over body, with a rock in the body's way only.
  const bottle=E.parse('4x2:7:h0b4');assert.equal(E.joints(bottle,bottle.start),1);
  assert.deepEqual(E.tilt(bottle,bottle.start,'R').cells,[2,6]);
  // On its own, the head would have gone all the way.
  assert.deepEqual(move('4x2:7:h0c4','R').cells,[3,6]);
});
test('parts that only pass each other do not join',()=>{
  // The head slides over the body's column and keeps going.
  const {bottle,cells}=move('4x2:4.6:h0b5','R');assert.deepEqual(cells,[3,5]);assert.equal(E.joints(bottle,cells),0);
});
test('a crab blocks and stops things but never joins',()=>{
  const {bottle,cells}=move('1x5::h0c2b4','D');assert.deepEqual(cells,[2,3,4]);assert.equal(E.joints(bottle,cells),0);assert.equal(E.isWhole(bottle,cells),false);
});
test('the solver finds a shortest route and knows when there is none',()=>{
  const practice=E.parse('4x4:6.12:h2b10l9');assert.equal(E.solve(practice),'RUR');
  assert.equal(E.solve(E.parse('1x3::l0b1h2')),null);
  assert.equal(E.solve(practice,E.replay(practice,'RUR').cells),'');
});
test('replay accepts real routes and rejects invented ones',()=>{
  const bottle=E.parse('4x4:6.12:h2b10l9');
  assert.equal(E.replay(bottle,'RUR').whole,true);assert.deepEqual(E.replay(bottle,'RUR').steps.map(s=>s.snaps),[0,1,1]);
  assert.equal(E.replay(bottle,'R').whole,false);
  for(const bad of ['RURL','RR','X','R<'])assert.equal(E.replay(bottle,bad),null,bad);
});
test('malformed bottle codes are refused',()=>{for(const bad of ['','5x5','5x5::','5x5:1:z3','axb:1:h1'])assert.throws(()=>E.parse(bad))});
