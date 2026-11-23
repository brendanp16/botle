// A small DOM test double for exercising the real app controller and timers.
// Browser rendering and CSP enforcement are checked separately.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const BotPuzzle=require('../../dist/puzzle.js');
const BotProgress=require('../../dist/progress.js');
const root=path.join(__dirname,'../..');

function createHarness(options={}){
  const elements=new Map(),values=options.values??new Map(),timers=new Map(),intervals=[];
  let now=new Date(options.now??'2026-11-23T12:00:00Z').getTime(),timerId=0;
  let document;
  class Element{
    constructor(tag='div'){
      this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.listeners=new Map();this.style={setProperty(key,value){this[key]=value}};this.hidden=false;this.className='';this.textContent='';this._html='';
      this.classList={add:(...names)=>this.className=[...new Set([...this.className.split(' '),...names])].join(' '),remove:(...names)=>this.className=this.className.split(' ').filter(name=>!names.includes(name)).join(' '),toggle:(name,on)=>on?this.classList.add(name):this.classList.remove(name)};
    }
    set innerHTML(value){this._html=value;this.children=[]}
    get innerHTML(){return this._html}
    setAttribute(key,value){this.attributes[key]=String(value)}
    append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this)}
    querySelector(selector){
      const matches=node=>selector.startsWith('.')?node.className.split(' ').includes(selector.slice(1)):node.tagName.toLowerCase()===selector;
      const find=node=>{for(const child of node.children){if(matches(child))return child;const match=find(child);if(match)return match}return null};
      const found=find(this);if(found)return found;
      if(selector.startsWith('.')&&this._html.includes(`class="${selector.slice(1)}"`)){
        const child=new Element('span');child.className=selector.slice(1);this.append(child);return child;
      }
      return null;
    }
    addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,[]);this.listeners.get(name).push(fn)}
    dispatch(name,extra={}){const event={target:this,preventDefault(){},...extra};let result;for(const fn of this.listeners.get(name)??[])result=fn(event);return result}
    focus(){document.activeElement=this}
    select(){this.selected=true}
    getBoundingClientRect(){return{width:44,height:44,left:0,right:44,top:0,bottom:44}}
  }
  const markup=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
  for(const match of markup.matchAll(/<([a-z][\w-]*)[^>]*\bid="([^"]+)"[^>]*>/g))elements.set(match[2],new Element(match[1]));
  const commands=['F','L','R'].map(command=>{const element=new Element('button');element.dataset.command=command;return element});
  const levels=['easy','medium','hard'].map(level=>{const element=elements.get(`tab-${level}`);element.dataset.difficulty=level;const completion=new Element('span');completion.className='completion';element.append(completion);return element});
  const homeLevels=['easy','medium','hard'].map(level=>{const element=new Element('button');element.dataset.openLevel=level;const completion=new Element('span');completion.className='home-check';element.append(completion);return element});
  elements.get('run').append(new Element('span'));
  const eventTarget=new Element();
  document={
    body:new Element('body'),activeElement:null,hidden:false,
    getElementById:id=>elements.get(id)??null,
    createElement:tag=>new Element(tag),
    querySelectorAll:selector=>({'[data-command]':commands,'[data-difficulty]':levels,'[data-open-level]':homeLevels}[selector]??[]),
    querySelector:selector=>selector==='[data-command]'?commands[0]:null,
    addEventListener:(...args)=>eventTarget.addEventListener(...args)
  };
  const windowEvents=new Element(),location=new URL(options.url??'https://botle.test/index.html#easy');
  const entries=[location.href];let historyIndex=0;
  const history={
    replaceState(_state,_title,url){location.href=new URL(url,location).href;entries[historyIndex]=location.href},
    pushState(_state,_title,url){location.href=new URL(url,location).href;entries.splice(++historyIndex);entries.push(location.href)},
    back(){if(historyIndex===0)return;const previous=location.hash;location.href=entries[--historyIndex];windowEvents.dispatch('popstate');if(previous!==location.hash)windowEvents.dispatch('hashchange')}
  };
  const localStorage={
    getItem(key){if(options.denyStorage)throw new Error('SecurityError');return values.get(key)??null},
    setItem(key,value){if(options.denyStorage||options.denyWrites)throw new Error('QuotaExceededError');values.set(key,value)}
  };
  class TestDate extends Date{
    constructor(...args){super(...(args.length?args:[now]))}
    static now(){return now}
  }
  const context={BotPuzzle:{...BotPuzzle,dayKey:(date=new TestDate())=>BotPuzzle.dayKey(date)},BotProgress,document,history,location,localStorage,Date:TestDate,URL,
    navigator:{clipboard:{writeText:options.writeClipboard??(async()=>{})}},
    matchMedia:()=>({matches:options.reducedMotion??false}),
    setTimeout(fn,delay=0){const id=++timerId;timers.set(id,{at:now+delay,fn});return id},
    setInterval(fn){intervals.push(fn);return intervals.length},
    ResizeObserver:class{observe(){}},
    window:{addEventListener:(...args)=>windowEvents.addEventListener(...args)}
  };
  vm.runInNewContext(fs.readFileSync(path.join(root,'dist/app.js'),'utf8'),context,{filename:'app.js'});
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  return{
    elements,values,document,location,history,
    click:id=>elements.get(id).dispatch('click'),
    level:level=>levels.find(element=>element.dataset.difficulty===level).dispatch('click'),
    homeLevel:level=>homeLevels.find(element=>element.dataset.openLevel===level).dispatch('click'),
    command:command=>commands.find(element=>element.dataset.command===command).dispatch('click'),
    key:key=>eventTarget.dispatch('keydown',{key,target:document.body}),
    async advance(ms){
      const target=now+ms;
      for(;;){const next=[...timers].filter(([,timer])=>timer.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn();await flush()}
      now=target;await flush();
    },
    setDate:value=>now=new Date(value).getTime(),
    tick:()=>intervals.forEach(fn=>fn()),
    resume(){document.hidden=false;eventTarget.dispatch('visibilitychange')},
    storageEvent:()=>windowEvents.dispatch('storage'),
    flush
  };
}
module.exports={createHarness};
