// A small DOM double that parses the real page and runs the real controller and timers.
// Layout, painting, pointer capture and CSP enforcement are checked in a browser instead.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../../dist'),VOID=new Set(['meta','link','br','input','img']);
const modules={BotleEngine:'engine',BotleBottles:'bottles',BotleDaily:'daily',BotleCrews:'crews',BotleRobots:'robots',BotleSession:'session'};

function createHarness(options={}){
  // Node re-reads TZ when it is assigned. Every page gets a known zone, whatever the machine uses.
  process.env.TZ=options.zone??'UTC';
  const values=options.values??new Map(),timers=new Map(),intervals=[],errors=[];
  let now=Date.parse(options.now??'2026-12-29T12:00:00Z'),timerId=0,document;
  class Element{
    constructor(tag='div'){
      this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.listeners=new Map();this.dataset={};this.text='';this.hidden=false;this.disabled=false;this.open=false;this.value='';
      this.style={setProperty(key,value){this[key]=value}};
      const names=()=>(this.attributes.class??'').split(/\s+/).filter(Boolean),write=list=>{this.attributes.class=[...new Set(list)].join(' ')};
      this.classList={add:(...more)=>write([...names(),...more]),remove:(...less)=>write(names().filter(n=>!less.includes(n))),toggle:(n,on=!names().includes(n))=>on?write([...names(),n]):write(names().filter(m=>m!==n)),contains:n=>names().includes(n)};
    }
    get className(){return this.attributes.class??''}set className(value){this.attributes.class=value}
    get id(){return this.attributes.id}
    setAttribute(key,value){this.attributes[key]=String(value);if(key.startsWith('data-'))this.dataset[key.slice(5)]=String(value);if(key==='hidden')this.hidden=true;if(key==='disabled')this.disabled=true}
    getAttribute(key){return this.attributes[key]??null}
    get textContent(){return this.text+this.children.map(child=>child.textContent).join('')}
    set textContent(value){this.children=[];this.text=String(value)}
    set innerHTML(html){
      this.children=[];this.text='';const stack=[this];
      for(const [,close,tag,attributes,self,text] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)){
        if(text){if(text.trim()){const node=new Element('#text');node.text=text;stack.at(-1).append(node)}continue}
        if(close){if(stack.at(-1).tagName!==tag.toUpperCase())throw new Error(`Unbalanced </${tag}> inside <${stack.at(-1).tagName}>`);stack.pop();continue}
        const node=new Element(tag);for(const [,name,value=''] of attributes.matchAll(/([\w:-]+)(?:="([^"]*)")?/g))node.setAttribute(name,value);
        stack.at(-1).append(node);if(!self&&!VOID.has(tag))stack.push(node);
      }
      if(stack.length!==1)throw new Error(`Unclosed <${stack.at(-1).tagName}>`);
    }
    append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this)}
    get all(){return this.children.flatMap(child=>[child,...child.all])}
    matches(selector){
      return selector.split(',').some(one=>{const parts=[...one.trim().matchAll(/(^[\w#-]+)|\.([\w-]+)|\[([\w-]+)(?:="?([^"\]]*)"?)?\]/g)];
        return parts.every(([,name,cls,attribute,value])=>(!name||(name.startsWith('#')?this.id===name.slice(1):this.tagName===name.toUpperCase()))&&(!cls||this.classList.contains(cls))&&(!attribute||(attribute in this.attributes&&(value===undefined||this.attributes[attribute]===value))))});
    }
    querySelectorAll(selector){return this.all.filter(node=>node.tagName!=='#TEXT'&&node.matches(selector))}
    querySelector(selector){return this.querySelectorAll(selector)[0]??null}
    closest(selector){let node=this;while(node&&!node.matches(selector))node=node.parent;return node??null}
    addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,[]);this.listeners.get(name).push(fn)}
    dispatch(name,extra={}){let result;const event={type:name,target:this,button:0,preventDefault(){},...extra};if(name==='click'&&this.onclick)result=this.onclick(event);for(const fn of this.listeners.get(name)??[])result=fn(event);return result}
    focus(){document.activeElement=this}select(){this.selected=true}showModal(){this.open=true}close(){this.open=false}setPointerCapture(){}
    getBoundingClientRect(){return{width:300,height:300,left:0,right:300,top:0,bottom:300}}
  }
  document=new Element('document');
  document.innerHTML=fs.readFileSync(path.join(dist,'index.html'),'utf8').replace(/<!doctype html>/i,'');
  Object.assign(document,{body:document.querySelector('body'),activeElement:null,getElementById:id=>document.all.find(node=>node.id===id)??null,createElement:tag=>new Element(tag),createElementNS:(_ns,tag)=>new Element(tag)});
  const windowEvents=new Element('window'),location=new URL(options.url??'https://botle.test/');
  const localStorage={getItem(key){if(options.denyStorage)throw new Error('SecurityError');return values.get(key)??null},setItem(key,value){if(options.denyStorage)throw new Error('SecurityError');values.set(key,value)}};
  class TestDate extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
  const quiet=new Proxy({},{get:()=>()=>{}});
  const context={document,location,localStorage,Date:TestDate,URL,Intl,console,
    BotleSound:{createSound:()=>quiet},
    history:{replaceState(_state,_title,url){location.href=new URL(url,location).href}},
    navigator:{clipboard:{writeText:options.writeClipboard??(async()=>{})}},
    matchMedia:query=>({matches:query.includes('reduced-motion')&&(options.reducedMotion??false)}),
    getComputedStyle:()=>({getPropertyValue:()=>'#0b5e66'}),
    setTimeout(fn,delay=0){const id=++timerId;timers.set(id,{at:now+delay,fn});return id},clearTimeout:id=>timers.delete(id),
    requestAnimationFrame(fn){if(options.noFrames)return 1;const id=++timerId;timers.set(id,{at:now+16,fn:()=>fn(now)});return id},
    setInterval(fn){intervals.push(fn);return intervals.length},
    window:{addEventListener:(...args)=>windowEvents.addEventListener(...args),scrollTo(){}}
  };
  for(const [name,file] of Object.entries(modules))context[name]=require(path.join(dist,`${file}.js`));
  const real=context.BotleDaily;context.BotleDaily={...real,dayKey:(date=new TestDate())=>real.dayKey(date),untilTomorrow:(date=new TestDate())=>real.untilTomorrow(date)};
  vm.runInNewContext(fs.readFileSync(path.join(dist,'app.js'),'utf8'),context,{filename:'app.js'});
  const flush=()=>new Promise(resolve=>setImmediate(resolve)),$=id=>document.getElementById(id);
  const app={
    $,values,document,location,flush,errors,
    text:id=>$(id).textContent,shown:id=>!$(id).hidden,
    click:id=>$(id).dispatch('click'),
    day:key=>document.querySelector(`[data-day="${key}"]`), // null when that day is not a button
    slot:index=>$('week').children[index].children[0],
    hash(value){location.hash=value;windowEvents.dispatch('hashchange')},resume(){document.hidden=false;document.dispatch('visibilitychange')},
    key:key=>document.dispatch('keydown',{key,target:document.body}),
    async advance(ms){
      const target=now+ms;
      for(;;){const next=[...timers].filter(([,timer])=>timer.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=Math.max(now,next[1].at);next[1].fn();await Promise.resolve()}
      now=target;await flush();
    },
    async play(route){for(const way of route){app.key({L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown'}[way]);await app.advance(700)}},
    swipe(dx,dy){const at={pointerId:1,clientX:150,clientY:150},b=$('bottle');b.dispatch('pointerdown',at);b.dispatch('pointermove',{...at,clientX:150+dx,clientY:150+dy});b.dispatch('pointerup',{...at,clientX:150+dx,clientY:150+dy})},
    setDate:value=>now=Date.parse(value),tick:()=>intervals.forEach(fn=>fn()),
    save:()=>JSON.parse(values.get('botle:v2')??'null')
  };
  return app;
}
module.exports={createHarness};
