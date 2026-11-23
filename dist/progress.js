/* Local progress is optional: retain an in-memory copy if storage is blocked. */
(function(root){
  'use strict';
  function createStorage(getBackend){
    const memory=new Map(),pending=new Set();
    return{
      get(key){
        let raw=memory.get(key)??null;
        if(!pending.has(key)){
          try{const stored=getBackend().getItem(key);if(stored!==null){raw=stored;memory.set(key,stored)}}catch{}
        }
        try{return raw===null?null:JSON.parse(raw)}catch{return null}
      },
      set(key,value){
        const raw=JSON.stringify(value);memory.set(key,raw);
        try{getBackend().setItem(key,raw);pending.delete(key)}catch{pending.add(key)}
      }
    };
  }
  function sanitizeProgress(value,config){
    if(!value||typeof value!=='object'||Array.isArray(value))return null;
    const solveLength=Number.isSafeInteger(value.solveLength)&&value.solveLength>=config.min&&value.solveLength<=config.limit?value.solveLength:0;
    return{
      program:Array.isArray(value.program)?value.program.slice(0,config.limit).filter(command=>command==='F'||command==='L'||command==='R'):[],
      attempts:Number.isSafeInteger(value.attempts)&&value.attempts>=0?value.attempts:0,
      solved:value.solved===true&&solveLength>0,
      solveLength,
      hintUsed:value.hintUsed===true
    };
  }
  const api={createStorage,sanitizeProgress};
  if(typeof module!=='undefined')module.exports=api;else root.BotProgress=api;
})(typeof globalThis!=='undefined'?globalThis:this);
