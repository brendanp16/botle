const test = require('node:test');
const assert = require('node:assert/strict');
const {makePuzzle,move,dayKey,LEVELS} = require('../dist/puzzle.js');

for(const difficulty of Object.keys(LEVELS))test(`${difficulty}: two years of deterministic, varied, solvable daily puzzles`,()=>{
  const layouts=new Set();
  const config=LEVELS[difficulty];
  for(let day=0;day<730;day++){
    const key=dayKey(new Date(Date.UTC(2026,0,1+day))),puzzle=makePuzzle(key,difficulty);
    assert.deepEqual(puzzle,makePuzzle(key,difficulty));layouts.add([...puzzle.walls].sort((a,b)=>a-b).join(','));
    assert.equal(puzzle.difficulty,difficulty);assert.equal(puzzle.size,config.size);assert.equal(puzzle.limit,config.limit);
    assert.equal(new Set(puzzle.walls).size,config.walls);assert(!puzzle.walls.includes(config.size*(config.size-1)));assert(!puzzle.walls.includes(config.size-1));
    assert(puzzle.solution,`${key} must have a solution`);
    assert(puzzle.solution.length>=config.min&&puzzle.solution.length<=config.max,`${key}: ${puzzle.solution.length} commands outside difficulty band`);assert(puzzle.solution.length<=puzzle.limit);
    let state={x:0,y:config.size-1,dir:1};
    for(const command of puzzle.solution){state=move(state,command,puzzle.walls,puzzle.size);assert(!state.error)}
    assert.equal(state.x,config.size-1);assert.equal(state.y,0);
  }
  assert(layouts.size>(difficulty==='easy'?200:700));
});
test('difficulty bands do not overlap, and Medium preserves the original daily puzzle',()=>{
  assert(LEVELS.easy.max<LEVELS.medium.min);assert(LEVELS.medium.max<LEVELS.hard.min);
  assert.deepEqual(makePuzzle('2026-11-23','medium').walls,[18,6,17,22,2,13]);
  assert.deepEqual(makePuzzle('2026-11-23'),makePuzzle('2026-11-23','medium'));
  assert.throws(()=>makePuzzle('2026-11-23','invalid'),/Unknown difficulty/);
});
test('turns stay in place and collisions preserve position',()=>{
  const start={x:0,y:4,dir:1};
  assert.deepEqual(move(start,'L',[]),{x:0,y:4,dir:0});
  assert.deepEqual(move(start,'R',[]),{x:0,y:4,dir:2});
  assert.deepEqual(move(start,'F',[21]),{...start,error:'wall'});
  assert.deepEqual(move({...start,dir:3},'F',[]),{...start,dir:3,error:'edge'});
});
test('movement and collisions respect the selected board size',()=>{
  for(const size of [4,5,6]){
    assert.deepEqual(move({x:size-1,y:0,dir:1},'F',[],size),{x:size-1,y:0,dir:1,error:'edge'});
    assert.deepEqual(move({x:0,y:size-1,dir:0},'F',[(size-2)*size],size),{x:0,y:size-1,dir:0,error:'wall'});
    assert.deepEqual(move({x:size-2,y:0,dir:1},'F',[],size),{x:size-1,y:0,dir:1});
  }
});
