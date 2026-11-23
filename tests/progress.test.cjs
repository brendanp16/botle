const test=require('node:test');
const assert=require('node:assert/strict');
const {createStorage,sanitizeProgress}=require('../dist/progress.js');
const {LEVELS}=require('../dist/puzzle.js');

test('blocked storage retains independent snapshots for each level',()=>{
  const storage=createStorage(()=>{throw new Error('SecurityError')});
  const route={program:['F','L']};
  storage.set('easy',route);route.program.push('R');storage.set('hard',{program:['R']});
  assert.deepEqual(storage.get('easy'),{program:['F','L']});
  assert.deepEqual(storage.get('hard'),{program:['R']});
  assert.equal(storage.get('missing'),null);
});
test('quota failures use the latest in-memory value instead of stale disk data',()=>{
  const backend={getItem:()=>'{"program":["L"]}',setItem:()=>{throw new Error('QuotaExceededError')}};
  const storage=createStorage(()=>backend);
  storage.set('medium',{program:['F','F']});
  assert.deepEqual(storage.get('medium'),{program:['F','F']});
});
test('persistent records survive a new storage instance and observe other tabs',()=>{
  const values=new Map(),backend={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  const first=createStorage(()=>backend),second=createStorage(()=>backend);
  first.set('easy',{program:['F']});assert.deepEqual(second.get('easy'),{program:['F']});
  second.set('easy',{program:['L']});assert.deepEqual(first.get('easy'),{program:['L']});
  values.set('broken','{');assert.equal(first.get('broken'),null);
});
test('malformed and oversized saves cannot inject commands or invalid scores',()=>{
  for(const input of [null,false,7,'text',[]])assert.equal(sanitizeProgress(input,LEVELS.easy),null);
  const clean=sanitizeProgress({program:['<img src=x onerror=alert(1)>','F','L',{},'R',...Array(100).fill('F')],solved:true,solveLength:-9,attempts:Infinity,hintUsed:'yes'},LEVELS.easy);
  assert(clean.program.length<=LEVELS.easy.limit);assert(clean.program.every(command=>['F','L','R'].includes(command)));
  assert.equal(clean.solved,false);assert.equal(clean.solveLength,0);assert.equal(clean.attempts,0);assert.equal(clean.hintUsed,false);
  assert.equal(sanitizeProgress({solved:true,solveLength:0},LEVELS.medium).solved,false);
  assert.equal(sanitizeProgress({solved:true,solveLength:25},LEVELS.medium).solved,false);
});
test('valid legacy Medium progress remains usable',()=>{
  const record={program:['F','L'],solved:true,solveLength:13,attempts:2,hintUsed:false};
  assert.deepEqual(sanitizeProgress(record,LEVELS.medium),record);
});
