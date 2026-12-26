(() => {
  const el = id => document.getElementById(id);
  const play = el('play'), stop = el('stop'), meter = el('meter');
  const lines = Array.from(document.querySelectorAll('#script p'), p => p.textContent);
  const notice = message => { el('notice').textContent = message; };
  const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function state(mode) {
    play.textContent = mode === 'playing' ? 'Pause' : mode === 'paused' ? 'Resume' : 'Play';
    stop.disabled = mode === 'idle';
    if (mode === 'playing') document.dispatchEvent(new Event('preview'));
  }
  function line(index) {
    el('cue').textContent = lines[index];
    document.querySelectorAll('#script p').forEach((p, i) => {
      if (i === index) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });
  }

  // Only a separately assembled recording edition supplies this element.
  const take = el('take');
  if (take) {
    const starts = take.dataset.starts.split(',').map(Number);
    function update() {
      const s = take.currentTime;
      const length = take.duration;
      if (!Number.isFinite(length)) return;
      meter.max = length;
      meter.value = s;
      el('clock').textContent = time(s) + ' / ' + time(length);
      line(Math.max(0, starts.filter(t => t <= s).length - 1));
    }
    const failed = () => {
      state('idle');
      notice('Recording unavailable. Extract the complete folder or read the transcript.');
    };
    take.onloadedmetadata = () => { update(); play.disabled = false; };
    take.onerror = failed;
    if (take.error) failed();
    else if (take.readyState) take.onloadedmetadata();
    take.ontimeupdate = update;
    take.onplaying = () => { state('playing'); notice(''); };
    take.onpause = () => {
      if (take.currentTime && !take.ended) state('paused');
    };
    take.onended = () => { state('idle'); notice('End of preview.'); };
    play.onclick = () => take.paused ? take.play().catch(e => {
      if (e.name !== 'AbortError') failed();
    }) : take.pause();
    stop.onclick = () => {
      take.pause();
      take.currentTime = 0;
      update();
      state('idle');
      notice('Stopped.');
    };
    window.addEventListener('pagehide', () => take.pause());
    return;
  }

  const speech = window.speechSynthesis;
  let voice, index = 0, elapsed = 0, started, delay, ticker, epoch = 0, active = false;
  function findVoice() {
    if (!stop.disabled) return;
    voice = speech?.getVoices().find(v => v.localService && /^en(-|_|$)/i.test(v.lang));
    play.disabled = !voice;
    notice(voice ? 'Local synthetic English voice ready.' :
      'No local English voice detected. Read the transcript below instead.');
  }
  speech?.addEventListener('voiceschanged', findVoice);
  findVoice();

  function tick() {
    const ms = elapsed + (active ? performance.now() - started : 0);
    el('clock').textContent = time(ms / 1000);
  }
  function halt(paused, message) {
    ++epoch;
    clearTimeout(delay);
    clearInterval(ticker);
    if (active) {
      elapsed += performance.now() - started;
      active = false;
      speech.cancel();
    }
    if (!paused) {
      elapsed = index = meter.value = 0;
      line(0);
    }
    tick();
    state(paused ? 'paused' : 'idle');
    notice(message);
  }
  function next(run) {
    if (run !== epoch) return;
    if (index === lines.length) {
      tick();
      const total = el('clock').textContent;
      halt(false, 'Finished in ' + total + ' of playback on this device.');
      meter.value = lines.length;
      el('clock').textContent = total;
      line(lines.length - 1);
      return;
    }
    line(index);
    meter.value = index;
    const words = new SpeechSynthesisUtterance(lines[index]);
    words.voice = voice;
    words.lang = voice.lang;
    words.volume = 0.65;
    words.rate = 0.82;
    words.onstart = () => {
      if (run === epoch) {
        clearTimeout(delay);
        state('playing');
        notice('Line ' + (index + 1) + ' of ' + lines.length);
      }
    };
    const fail = () => {
      if (run === epoch) halt(false, 'Voice unavailable. Try again or read the transcript.');
    };
    delay = setTimeout(fail, 8000);
    words.onerror = fail;
    words.onend = () => {
      if (run !== epoch) return;
      clearTimeout(delay);
      if (++index === lines.length) next(run);
      else delay = setTimeout(() => next(run), 1900);
    };
    try { speech.speak(words); } catch { fail(); }
  }
  play.onclick = () => {
    if (active) return halt(true, 'Paused. Resume begins this line again.');
    started = performance.now();
    active = true;
    play.textContent = 'Pause';
    stop.disabled = false;
    ticker = setInterval(tick, 250);
    tick();
    next(++epoch);
  };
  stop.onclick = () => halt(false, 'Stopped.');
  window.addEventListener('pagehide', () => halt(false, ''));
})();