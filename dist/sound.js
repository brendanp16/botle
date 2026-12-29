/* Every sound is synthesised. Nothing plays until the player has touched something. */
(function(root){
  'use strict';
  function createSound(){
    let context=null,out=null,on=true,noise=null;
    function ready(){
      if(!on)return null;
      try{
        if(!context){
          const Context=root.AudioContext||root.webkitAudioContext;if(!Context)return null;
          context=new Context();out=context.createGain();out.gain.value=.32;out.connect(context.destination);
          noise=context.createBuffer(1,context.sampleRate,context.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        }
        if(context.state==='suspended')context.resume().catch(()=>{});
        return context;
      }catch{return null}
    }
    const hz=step=>261.63*2**(step/12);
    function tone(frequency,{at=0,length=.18,level=.5,type='sine',bend=1}={}){
      const c=ready();if(!c)return;
      const start=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
      o.type=type;o.frequency.setValueAtTime(frequency,start);if(bend!==1)o.frequency.exponentialRampToValueAtTime(frequency*bend,start+length);
      g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(level,start+.004);g.gain.exponentialRampToValueAtTime(.0001,start+length);
      o.connect(g).connect(out);o.start(start);o.stop(start+length+.02);
    }
    function hiss(frequency,{at=0,length=.2,level=.2,to=frequency,q=1}={}){
      const c=ready();if(!c)return;
      const start=c.currentTime+at,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
      s.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(frequency,start);f.frequency.exponentialRampToValueAtTime(to,start+length);
      g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(level,start+length*.5);g.gain.exponentialRampToValueAtTime(.0001,start+length);
      s.connect(f).connect(g).connect(out);s.start(start,Math.random()*.5,length+.02);
    }
    const PITCH={head:2093,body:1319,legs:1568,crab:740};
    return{
      set(value){on=value;if(!on&&context)context.suspend().catch(()=>{})},
      slide(seconds){hiss(500,{length:Math.max(.08,seconds),level:.16,to:1500,q:.8})},
      // Enamel on glass: a thud and a small ring, a little different every time.
      land(kind,cells){const f=PITCH[kind]*(.97+Math.random()*.06),force=Math.min(1,.4+cells*.15);tone(150,{length:.09,level:.55*force,bend:.5});if(kind==='crab')tone(f,{length:.05,level:.12,type:'square'});else{tone(f,{length:.16,level:.16*force});tone(f*2.41,{length:.08,level:.06*force})}},
      full(){tone(130,{length:.08,level:.35,bend:.7})},
      snap(joints){const base=joints>1?7:0;hiss(3000,{length:.04,level:.5});tone(hz(12+base),{length:.3,level:.35,type:'triangle'});tone(hz(16+base),{at:.07,length:.4,level:.35,type:'triangle'})},
      cork(){tone(280,{length:.12,level:.9,bend:3.2});hiss(1200,{at:.02,length:.16,level:.3,to:400})},
      tune(notes,at=0){notes.forEach((note,i)=>{const last=i===notes.length-1;tone(hz(note+12),{at:at+i*.13,length:last?.55:.2,level:.34,type:'triangle'});if(last)tone(hz(note+7),{at:at+i*.13,length:.5,level:.18,type:'triangle'})})},
      chirp(notes){notes.slice(0,2+Math.floor(Math.random()*2)).forEach((note,i)=>tone(hz(note+19),{at:i*.08,length:.1,level:.22,type:'square',bend:1.12}))},
      tap(){tone(620,{length:.05,level:.16,bend:.8})},
      back(){hiss(1400,{length:.12,level:.14,to:500})}
    };
  }
  root.BotleSound={createSound};
  if(typeof module!=='undefined')module.exports=root.BotleSound;
})(typeof globalThis!=='undefined'?globalThis:this);
