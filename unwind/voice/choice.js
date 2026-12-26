(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const save = el('save'), clear = el('clear'), feedback = el('feedback');
  const batch = document.body.dataset.lab;
  const lab = location.protocol === 'http:' && location.hostname === '127.0.0.1' &&
    /^[0-9a-f]{24}$/.test(batch);
  const fields = [el('options'), el('price')];
  const inputs = document.querySelectorAll('input[type=radio]');
  const selection = () => fields.map(f => f.querySelector(':checked')?.value);
  const label = ({story, mode, result}) => [
    window.readings.find(item => item.id === story)?.title,
    {fixed: 'Fixed recording', device: 'Device reading', text: 'Text only'}[mode],
    {complete: 'Finished from start', partial: 'Partial or skipped', none: 'No playback'}[result]
  ].join(' · ');
  const describe = ({sample, answer: [length, price]}) => label(sample) + ' · ' +
    length + ' min first · ' + (price === 'pair' ? 'Consider US$5' : 'Free only');
  let pending = null, current;
  function controls() {
    fields.forEach(f => { f.disabled = !!pending; });
    save.disabled = !!pending || !selection().every(Boolean);
    clear.disabled = false;
    clear.textContent = pending ? (lab ? 'Withdraw' : 'Clear') : 'No thanks';
  }
  inputs.forEach(input => {
    input.checked = false;
    input.onchange = controls;
  });
  function showContext() {
    const sample = window.currentSample;
    if (!pending && current && (sample.story !== current.story || sample.mode !== current.mode)) {
      reset('Story or mode changed. Please choose again.');
    }
    current = sample;
    el('context').textContent = 'Current sample · ' + label(sample);
  }
  document.addEventListener('samplechange', showContext);
  if (lab) {
    el('privacy').textContent = 'Optional local count. Add sends only the story, mode, playback category, two answers and temporary batch and undo keys to this computer. No accounts or play logs. The in-memory count lasts until shutdown. Withdraw before closing or reloading this tab or you lose your key.';
    save.textContent = 'Add to local count';
    el('lab').hidden = false;
    if (document.body.dataset.practice) el('privacy').prepend('Synthetic practice only. ');
  }
  function reset(message) {
    pending = null;
    inputs.forEach(input => { input.checked = false; });
    save.textContent = lab ? 'Add to local count' : 'Keep in this tab';
    controls();
    feedback.textContent = message;
  }
  let revision = 0;
  async function request(remove) {
    const {key, answer, sample} = pending;
    const operation = remove ? 'withdraw' :
      [sample.story, sample.mode, sample.result, ...answer].join('-');
    save.disabled = clear.disabled = true;
    el('counts').replaceChildren();
    ++revision;
    feedback.textContent = 'Checking the local counter…';
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 6000);
    try {
      const response = await fetch('/choice', {
        method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({batch, key, operation}), signal: abort.signal
      });
      const expected = remove ? 'withdrawn' : 'counted';
      if (!response.ok || await response.text() !== expected) throw Error();
      if (remove) return reset('Withdrawn from the local count.');
      feedback.textContent = 'Counted locally only. ' + describe(pending);
      save.textContent = 'Counted locally';
    } catch {
      feedback.textContent = 'Unconfirmed. ' + describe(pending) +
        '. Retry on this counter or withdraw. A restart clears the old count.';
      save.textContent = remove ? 'Withdrawal pending' : 'Retry same choice';
      save.disabled = remove;
    } finally {
      clearTimeout(timeout);
      clear.disabled = false;
      ++revision;
      el('counts').replaceChildren();
    }
  }
  save.onclick = () => {
    if (!pending) {
      try {
        pending = {key: lab ? crypto.randomUUID() : null, answer: selection(), sample: current};
      } catch {
        feedback.textContent = 'Cannot create an undo key. Nothing sent.';
        return;
      }
      controls();
    }
    if (!lab) {
      feedback.textContent = 'In this tab only. ' + describe(pending) + '. Nothing sent.';
      return;
    }
    request(false);
  };
  clear.onclick = () => {
    if (lab && pending) request(true);
    else reset('No choice recorded. Nothing sent.');
  };
  el('refresh').onclick = async () => {
    if (!lab) return;
    const id = ++revision;
    const target = el('counts');
    target.textContent = 'Reading local totals…';
    try {
      const response = await fetch('/totals', {credentials: 'omit', cache: 'no-store', redirect: 'error'});
      const result = await response.json();
      if (!response.ok || result.batch !== batch) throw Error();
      if (id !== revision) return;
      const rows = new Map();
      for (const [op, count] of Object.entries(result.bins)) {
        const [story, mode, state, length, price] = op.split('-');
        const key = label({story, mode, result: state}) + ' · ' + length + ' min first';
        if (!rows.has(key)) rows.set(key, {pair: 0, free: 0});
        rows.get(key)[price] = count;
      }
      target.textContent = (result.practice ? 'Synthetic practice' : 'Local voluntary responses') +
        ' · ' + (rows.size ? 'Snapshot' : 'No responses');
      for (const [key, row] of rows) {
        const item = document.createElement('p');
        item.textContent = key + ' · Consider US$5 ' + row.pair + ' / ' +
          (row.pair + row.free) + ' · Free only ' + row.free;
        target.append(item);
      }
    } catch {
      if (id === revision) target.textContent = 'Totals unavailable. No estimate shown.';
    }
  };
  showContext();
  controls();
})();