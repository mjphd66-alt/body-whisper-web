(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const work = byId('work'), mode = byId('mode'), chapter = byId('chapter');
  const play = byId('play'), stop = byId('stop'), seek = byId('seek');
  const speech = window.speechSynthesis;
  const say = text => { byId('notice').textContent = text; };
  const chapters = () => medium === 'fixed' && book.parts ? book.parts : book.chapters;
  const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let book, medium, audio, cursor, voice, timer, ticker, generation = 0;
  let controlsVisible = true;
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      controlsVisible = entry.isIntersecting;
      byId('quick').hidden = !running || controlsVisible;
    }).observe(byId('controls'));
  }
  byId('quick').onclick = () => stop.click();
  let verdict, elapsed, since, started, skipped, running, finished;

  function status(value) {
    verdict = value;
    window.currentSample = Object.freeze({story: book.id, mode: medium, result: value});
    document.dispatchEvent(new Event('samplechange'));
  }
  function reset() {
    started = skipped = running = finished = false;
    elapsed = 0;
    since = null;
    status('none');
  }
  function freeze() {
    if (since !== null) elapsed += performance.now() - since;
    since = null;
  }
  function controls() {
    play.textContent = finished ? 'Replay' : running ? 'Pause' : started ? 'Resume' : 'Play';
    byId('quick').hidden = !running || controlsVisible;
    stop.disabled = !started && !skipped;
  }
  function highlight(index) {
    if (index === cursor) return;
    const rows = byId('lines').children;
    rows[cursor]?.removeAttribute('aria-current');
    cursor = index;
    rows[index].setAttribute('aria-current', 'true');
    byId('cue').textContent = book.lines[index];
    byId('position').textContent = 'Passage ' + (index + 1) + ' of ' + book.lines.length;
    chapter.selectedIndex = chapters().filter(([i]) => i <= index).length - 1;
    byId('meter').value = index;
  }
  function markSkipped() {
    skipped = true;
    if (started || verdict === 'complete') status('partial');
  }
  function markStarted() {
    running = started = true;
    if (since === null) since = performance.now();
    status('partial');
    controls();
  }

  // A finished run is playback evidence only. No listener identity or history.
  function updateRecording() {
    const s = audio.currentTime;
    seek.value = s;
    seek.setAttribute('aria-valuetext', time(s));
    byId('clock').textContent = time(s) + ' / ' + time(book.duration);
    highlight(Math.max(0, book.starts.filter(t => t <= s).length - 1));
  }
  function openRecording() {
    const a = document.createElement('audio');
    a.id = 'take';
    a.hidden = true;
    a.preload = 'metadata';
    byId('take').replaceWith(a);
    audio = a;
    const listen = (type, fn) => a.addEventListener(type, () => {
      if (a === audio) fn();
    });
    const fail = () => {
      freeze();
      if (started) markSkipped();
      running = false;
      play.disabled = seek.disabled = true;
      controls();
      say('Recording unavailable or mismatched. Extract all files, or choose Text only.');
    };
    listen('loadedmetadata', () => {
      if (!Number.isFinite(a.duration) || Math.abs(a.duration - book.duration) > 0.25) return fail();
      play.disabled = seek.disabled = false;
      seek.max = a.duration;
      updateRecording();
      say('Ready. Playback starts only when you press Play.');
    });
    listen('error', fail);
    listen('playing', () => {
      if (a.paused) return;
      if (a.muted || !a.volume || a.playbackRate !== 1) markSkipped();
      markStarted();
      say('Playing the fixed recording.');
    });
    listen('seeking', () => {
      if (!started && a.currentTime === 0) return;
      markSkipped();
      finished = false;
      controls();
    });
    listen('ratechange', markSkipped);
    listen('volumechange', () => { if (a.muted || !a.volume) markSkipped(); });
    listen('pause', () => {
      freeze();
      running = false;
      controls();
      if (started && !a.ended && !a.error) say('Paused.');
    });
    listen('waiting', freeze);
    listen('timeupdate', updateRecording);
    listen('ended', () => {
      freeze();
      running = false;
      finished = true;
      const spans = a.played;
      const covered = spans.length === 1 && spans.start(0) <= 0.08 &&
        spans.end(0) >= a.duration - 0.15 && elapsed / 1000 >= a.duration - 0.45;
      status(!started ? 'none' : !skipped && covered ? 'complete' : 'partial');
      controls();
      say(verdict === 'complete' ? 'Recording finished.' : 'End reached without a full play.');
    });
    a.src = book.file;
    updateRecording();
  }
  function seekTo(seconds) {
    if (!audio || seek.disabled) return;
    markSkipped();
    finished = false;
    audio.currentTime = Math.min(seconds, audio.duration);
    updateRecording();
    controls();
    say('Position changed. Stop and play from the beginning for a fresh run.');
  }
  seek.oninput = () => seekTo(Number(seek.value));

  function findVoice() {
    if (medium !== 'device' || running) return;
    voice = speech?.getVoices().find(v => v.localService && /^en(-|_|$)/i.test(v.lang));
    play.disabled = !voice;
    if (!voice) say('No local English voice detected. You can choose Text only.');
    else if (!started) say('Local English voice ready.');
  }
  function tick() {
    const ms = elapsed + (since === null ? 0 : performance.now() - since);
    byId('clock').textContent = time(ms / 1000) + ' elapsed';
  }
  function cancelSpeech() {
    ++generation;
    clearTimeout(timer);
    clearInterval(ticker);
    freeze();
    if (running && medium === 'device') speech.cancel();
    running = false;
  }
  function speak(index, token) {
    if (token !== generation) return;
    highlight(index);
    const words = new SpeechSynthesisUtterance(book.lines[index]);
    let began = false;
    words.voice = voice;
    words.lang = voice.lang;
    words.rate = 0.82;
    words.volume = 0.65;
    words.onstart = () => {
      if (token !== generation) return;
      began = true;
      clearTimeout(timer);
      markStarted();
      say('Reading on this device.');
    };
    const fail = () => {
      if (token !== generation) return;
      cancelSpeech();
      controls();
      say('Speech interrupted. Try again or choose Text only.');
    };
    words.onerror = fail;
    words.onend = () => {
      if (token !== generation) return;
      if (!began) return fail();
      if (index + 1 < book.lines.length) {
        timer = setTimeout(() => speak(index + 1, token), 1900);
      } else {
        running = false;
        cancelSpeech();
        tick();
        byId('meter').value = book.lines.length;
        finished = true;
        status(skipped ? 'partial' : 'complete');
        controls();
        say('Device reading ended.');
      }
    };
    timer = setTimeout(fail, 10000);
    try { speech.speak(words); } catch { fail(); }
  }
  function pause() {
    if (audio) audio.pause();
    if (medium === 'device' && running) {
      cancelSpeech();
      controls();
      say('Paused. Resume repeats this passage.');
    }
  }
  function jump(i) {
    if (medium === 'fixed') return seekTo(book.starts[i]);
    pause();
    if (medium === 'device') {
      markSkipped();
      finished = false;
      controls();
    }
    highlight(i);
    say(medium === 'text' ? 'Reading text only.' : 'Press Play or Resume to read from here.');
  }
  function rewind() {
    pause();
    if (audio && !audio.error) audio.currentTime = 0;
    reset();
    highlight(0);
    if (audio) updateRecording();
    else tick();
    controls();
  }
  stop.onclick = () => {
    const previous = verdict;
    rewind();
    if (previous !== 'none') status(previous);
    say('Stopped. Press Play for a new run.');
  };
  play.onclick = () => {
    if (running || (audio && !audio.paused)) return pause();
    if (finished) rewind();
    if (audio) {
      const a = audio;
      a.play().catch(error => {
        if (a === audio && error.name !== 'AbortError') say('Playback failed. Check the file and try again.');
      });
    } else if (medium === 'device' && voice) {
      running = true;
      controls();
      ticker = setInterval(tick, 300);
      speak(cursor, ++generation);
    }
  };
  function render() {
    pause();
    if (audio) {
      const old = audio;
      audio = null;
      old.removeAttribute('src');
      old.load();
    }
    medium = mode.value;
    book = window.readings[work.selectedIndex];
    const fixed = medium === 'fixed', text = medium === 'text';
    reset();
    cursor = -1;
    say('');
    play.disabled = seek.disabled = true;
    byId('transport').hidden = text;
    seek.hidden = !fixed;
    byId('meter').hidden = medium !== 'device';
    byId('meter').max = book.lines.length;
    const count = fixed ? book.starts.length : book.lines.length;
    byId('lines').replaceChildren(...book.lines.slice(0, count).map((line, i) => {
      const btn = document.createElement('button');
      btn.textContent = (fixed ? time(book.starts[i]) : i + 1) + ' · ' + line;
      btn.onclick = () => jump(i);
      return btn;
    }));
    chapter.replaceChildren(...chapters().filter(([i]) => i < count).map(([i, title]) =>
      new Option(title, i)));
    byId('navigate').hidden = chapter.options.length < 2;
    highlight(0);
    controls();
    const note = byId('note');
    if (fixed) {
      note.textContent = book.disclosure;
      byId('position').textContent = 'Passage 1 of ' + book.lines.length;
      openRecording();
    } else if (text) {
      note.textContent = 'Text only. No audio plays. Select a passage below to bring it into view.';
    } else {
      note.textContent = 'Synthetic English speech from this device. Speed and duration vary. Resume repeats the current passage.';
      tick();
      findVoice();
    }
  }
  function hasRecording(item) {
    return /^[A-Za-z0-9_-]{1,48}\.mp3$/.test(item.file) &&
      typeof item.disclosure === 'string' && item.disclosure.trim().length > 0 &&
      Number.isFinite(item.duration) && item.duration > 0 &&
      Array.isArray(item.starts) && item.starts[0] === 0 &&
      item.starts.length <= item.lines.length && item.starts.every((s, i, all) =>
        Number.isFinite(s) && s < item.duration && (!i || s > all[i - 1]));
  }
  function selectStory() {
    const next = window.readings[work.selectedIndex];
    document.querySelector('h1').textContent = next.title;
    document.querySelector('.deck').textContent = next.intro;
    const available = hasRecording(next);
    mode.options[0].disabled = !available;
    mode.options[0].textContent = available ? 'Fixed recording' : 'Fixed recording unavailable';
    mode.value = available ? 'fixed' : next.id === 'window' ? 'device' : 'text';
    render();
  }
  byId('library').hidden = window.readings.length === 1;
  work.replaceChildren(...window.readings.map(item => new Option(item.title, item.id)));
  chapter.onchange = () => jump(Number(chapter.value));
  work.onchange = selectStory;
  mode.onchange = render;
  speech?.addEventListener('voiceschanged', findVoice);
  window.addEventListener('pagehide', pause);
  selectStory();
})();