// Shared, gesture-unlocked audio for the five project doors.
(() => {
  const wall = document.querySelector('#works');
  if (!wall) return;
  const files = new Map(), buffers = new Map(), active = new Set();
  let ctx, preview, lastHover = -Infinity;
  function read(name) {
    if (!files.has(name)) {
      files.set(name, fetch('/sounds/' + name + '.mp3').then(r => {
        if (!r.ok) throw Error('Unavailable door sound');
        return r.arrayBuffer();
      }).catch(() => { files.delete(name); return null; }));
    }
    return files.get(name);
  }
  function buffer(name) {
    if (!buffers.has(name)) {
      buffers.set(name, read(name).then(bytes => {
        if (!bytes) throw Error('No audio data');
        return ctx.decodeAudioData(bytes.slice(0));
      }).catch(() => { buffers.delete(name); return null; }));
    }
    return buffers.get(name);
  }
  function unlock() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx ||= new Audio({latencyHint:'interactive'});
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      buffer('open'); buffer('passage'); buffer('close');
    } catch (_) { /* Door navigation works without audio. */ }
  }
  const near = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      near.disconnect();
      read('open'); read('passage'); read('close');
    }
  }, {rootMargin:'400px'});
  near.observe(wall);
  // Unlock on the original click, before any menu or scroll animation.
  document.addEventListener('click', e => {
    if (e.target.closest('.doorway,[data-door],#navList [data-i="1"],#navList [data-i="2"],#navList [data-i="3"],#navList [data-i="4"]')) unlock();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const node of active) node.stop();
  });
  async function play(name, index, reduced) {
    if (!ctx || document.hidden) return;
    const start = performance.now();
    const hover = name === 'hover';
    if (hover) {
      if (start - lastHover < 750 || active.size || ctx.state !== 'running') return;
      lastHover = start;
    }
    try {
      const audio = await buffer(hover ? 'open' : name);
      if (!audio || document.hidden || performance.now() - start > 500) return;
      if (hover && active.size) return;
      if (preview && !hover) { preview.stop(); preview = null; }
      const source = ctx.createBufferSource(), level = ctx.createGain();
      source.buffer = audio;
      source.connect(level).connect(ctx.destination);
      const film = name === 'passage';
      const offset = hover ? .215 : (film && reduced ? .635 : 0);
      const speed = film ? 1 : [1.015,.955,1.06,1,.975][index] || 1;
      source.playbackRate.value = speed;
      const length = hover ? .29 : (audio.duration - offset) / speed;
      const volume = hover ? .34 : film ? (reduced ? .30 : .44) : name === 'close' ? 1.32 : 1.7;
      const now = ctx.currentTime;
      level.gain.setValueAtTime(0,now);
      level.gain.linearRampToValueAtTime(volume,now+(hover || offset ? .035 : .004));
      level.gain.setValueAtTime(volume,now+length-(hover ? .085 : .042));
      level.gain.linearRampToValueAtTime(0,now+length);
      active.add(source);
      if (hover) preview = source;
      source.onended = () => {
        if (source === preview) preview = null;
        active.delete(source); source.disconnect(); level.disconnect();
      };
      source.start(now,offset,length*speed);
    } catch (_) { /* Keep the transition independent of audio availability. */ }
  }
  window.doorSound = { play, unlock };
})();
