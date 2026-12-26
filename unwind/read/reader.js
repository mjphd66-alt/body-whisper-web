(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const pad = n => String(n).padStart(2, '0');
  const stamp = s => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));
  const books = window.readings;
  if (!Array.isArray(books) || !books.length) return;

  // A score contains [reading seconds, space after the passage] for each line.
  // The short public exercise can also run from the plain text catalog.
  const scores = books.map(book => {
    const slots = book.score || book.lines.map(text =>
      [Math.max(6, Math.ceil(text.split(/\s+/).length * 0.75)), 4]);
    if (slots.length !== book.lines.length || slots.some(pair =>
      pair.length !== 2 || !pair.every(n => Number.isInteger(n) && n > 0))) {
      throw new Error('Incomplete rehearsal score');
    }
    const starts = [0];
    for (const [read, rest] of slots) starts.push(starts.at(-1) + read + rest);
    return {slots, starts, total: starts.at(-1)};
  });

  let book, score, index, elapsed, origin, timer = null, last = -1;
  let size = 2;
  const sizes = [1.4, 1.65, 1.95, 2.25, 2.6, 3];
  function resize(delta) {
    size = Math.min(sizes.length - 1, Math.max(0, size + delta));
    root.style.setProperty('--size', sizes[size] + 'rem');
    $('smaller').disabled = size === 0;
    $('larger').disabled = size === sizes.length - 1;
  }
  function stopClock() {
    clearInterval(timer);
    timer = null;
  }
  function paint() {
    const seconds = Math.floor(elapsed / 1000);
    const done = seconds >= score.total;
    if (done) stopClock();
    if (index !== last) {
      last = index;
      const ch = book.chapters.findLastIndex(([start]) => start <= index);
      $('chapter').selectedIndex = ch;
      $('passage').selectedIndex = index;
      $('section').textContent = pad(ch + 1) + '  /  ' + book.chapters[ch][1];
      $('number').textContent = pad(index + 1) + ' of ' + pad(book.lines.length);
      $('direction').textContent = book.notes?.[ch] || 'Leave a little space at the end of each thought.';
      $('words').textContent = book.lines[index];
      $('prev').disabled = index === 0;
      $('next').disabled = index === book.lines.length - 1;
    }
    const [read, rest] = score.slots[index];
    const left = score.starts[index] + read - seconds;
    $('phase').textContent = done ? 'End of reading' : left > 0 ?
      'Read · ' + left + 's  /  Rest · ' + rest + 's' : 'Leave space · ' + (left + rest) + 's';
    $('clock').textContent = stamp(seconds) + ' / ' + stamp(score.total);
    $('progress').value = seconds;
    $('reset').disabled = elapsed === 0 && timer === null;
    $('play').textContent = done ? 'Replay' : timer !== null ? 'Pause' : elapsed ? 'Resume' : 'Start';
    let message = 'Silent rehearsal · Follow your own pace or start the clock.';
    if (done) message = 'Finished. Take your time. Replay starts from the beginning.';
    else if (timer !== null) message = 'The next passage follows automatically. Pause whenever you like.';
    else if (elapsed) message = 'Paused. Read at your own pace or resume the clock.';
    if ($('status').textContent !== message) $('status').textContent = message;
  }
  function tick(force = false) {
    const before = Math.floor(elapsed / 1000);
    elapsed = Math.min(score.total * 1000, performance.now() - origin);
    if (!force && before === Math.floor(elapsed / 1000)) return;
    while (index + 1 < book.lines.length && elapsed >= score.starts[index + 1] * 1000) index++;
    paint();
  }
  function pause() {
    if (timer === null) return;
    stopClock();
    tick(true);
  }
  function toggle() {
    if (timer !== null) return pause();
    if (elapsed >= score.total * 1000) move(0);
    origin = performance.now() - elapsed;
    timer = setInterval(tick, 200);
    paint();
    if ($('leaf').getBoundingClientRect().bottom > window.innerHeight) {
      $('leaf').scrollIntoView({block: 'start'});
    }
  }
  function move(to) {
    if (to < 0 || to >= book.lines.length) return;
    stopClock();
    index = to;
    elapsed = score.starts[index] * 1000;
    paint();
  }
  function choose(n) {
    book = books[n];
    score = scores[n];
    last = -1;
    $('title').textContent = book.title;
    $('introText').textContent = book.intro;
    $('progress').max = score.total;
    $('chapter').replaceChildren(...book.chapters.map(([start, name], k) =>
      new Option(pad(k + 1) + ' · ' + name, start)));
    $('chapter').parentElement.hidden = book.chapters.length < 2;
    $('passage').replaceChildren(...book.lines.map((_, k) =>
      new Option(pad(k + 1) + ' · ' + stamp(score.starts[k]), k)));
    move(0);
  }
  $('book').replaceChildren(...books.map((b, i) => new Option(b.title, i)));
  $('bookLabel').hidden = books.length === 1;
  $('book').onchange = e => choose(e.target.selectedIndex);
  for (const id of ['chapter', 'passage']) $(id).onchange = e => move(Number(e.target.value));
  $('prev').onclick = () => move(index - 1);
  $('next').onclick = () => move(index + 1);
  $('reset').onclick = () => move(0);
  $('play').onclick = toggle;
  $('smaller').onclick = () => resize(-1);
  $('larger').onclick = () => resize(1);
  for (const [id, cls] of [['dim','dark'], ['focus','focus']]) {
    $(id).onclick = () => {
      $(id).setAttribute('aria-pressed', String(root.classList.toggle(cls)));
      if (id === 'focus') window.scrollTo(0, 0);
    };
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('button,select,summary,a,input')) return;
    if (![' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === ' ') { if (!e.repeat) toggle(); }
    else move(index + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  $('support').onclick = () => {
    let message = 'No local English voice confirmed. Continue with the silent reader or plain text.';
    if (navigator.onLine) {
      message = 'Disconnect first, then check again. No check was run.';
    } else {
      try {
        if (window.speechSynthesis?.getVoices().some(v => v.localService && /^en([-_]|$)/i.test(v.lang))) {
          message = 'Local English is listed. Playback is untested. This reader stays silent.';
        }
      } catch { /* Availability remains unconfirmed. */ }
    }
    $('availability').textContent = message;
  };
  resize(0);
  choose(0);
  $('missing').hidden = true;
  $('room').hidden = false;
})();