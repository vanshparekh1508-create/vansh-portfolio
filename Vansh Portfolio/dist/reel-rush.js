/* Reel Rush — original, dependency-free arcade game. */
(() => {
  'use strict';
  const root=document.querySelector('#reel-rush');
  if(!root)return;
  const find=s=>root.querySelector(s), stage=find('.rr-stage'),canvas=find('canvas');
  const c=canvas.getContext('2d');
  const sound=find('#rr-sound'), pause=find('#rr-pause'),action=find('.rr-action span');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const TAU=2*Math.PI,H=360,ink='#252221',cream='#e8e4e0',gold='#e5c995';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), pad=n=>String(n).padStart(2,'0');
  let W=720,px=160,mode='ready',score=0,best=0,take=1,passed=0;
  let visible=false,raf=0,prev=0,time=0,elapsed=0,distance=0,py=180,vy=0;
  let gates=[],bits=[],loaded=false,lastEnd=0,audio=null,muted=true,oldBest=0;
  const key='vansh.reelRush.best';
  try{best=Math.max(0,parseInt(localStorage.getItem(key),10)||0)}catch{}
  function stats(){
    find('#rr-score').textContent=pad(score);find('#rr-best').textContent=pad(best);
    find('#rr-take').textContent=pad(take);
  }
  function tone(freq,dur=.09,to=freq,delay=0){
    if(muted||!audio)return;
    const start=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
    o.type='triangle';o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(to,start+dur);
    g.gain.setValueAtTime(.001,start);g.gain.linearRampToValueAtTime(.13,start+.008);
    g.gain.exponentialRampToValueAtTime(.001,start+dur);o.connect(g).connect(audio.destination);
    o.start(start);o.stop(start+dur+.02);
  }
  function rect(ctx,x,y,w,h,fill){
    ctx.fillStyle=fill;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  const box=(...args)=>rect(c,...args);
  function poly(ctx,points,fill){
    ctx.fillStyle=fill;ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fill();
  }

  const photos=[];
  function loadFrames(){
    if(loaded)return;
    loaded=true;
    for(const name of ['camera','fashion','shoot','tea','on-set','gym']){
      const img=new Image();
      img.onload=()=>{
        const f=document.createElement('canvas');f.width=96;f.height=108;
        const ctx=f.getContext('2d'),s=Math.max(f.width/img.width,f.height/img.height);
        ctx.filter='grayscale(100%) contrast(1.08)';
        ctx.drawImage(img,(96-s*img.width)/2,(108-s*img.height)/2,s*img.width,s*img.height);
        photos.push(f);draw();
      };
      img.src='media/'+name+'.jpg';
    }
  }
  function rounded(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function circle(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  function timeline(d){
    c.save();
    for(let x=-(d%8);x<W;x+=8){
      c.globalAlpha=Math.min(.45,Math.max(0,Math.min(x,W-x)/110));
      box(x,337,1,Math.round(x+d)%40===0?6:3,cream);
    }
    for(let i=Math.floor(d/3);i<(W+d)/3;i++){
      const x=i*3-d,a=1+Math.abs(Math.sin(i*.13)*Math.cos(i*.043)*Math.sin(i*4.76))*11;
      c.globalAlpha=Math.min(1,Math.max(0,Math.min(x,W-x)/65));
      rounded(x,351-a*.5,1.65,a,.8,x<px?'#c4b0b0':'#696161');
    }
    c.globalAlpha=1;box(px,336,1,23,'#de8c7e');
    poly(c,[[px-3.5,332],[px+4.5,332],[px+4.5,336],[px+.5,340],[px-3.5,336]],'#de8c7e');
    c.restore();
  }
  function strip(x,end,top){
    const alpha=c.globalAlpha;
    const h=top?end:330-end;
    if(h<1)return;
    const y=top?0:end;
    c.save();c.beginPath();c.rect(x,y,44,h);c.clip();
    const fade=c.createLinearGradient(0,top?0:330,0,end);
    fade.addColorStop(0,'#90868100');fade.addColorStop(.74,'#a29a92');fade.addColorStop(1,'#d5c9bc');
    const cap=top?end-3:end;
    c.fillStyle=fade;c.fillRect(x,y,44,h);
    for(let v=top?end-10:end+5;v<y+h && v>y-6;v+=top?-9:9){
      for(let o of [2,37])rounded(x+o,v,5,4,1,'#171514');
    }
    for(let i=0;i<h/37;i++){
      const v=top?end-36-i*37:end+3+i*37;
      c.globalAlpha=alpha*.84*clamp((top?v+16:314-v)/Math.max(1,h*.65),.05,1);
      const frame=photos[(i+(top?0:2))%photos.length];
      box(x+8,v,28,33,ink);
      if(frame)c.drawImage(frame,x+8,v,28,33);
    }
    c.globalAlpha=alpha;box(x,cap,44,3,cream);c.restore()
  }
  function diamond(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(Math.PI/4);
    rounded(-8,-8,16,16,1.6,gold);rounded(-5,-5,10,10,.9,'#ad8751');
    rounded(-4,-4,8,8,.7,'#f3dcae');c.restore();
  }
  function drone(x,y,tilt,s){
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);
    for(const i of [-1,1]){
      const a=i*14,spin=6+Math.abs(Math.cos(time*27))*5;
      rounded(a-1.4,-12,2.8,9,1,cream);
      rounded(a-spin,-14,spin*2,2,1,'#c4b0b0');
      rounded(a-2,-15,4,4,2,cream);
      rounded(i*10-2,7,4,6,1.6,'#918886')
    }
    rounded(-18,-8,35,18,4,cream);rounded(-9,-10,12,5,2,cream);
    rounded(-15,-5,7,12,2,'#bbb2aa');circle(-11.5,-2,1.6,'#ab443a');
    circle(6,.5,10.5,cream);circle(6,.5,8.6,ink);circle(6,.5,6.6,'#928983');
    circle(6,.5,5.6,'#353234');circle(6,.5,3.7,'#171719');circle(4,-1,1.6,'#f7f2ec');
    circle(8.5,3,.8,'#c4b0b0');c.restore()
  }
  function draw(){
    c.clearRect(0,0,W,H);
    const idle=mode==='ready',small=matchMedia("(max-width:760px)").matches;
    const overlay=mode==='ended'||mode==='paused';
    if(overlay)c.globalAlpha=.16;
    if(idle){
      const scale=small?.65:.88;
      for(const side of [-1,1]){
        c.save();c.translate(W*(side===1?.94:.06),164);
        c.rotate(side*(small?.045:.09));c.scale(scale,1);c.translate(-22,-164);
        strip(0,side===1?121:91,true);strip(0,side===1?254:224,false);c.restore();
      }
      const dx=W*(small?.24:.213),cy=small?172:162;
      c.save();c.setLineDash([2,6]);c.lineWidth=1.25;c.strokeStyle='#b8aaa78a';
      c.beginPath();c.moveTo(0,cy+19);c.bezierCurveTo(dx*.46,cy+50,dx*.51,cy-21,dx,cy);c.stroke();
      c.restore();
      drone(dx,cy+Math.sin(time*2.5)*5,-.1+Math.sin(time*2.5)*.04,small?1.29:1.65);
      for(let i=0;i<3;i++)diamond(W*((small?.49:.746)+i*(small?.12:.054)),cy-20*Math.sin(i*1.55)+3*Math.sin(time*2.5+i),small?.86:1);
    }else{
      for(const g of gates){
        strip(g.x,g.y-g.half,true);strip(g.x,g.y+g.half,false);
        if(!g.collected)diamond(g.x+22,g.y,1);
      }
      for(const b of bits)box(b.x,b.y,Math.ceil(b.life*10),Math.ceil(b.life*10),b.color);
      drone(px,py,clamp(vy/790,-.28,.49),1);
    }
    c.globalAlpha=1;timeline(distance);
    const frames=Math.floor(elapsed*24);
    const t='00:'+pad(Math.floor(frames/1440))+':'+pad(Math.floor(frames/24)%60)+':'+pad(frames%24);
    if(clock.textContent!==t)clock.textContent=t;
  }
  const clock=find('.rr-time');
  function setMode(next){
    root.dataset.mode=mode=next;
    pause.disabled=next==='ready'||next==='ended';
    pause.title=next==='paused'?'Resume':'Pause';pause.setAttribute('aria-label',pause.title+' game');
    const title=find('.rr-title');
    if(next==='ready')title.innerHTML='Reel <span>Rush</span>';
    else title.textContent=next==='paused'?'Paused':next==='ended'?'Cut!':'';
    find('.rr-result').textContent=next==='ended'||next==='paused'?((score>oldBest&&next==='ended'?'New best':'Score')+'  '+pad(score)):'';
    const label={ready:'Start take',playing:'Fly up',paused:'Resume',ended:'Retake'}[next];
    action.textContent=label;stage.setAttribute('aria-label','Reel Rush · '+label);
    find('#rr-live').textContent=next==='ended'?'Cut! Score '+score+'. Best '+best+'. Press to retake.':label;
    prev=0;draw();wake();
  }
  function speed(){return Math.min(164,W*.46)*(1+Math.min(.32,passed*.018))}
  function addGate(x){
    const before=gates[gates.length-1];
    const half=Math.max(61,83-passed*1.35);
    const y=before?clamp(before.y+(Math.random()-.5)*132,half+22,315-half):169;
    gates.push({x,y,half,collected:false,cleared:false});
  }
  function lift(){vy=-240;tone(315,.085,620)}
  function start(){
    if(mode==='ended')take++;
    oldBest=best;score=0;passed=0;elapsed=0;py=182;vy=0;distance=0;
    bits=[];gates=[];addGate(Math.min(W-34,px+speed()*1.55));
    stats();lift();setMode('playing');
  }
  function award(n){
    score+=n;best=Math.max(score,best);stats();
    if(n===2){
      tone(695,.1,810);tone(988,.13,1230,.085);
      for(let j=0;j<14;j++)bits.push({x:px+15,y:py,vx:Math.cos(j*2.4)*88,vy:Math.sin(j*2.4)*86,life:.48,color:j%2?gold:cream});
    }else tone(520,.12,680)
  }
  function end(){
    if(score>oldBest)try{localStorage.setItem(key,String(score))}catch{}
    lastEnd=performance.now();tone(240,.27,73);setMode('ended')
  }
  function advance(dt){
    elapsed+=dt;
    const dx=speed()*dt;
    distance+=dx;vy=Math.min(vy+730*dt,395);py+=vy*dt;
    if(py<13||py>324){py=clamp(py,13,324);end();return}
    for(const g of gates){
      g.x-=dx;
      if(g.x<px+16 && g.x+44>px-15 && Math.abs(g.y-py)>g.half-11){end();return}
      if(!g.collected&&Math.abs(g.x+22-px)<23&&Math.abs(g.y-py)<20){g.collected=true;award(2)}
      if(!g.cleared&&g.x+44<=px-15){g.cleared=true;passed++;award(1)}
    }
    const last=gates[gates.length-1];
    const spacing=Math.max(170,Math.min(W*.61,244));
    if(last.x+spacing<=W+8)addGate(last.x+spacing);
    if(gates[0].x<-52)gates.shift();
    for(const b of bits){b.x+=(b.vx-40)*dt;b.y+=b.vy*dt;b.vy+=115*dt;b.life-=dt}
    bits=bits.filter(b=>b.life>0);
  }
  function tick(now){
    raf=0;if(!visible||document.hidden)return;
    let dt=prev?Math.min(.075,(now-prev)/1000):0;prev=now;time+=dt;
    if(mode==='playing'){
      while(dt>0 && mode==='playing'){const step=Math.min(dt,1/120);advance(step);dt-=step}
    }else if(mode==='ready'&&!reduced.matches)distance+=dt*17;
    draw();wake();
  }
  function wake(){
    if(visible&&!document.hidden&&!raf&&(mode==='playing'||(mode==='ready'&&!reduced.matches)))
      raf=requestAnimationFrame(tick);
  }
  function suspend(){if(mode==='playing')setMode('paused')}
  function toggle(){
    if(mode==='paused'){setMode('playing');stage.focus({preventScroll:true})}
    else suspend()
  }
  function act(){
    if(mode==='ended'&&performance.now()-lastEnd<330)return;
    if(mode==='playing')lift();
    else if(mode==='paused'){toggle();lift()}
    else start()
  }
  function resize(){
    const w=Math.max(225,Math.round(H*stage.clientWidth/Math.max(stage.clientHeight,1)));
    const dpr=Math.min(2,window.devicePixelRatio||1),cw=Math.round(stage.clientWidth*dpr),ch=Math.round(stage.clientHeight*dpr);
    if(w===W&&cw===canvas.width&&ch===canvas.height)return;
    const old=px;
    W=w;px=Math.round(Math.min(W*.245,215));canvas.width=cw;canvas.height=ch;c.setTransform(cw/W,0,0,ch/H,0,0);
    gates.forEach(g=>g.x+=px-old);
    suspend();draw();
  }
  sound.addEventListener('click',()=>{
    try{
      audio=audio||new (window.AudioContext||window.webkitAudioContext)();
      audio.resume();muted=!muted;
      sound.setAttribute('aria-pressed',String(!muted));sound.title=muted?'Turn sound on':'Mute sound';
      tone(690,.1,880)
    }catch{sound.disabled=true;sound.title='Audio unavailable'}
    if(mode==='playing')stage.focus({preventScroll:true})
  });
  pause.addEventListener('click',toggle);
  stage.addEventListener('click',act);
  // Lift on keydown, ignore OS key repeats and leave page scrolling alone elsewhere.
  stage.addEventListener('keydown',e=>{
    if(e.code==='Space'||e.key==='ArrowUp'||e.key==='Enter'){
      e.preventDefault();if(!e.repeat)act()
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!visible)return;
    if(e.key==='Escape'){suspend();return}
    if(e.target===stage&&e.code==='KeyP'){if(!e.repeat)toggle();return}
    if(e.code==='Space'&&(e.target===document.body||e.target===document.documentElement)){
      const r=stage.getBoundingClientRect();
      if(r.top>=40&&r.bottom<=innerHeight+4){
        e.preventDefault();if(!e.repeat){stage.focus({preventScroll:true});act()}
      }
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else wake()});
  addEventListener('blur',suspend);
  document.addEventListener('focusin',e=>{if(!root.contains(e.target))suspend()});
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(entry.intersectionRatio<.7)suspend();
    if(!visible&&document.activeElement===stage)stage.blur();
    if(visible){loadFrames();prev=0;wake()}
  },{threshold:[0,.7,1]});
  observer.observe(stage);
  new ResizeObserver(resize).observe(stage);
  reduced.addEventListener('change',wake);
  resize();stats();setMode('ready');
})();

