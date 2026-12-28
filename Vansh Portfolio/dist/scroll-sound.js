// Soft air and film movement. A quiet, short gesture with a natural fade.
(() => {
  'use strict';
  const control = document.getElementById('scrollSound');
  const saved = 'vansh.scrollMute';
  let muted = false;
  try { muted = localStorage.getItem(saved) === '1'; } catch {}
  let context, texture, voice, activePage;
  function updateControl(){
    if (!control) return;
    const on = !muted && context?.state === 'running';
    control.setAttribute('aria-pressed', String(!!on));
    control.title = on ? 'Mute scroll sound' : 'Enable scroll sound';
  }
  function quiet(){
    if (!voice) return;
    const now = context.currentTime;
    voice.level.gain.cancelScheduledValues(now);
    voice.level.gain.setTargetAtTime(0, now, .009);
    voice.source.stop(now + .048);
    voice = null;
  }
  function unlock(){
    if (muted || document.hidden || context?.state === 'running') return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!context) {
        context = new Audio({latencyHint:'interactive'});
        context.addEventListener('statechange', updateControl);
      }
      if (context.state !== 'running') context.resume().then(updateControl).catch(() => {});
      updateControl();
    } catch {}
  }
  function makeTexture(){
    const rate = context.sampleRate;
    const result = context.createBuffer(2, Math.round(rate * 2.8), rate);
    const left = result.getChannelData(0), right = result.getChannelData(1);
    const rand = () => Math.random()*2 - 1;
    let body=0, air=0, low=0;
    for (let i=0;i<left.length;i++){
      const noise = rand();
      body += .038 * (noise - body);
      low += .007 * (body - low);
      air += .29 * (noise - air);
      const t = i/left.length;
      const flutter = .94 + .045*Math.sin(2*Math.PI*t*17) + .035*Math.sin(2*Math.PI*t*47);
      const center = (1.6*(body-low) + .33*(air-body))*flutter;
      const side = .107 * rand();
      left[i] = center + side;
      right[i] = center - side;
    }
    return result;
  }
  // A brief, rounded envelope per gesture. Momentum events don't retrigger it.
  let lastMove = -Infinity, lastStart = -Infinity;
  function move(page,speed,down){
    if (muted || document.hidden || context?.state !== 'running') return;
    const now = context.currentTime;
    const gap = now - lastMove;
    lastMove = now;
    if (gap < .19 || now-lastStart < .36) return;
    lastStart = now;
    activePage = page;
    const amount = Math.min(1, Math.sqrt(speed/2300));
    const peak = .014 + amount * .027;
    texture ||= makeTexture();
    const source=context.createBufferSource(), filter=context.createBiquadFilter(), level=context.createGain();
    source.buffer=texture;
    filter.type='lowpass';
    filter.Q.value=.45;
    // Darken the tail of the existing texture as the gesture settles.
    filter.frequency.setValueAtTime(610,now);
    filter.frequency.exponentialRampToValueAtTime(830+470*amount,now+.045);
    filter.frequency.exponentialRampToValueAtTime(390,now+.24);
    source.playbackRate.setValueAtTime((down ? .76 : .84)+amount*.13,now);
    source.playbackRate.exponentialRampToValueAtTime(down ? .61 : .70,now+.26);
    level.gain.setValueAtTime(0,now);
    level.gain.linearRampToValueAtTime(peak*.42,now+.014);
    level.gain.linearRampToValueAtTime(peak,now+.048);
    level.gain.exponentialRampToValueAtTime(peak*.35,now+.12);
    level.gain.exponentialRampToValueAtTime(.0001,now+.28);
    level.gain.linearRampToValueAtTime(0,now+.30);
    source.connect(filter).connect(level).connect(context.destination);
    source.onended=()=>{
      if (voice?.source===source) voice=null;
      source.disconnect();filter.disconnect();level.disconnect();
    };
    voice={source,level};
    source.start(now,Math.random()*2.45);
    source.stop(now+.31);
  }
  const engine = {unlock, move, stop(page){ if (page===activePage) quiet(); }};
  let fx=engine;
  try { if (parent !== window && parent.portfolioScrollAudio) fx=parent.portfolioScrollAudio; } catch {}
  window.portfolioScrollAudio=fx;
  if (control) {
    updateControl();
    control.addEventListener('click', () => {
      muted = !muted && context?.state === 'running';
      if (muted) quiet(); else unlock();
      try {localStorage.setItem(saved,muted?'1':'0')} catch {}
      updateControl();
    });
  }
  // Don't trigger on initial positioning, menu jumps, or the camera moving through a door.
  let until=0, prev=scrollY, stamp=0, dragging=false;
  const intent=()=>{until=performance.now()+1100};
  const passive={passive:true,capture:true};
  addEventListener('wheel',e=>{
    if(e.ctrlKey||!e.deltaY)return;
    if (performance.now()>until) fx.unlock();
    intent();
  },passive);
  addEventListener('touchstart',e=>{
    if(!control?.contains(e.target)) fx.unlock();
  },passive);
  addEventListener('touchmove',intent,passive);
  addEventListener('pointerdown',e=>{
    if(control?.contains(e.target))return;
    dragging=e.pointerType==='mouse' && e.clientX>=document.documentElement.clientWidth-12;
    if(e.pointerType==='mouse') fx.unlock();
  },passive);
  addEventListener('pointerup',e=>{
    dragging=false;
    if(!control?.contains(e.target)) fx.unlock();
  },passive);
  addEventListener('pointercancel',()=>{dragging=false},passive);
  addEventListener('keydown',e=>{
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (control?.contains(e.target) && (e.key===' ' || e.key==='Enter')) return;
    fx.unlock();
    if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))intent();
  },passive);
  addEventListener('click',e=>{
    if (e.target.closest('a,button') && !control?.contains(e.target)) {until=0;fx.stop(window)}
  },passive);
  addEventListener('scroll',()=>{
    const now=performance.now(),y=scrollY,dy=y-prev,dt=Math.min(65,Math.max(12,now-stamp));
    prev=y;stamp=now;
    if ((!dragging && now>until) || document.hidden || Math.abs(dy)<1) return;
    const speed=1000*Math.abs(dy)/dt;
    if (speed<42) return;
    until=now+380;
    fx.move(window,speed,dy>0);
  },{passive:true});
  function reset(){until=0;dragging=false;prev=scrollY;fx.stop(window)}
  addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',reset);
  addEventListener('message',e=>{if(e.origin===location.origin && e.data?.wall==='exit')reset()});
})();
