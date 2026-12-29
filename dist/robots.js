/* Who each robot is and how it is drawn. Every drawing is SVG text built from fixed pieces. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const D=node?require('./daily.js'):root.BotleDaily,C=node?require('./crews.js'):root.BotleCrews;
  const INK='#1e2a3f',BRASS='#f2b632';
  // main enamel, second colour, pop colour
  const PAINT=[['#e9533c','#ffe9c9','#ffc53d'],['#f4b41a','#35517a','#e9533c'],['#3db58e','#fff1d0','#e9533c'],['#4596e6','#ffe9c9','#ffc53d'],['#9f7fe0','#ffd9e8','#ffc53d'],['#f3819f','#2f6f73','#fff1d0'],['#f68a3a','#2e4a7d','#fff1d0'],['#1f9aa0','#ffd166','#f3819f'],['#f8f4e9','#e9533c','#4596e6'],['#8a4a86','#f4b41a','#3db58e']];
  const HEADS=['box','dome','round','tv','bucket','nut'],EYES=['round','visor','cyclops','odd','goggles'],TOPS=['antenna','sprout','propeller','cone','ears','knob','flag','bow','coil','key'],BODIES=['barrel','box','pear','bell','drum'],BADGES=['heart','dial','star','buttons','grille','keyhole','bolt','moon'],LEGS=['wheels','treads','spring','boots','tripod','unicycle'];
  const SCALE=[0,2,4,7,9,12,14,16];
  const pick=(list,random)=>list[Math.floor(random()*list.length)];

  function robot(key){
    const index=D.dayIndex(key),week=D.weekIndex(key),day=D.weekday(key),random=D.rng(D.seedOf(`robot:${key}`)),crewRandom=D.rng(D.seedOf(`crew:${week}`));
    const paints=D.shuffled(PAINT.length,crewRandom),tops=D.shuffled(TOPS.length,crewRandom),crewIndex=D.mod(week,C.CREWS.length),crew=C.CREWS[crewIndex],[job,line]=crew[day+1].split('|');
    return{
      key,number:index+1,name:C.NAMES[D.mod(index*47,C.NAMES.length)],job,line,crew:crew[0],sea:D.mod(crewIndex,7),
      handoff:C.HANDOFFS[D.mod(index*5,C.HANDOFFS.length)],
      look:{paint:paints[day],top:TOPS[tops[day]],head:pick(HEADS,random),eyes:pick(EYES,random),body:pick(BODIES,random),badge:pick(BADGES,random),legs:pick(LEGS,random)},
      tune:Array.from({length:5},(_,i)=>i===4?SCALE[5]:pick(SCALE,random))
    };
  }
  const botle={key:'botle',number:0,name:'Botle',job:'first of the bottled',line:'There I am. Thank you. I had been upside down since spring.',crew:'',sea:0,handoff:'',look:{paint:3,top:'antenna',head:'box',eyes:'round',body:'barrel',badge:'heart',legs:'wheels'},tune:[0,4,7,9,12]};

  const line=(d,width=5,color=INK,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  const shape=(d,fill,width=5)=>`<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const disc=(x,y,r,fill,width=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${width?` stroke="${INK}" stroke-width="${width}"`:''}/>`;
  const box=(x,y,w,h,r,fill,width=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${width?` stroke="${INK}" stroke-width="${width}"`:''}/>`;
  const shine=d=>line(d,5,'#fff',' opacity=".55"');

  const TOP={
    antenna:p=>line('M50 24V11')+disc(50,9,6.5,p[2]),
    sprout:()=>line('M50 24V12')+shape('M50 14C48 4 36 2 30 6c2 9 12 12 20 8Z','#6cc04a',4)+shape('M50 14c2-9 12-12 20-9-2 9-12 13-20 9Z','#8fd75f',4),
    propeller:p=>line('M50 24V12')+shape('M48 10C38 1 24 3 21 9c7 7 19 7 27 1Z',p[2],4)+shape('M52 10c10-9 24-7 27-1-7 7-19 7-27 1Z',p[1],4)+disc(50,10,4,BRASS,3),
    cone:p=>shape('M36 25 50 2l14 23Z',p[2])+line('M43 16l12 4',4,p[1]),
    ears:p=>shape('M20 32V8l18 17Z',p[1])+shape('M80 32V8L62 25Z',p[1]),
    knob:p=>box(38,16,24,10,4,p[1])+disc(50,10,7,BRASS),
    flag:p=>line('M42 25V3')+shape('M42 3h27l-7 7 7 7H42Z',p[2],4),
    bow:p=>shape('M50 14 30 4v20Z',p[2],4)+shape('M50 14 70 4v20Z',p[2],4)+disc(50,14,5,p[1],4),
    coil:p=>line('M50 25c-9 0-9-6 0-6s9-6 0-6-8-5 0-5',4)+disc(50,6,5,p[2],4),
    key:()=>line('M50 25V14',6)+shape('M50 15C40 15 32 12 32 7s10-4 18 2c8-6 18-7 18-2s-8 8-18 8Z',BRASS,4)
  };
  const HEAD={box:'M28 23h44q14 0 14 14v41q0 14-14 14H28q-14 0-14-14V37q0-14 14-14Z',dome:'M14 56q0-33 36-33t36 33v26q0 10-10 10H24q-10 0-10-10Z',round:'M50 23c25 0 37 15 37 35S73 92 50 92 13 78 13 58s12-35 37-35Z',tv:'M22 23h56q8 0 9 8l2 53q0 8-8 8H19q-8 0-8-8l2-53q1-8 9-8Z',bucket:'M19 23h62q6 0 6 6l-7 57q-1 6-7 6H27q-6 0-7-6l-7-57q0-6 6-6Z',nut:'M32 23h36q5 0 7 4l13 26q2 5 0 9L77 88q-2 4-7 4H30q-5 0-7-4L12 62q-2-4 0-9l13-26q2-4 7-4Z'};
  const EYE_AT={round:[[36,54,11],[64,54,11]],visor:[[37,54,10],[63,54,10]],cyclops:[[50,53,17]],odd:[[36,53,14],[67,56,8.5]],goggles:[[34,53,11.5],[66,53,11.5]]};
  function eye([x,y,r],style,mood){
    const glow=style==='visor',ink=glow?'#a8fff0':INK,white=glow?'none':'#fff',n=v=>Math.round(v*10)/10;
    if(mood==='ouch')return line(x<50?`M${n(x-r*.6)} ${n(y-r*.6)}l${n(r*1.2)} ${n(r*.6)}-${n(r*1.2)} ${n(r*.6)}`:`M${n(x+r*.6)} ${n(y-r*.6)}l-${n(r*1.2)} ${n(r*.6)} ${n(r*1.2)} ${n(r*.6)}`,5,ink);
    if(mood==='happy')return line(`M${n(x-r*.8)} ${n(y+r*.3)}q${n(r*.8)}-${n(r*1.2)} ${n(r*1.6)} 0`,5.5,ink);
    if(mood==='blink')return line(`M${n(x-r*.75)} ${y}h${n(r*1.5)}`,5,ink);
    if(mood==='dizzy')return(glow?'':disc(x,y,r,white,4))+line(`M${x} ${y}c${n(r*.3)}-${n(r*.4)} ${n(r*.6)} ${n(r*.1)} ${n(r*.3)} ${n(r*.4)}s-${n(r*.9)} ${n(r*.1)}-${n(r*.8)}-${n(r*.5)} ${n(r*.9)}-${n(r*.8)} ${n(r*1.2)}-${n(r*.1)}`,3.2,ink);
    const wide=mood==='wide',size=glow?(wide?r*.9:r*.65):(wide?r*.32:r*.52);
    return(glow?'':disc(x,y,wide?r*1.12:r,white,4))+`<g class="pupil" data-reach="${n(r-size-(glow?0:2))}">${disc(x,y,n(size),ink,0)}${glow?'':disc(n(x-size*.35),n(y-size*.4),n(size*.32),'#fff',0)}</g>`;
  }
  const MOUTH={calm:'M43 77q7 4 14 0',happy:'M39 74q11 13 22 0',ouch:'M40 79l5-4 5 4 5-4 5 4',dizzy:'M38 77q4-5 8 0t8 0 8 0',blink:'M44 77h12'};
  function face(look,mood='calm'){
    const p=PAINT[look.paint],light=look.head==='tv',ink=look.paint===9&&!light?'#fff1d0':INK;
    let back='';
    if(look.eyes==='visor')back=box(21,41,58,26,13,'#16314a',4);
    if(look.eyes==='goggles')back=line('M14 53h72',7)+disc(34,53,16,p[1],4)+disc(66,53,16,p[1],4);
    return back+EYE_AT[look.eyes].map(at=>eye(at,look.eyes,mood)).join('')+(mood==='wide'?`<ellipse cx="50" cy="78" rx="5.5" ry="6.5" fill="${ink}"/>`:line(MOUTH[mood]??MOUTH.calm,4.5,ink));
  }
  // Necks have one brass peg and hips have two steel ones, so a head sitting on legs
  // plainly does not fit.
  const STEEL='#dfe8f0',neckPeg=box(41,87,18,12,3,BRASS,4),neckHole=box(37,1,26,10,4,BRASS,4),hipPegs=box(27,86,12,13,3,STEEL,4)+box(61,86,12,13,3,STEEL,4),hipHoles=box(22,1,22,11,4,STEEL,4)+box(56,1,22,11,4,STEEL,4);
  function head(look,mood){
    const p=PAINT[look.paint];
    return neckPeg+TOP[look.top](p)+shape(HEAD[look.head],p[0])+(look.head==='tv'?box(20,32,60,52,12,p[1],4):'')+shine(look.head==='nut'?'M31 32h12':'M27 32h15')+`<g class="face">${face(look,mood)}</g>`;
  }
  const BODY={barrel:'M26 9h48q12 0 14 14 3 27 0 54-2 14-14 14H26q-12 0-14-14-3-27 0-54 2-14 14-14Z',box:'M24 9h52q10 0 10 10v62q0 10-10 10H24q-10 0-10-10V19q0-10 10-10Z',pear:'M36 9h28q9 0 12 10l11 44q5 28-19 28H32Q8 91 13 63l11-44q3-10 12-10Z',bell:'M32 9h36q10 0 11 12l5 46q1 8 5 14 4 10-7 10H18q-11 0-7-10 4-6 5-14l5-46Q22 9 32 9Z',drum:'M20 9h60q7 0 7 7v68q0 7-7 7H20q-7 0-7-7V16q0-7 7-7Z'};
  const BADGE={
    heart:p=>shape('M50 68C34 57 34 41 43 40q5 0 7 6 2-6 7-6c9 1 9 17-7 28Z',p[2],4),
    dial:p=>disc(50,53,16,'#fff',4)+line('M50 53l8-8',4,p[0]===PAINT[8][0]?p[1]:'#e9533c')+disc(50,53,2.5,INK,0),
    star:p=>shape('m50 36 5.5 11.5 12.5 1.700-9 9 2 12.500-11-6-11 6 2-12.500-9-9 12.500-1.700Z',p[2],4),
    buttons:p=>disc(50,34,5.5,p[2],4)+disc(50,53,5.5,p[2],4)+disc(50,72,5.500,p[2],4),
    grille:()=>line('M34 42h32M34 53h32M34 64h32',5),
    keyhole:()=>disc(50,48,8,INK,0)+`<path d="m46 50-4 19h16l-4-19Z" fill="${INK}"/>`,
    bolt:p=>shape('M55 34 37 57h11l-4 18 19-25H51Z',p[2],4),
    moon:p=>shape('M58 37a18 18 0 1 0 5 28A17 17 0 0 1 58 37Z',p[2],4)
  };
  function body(look){
    const p=PAINT[look.paint],arm=(x,flip)=>`<g class="arm ${flip?'arm-right':'arm-left'}">${box(x,30,12,34,6,p[1],4)}${disc(x+6,66,7,BRASS,4)}</g>`;
    const belly=look.badge==='grille'||look.badge==='buttons'||look.badge==='keyhole'?box(28,25,44,56,14,p[1],4):'';
    return hipPegs+arm(2,false)+arm(86,true)+shape(BODY[look.body],p[0])+(look.body==='drum'?line('M16 21h68M16 80h68',5,p[1]):'')+neckHole+belly+BADGE[look.badge](p)+shine('M24 20v12');
  }
  const LEG={
    wheels:p=>line('M30 34v24M70 34v24',8)+disc(29,72,19,INK)+disc(71,72,19,INK)+disc(29,72,10,p[2],0)+disc(71,72,10,p[2],0)+disc(29,72,3,INK,0)+disc(71,72,3,INK,0),
    treads:p=>line('M50 34v18',12)+box(9,50,82,42,21,INK)+[27,50,73].map(x=>disc(x,71,9,p[2],0)).join(''),
    spring:p=>line('M36 36h28L36 46h28L36 56h28L36 66h28',6)+shape('M22 92q0-20 28-20t28 20Z',p[1]),
    boots:p=>line('M33 34v30M67 34v30',9)+shape('M23 62h20v30H11q0-14 12-16Z',p[2])+shape('M77 62H57v30h32q0-14-12-16Z',p[2]),
    tripod:p=>line('M50 34v40M40 34 18 78M60 34l22 44',7)+disc(17,83,9,p[2])+disc(50,83,9,p[2])+disc(83,83,9,p[2]),
    unicycle:p=>line('M38 34v34M62 34v34',7)+disc(50,68,25,INK)+disc(50,68,15,p[2],0)+line('M50 55v26M37 68h26',3)+disc(50,68,4,INK,0)
  };
  const legs=look=>{const p=PAINT[look.paint];return LEG[look.legs](p)+box(17,8,66,26,11,p[0])+hipHoles+shine('M28 20h9')};
  const crab=`<g class="crab">${line('M22 66 10 74M24 76l-9 11M78 66l12 8M76 76l9 11',6)}${shape('M19 40C6 42 3 24 13 18q1 8 8 8 6-2 5-9c10 6 7 22-3 24Z','#e2683c')}${shape('M81 40c13 2 16-16 6-22q-1 8-8 8-6-2-5-9c-10 6-7 22 3 24Z','#e2683c')}${line('M40 44V30M60 44V30',5)}${shape('M50 40c24 0 33 14 33 26S68 86 50 86 17 78 17 66s9-26 33-26Z','#f08150')}${disc(40,28,8,'#fff',4)}${disc(60,28,8,'#fff',4)}<g class="pupil" data-reach="3">${disc(40,28,3.5,INK,0)}${disc(60,28,3.5,INK,0)}</g>${line('M43 68q7 5 14 0',4)}</g>`;
  const part=(kind,look,mood)=>kind==='head'?head(look,mood):kind==='body'?body(look):kind==='legs'?legs(look):crab;
  // A whole robot standing up. Drawn legs first so each part overlaps the one below.
  const standing=(look,mood='calm')=>`<svg class="bot" viewBox="-6 -4 112 286" aria-hidden="true" focusable="false"><g transform="translate(0 182)">${legs(look)}</g><g class="upper"><g transform="translate(0 92)">${body(look)}</g><g class="bot-head">${head(look,mood)}</g></g></svg>`;
  const portrait=(look,mood='calm')=>`<svg class="bot-portrait" viewBox="4 -2 92 100" aria-hidden="true" focusable="false">${head(look,mood)}</svg>`;
  const api={robot,botle,face,part,standing,portrait,PAINT,TOPS};
  if(node)module.exports=api;else root.BotleRobots=api;
})(typeof globalThis!=='undefined'?globalThis:this);
