(() => {
  const el = id => document.getElementById(id);
  const save = el('save'), clear = el('clear'), feedback = el('feedback');
  const batch = document.body.dataset.lab;
  const lab = location.protocol === 'http:' && location.hostname === '127.0.0.1' &&
    /^[0-9a-f]{24}$/.test(batch);
  const fields = [el('options'), el('price')];
  const inputs = document.querySelectorAll('input');
  const selection = () => fields.map(f => f.querySelector(':checked')?.value);
  const describe = ([minutes, price]) => minutes + ' min first · ' +
    (price === 'pair' ? 'Would consider US$5 for both' : 'Free only');
  let unlocked = false, pending = null;
  function ready() {
    if (unlocked) return;
    unlocked = true;
    feedback.textContent = 'Choose a length and a price response. Nothing sent.';
    controls();
  }
  function controls() {
    fields.forEach(f => { f.disabled = !unlocked || !!pending; });
    save.disabled = !unlocked || !selection().every(Boolean) || !!pending;
    clear.disabled = !unlocked || !selection().some(Boolean);
  }
  inputs.forEach(input => {
    input.checked = false;
    input.onchange = controls;
  });
  document.addEventListener('preview', ready);
  el('script').ontoggle = () => { if (el('script').open) ready(); };
  if (lab) {
    el('privacy').textContent = 'Local rehearsal only. Add sends two choices and a random undo key to this computer. The test counter keeps the choices and a digest of the key in memory until shutdown. Withdraw before closing or reloading this tab, which loses the key. No public submission or real demand count.';
    save.textContent = 'Add to local test';
  }
  function reset(message) {
    pending = null;
    inputs.forEach(input => { input.checked = false; });
    clear.textContent = 'Clear';
    save.textContent = lab ? 'Add to local test' : 'Keep in this tab';
    controls();
    feedback.textContent = message;
  }
  async function request(remove) {
    const {key, answer} = pending;
    const operation = remove ? 'withdraw' : answer.join('-');
    save.disabled = clear.disabled = true;
    feedback.textContent = 'Checking the local test counter…';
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
      if (remove) return reset('Withdrawn from this local test. Nothing sent outside.');
      feedback.textContent = 'Counted in this local test only. ' + describe(answer);
      save.textContent = 'Counted locally';
    } catch {
      feedback.textContent = 'Unconfirmed. Retry on the same running counter or withdraw. If it restarted, the old test is gone. No public submission.';
      save.textContent = remove ? 'Withdrawal pending' : 'Retry same choice';
      save.disabled = remove;
    } finally {
      clearTimeout(timeout);
      clear.disabled = false;
    }
  }
  save.onclick = () => {
    if (!pending) {
      try {
        pending = {key: lab ? crypto.randomUUID() : null, answer: selection()};
      } catch {
        feedback.textContent = 'Unable to create an undo key. Nothing sent.';
        return;
      }
      controls();
    }
    if (!lab) {
      feedback.textContent = 'In this tab only. ' + describe(pending.answer) + '. Nothing sent.';
      return;
    }
    clear.textContent = 'Withdraw';
    request(false);
  };
  clear.onclick = () => {
    if (lab && pending) request(true);
    else reset('Cleared. Nothing sent.');
  };
  controls();
})();