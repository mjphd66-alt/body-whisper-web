(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {lab, practice} = document.body.dataset;
  const local = location.protocol === 'http:' && location.hostname === '127.0.0.1' &&
    /^[a-f0-9]{24}$/.test(lab || '');
  const prefix = practice ? 'Synthetic practice only. ' : '';
  const radios = [...document.querySelectorAll('#answers input')];
  const selected = () => radios.find(r => r.checked)?.value;
  let key, submitted, withdrawing, busy;
  let revision = 0;
  const idle = () => {
    revision++;
    key = submitted = null;
    withdrawing = busy = false;
    radios.forEach(r => { r.checked = false; });
    $('answers').disabled = false;
    $('add').textContent = local ? 'Add to local count' : 'Try my choice';
    $('add').hidden = false;
    $('add').disabled = true;
    $('skip').textContent = 'Skip & clear';
    $('skip').hidden = false;
    $('undo').hidden = true;
    $('total').textContent = $('receipt').textContent = '';
  };
  const request = async (path, options = {}) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(path, {signal: controller.signal, cache: 'no-store',
        credentials: 'omit', mode: 'same-origin', redirect: 'error', ...options});
      if (!response.ok) throw new Error();
      return await response.text();
    } finally {
      clearTimeout(timeout);
    }
  };
  async function change(remove) {
    if (busy || !local || (!remove && (!selected() || withdrawing)) || (remove && !key)) return;
    if (!key) {
      if (!window.crypto?.randomUUID) {
        $('receipt').textContent = 'Local counting unavailable. Nothing sent.';
        return;
      }
      key = crypto.randomUUID();
      submitted = selected();
    }
    revision++;
    busy = true;
    $('counts').disabled = true;
    withdrawing = remove;
    $('answers').disabled = $('add').disabled = $('undo').disabled = true;
    $('skip').hidden = $('undo').hidden = true;
    $('receipt').textContent = 'Waiting for local confirmation…';
    $('total').textContent = '';
    try {
      const result = await request('/reading-choice', {method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({batch: lab, key, operation: remove ? 'withdraw' : submitted})});
      if (result !== (remove ? 'withdrawn' : 'counted')) throw new Error();
      if (remove) {
        idle();
        $('receipt').textContent = prefix + 'Withdrawn. No answer remains in this count.';
      } else {
        $('receipt').textContent = prefix + 'Added to this local count only.';
        $('undo').disabled = $('undo').hidden = false;
        $('add').hidden = true;
      }
    } catch {
      $('receipt').textContent = 'Unconfirmed. Retry the same action or withdraw before leaving. A response may still be counted.';
      $('add').textContent = 'Retry safely';
      $('add').hidden = remove;
      $('add').disabled = $('undo').hidden = $('undo').disabled = false;
    } finally {
      busy = false;
      $('counts').disabled = false;
      $('total').textContent = '';
    }
  }
  $('answers').onchange = () => {
    $('add').disabled = !selected();
    $('receipt').textContent = '';
  };
  $('add').onclick = () => {
    if (local) return change(false);
    if (!selected()) return;
    $('receipt').textContent = 'Choice shown in this tab only. Nothing sent or counted.';
    $('skip').textContent = 'Clear choice';
  };
  $('undo').onclick = () => change(true);
  $('skip').onclick = () => {
    idle();
    $('receipt').textContent = 'Cleared. Nothing sent or counted.';
  };
  $('counts').onclick = async () => {
    if (!local || busy) return;
    const version = ++revision;
    $('total').textContent = 'Checking…';
    try {
      const data = JSON.parse(await request('/reading-totals'));
      if (version !== revision) return;
      if (data.batch !== lab || data.practice !== Boolean(practice)) throw new Error();
      const {read3 = 0, free = 0, pass = 0} = data.bins;
      if (Object.keys(data.bins).some(k => !['read3','free','pass'].includes(k)) ||
          ![read3,free,pass].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error();
      $('total').textContent = prefix + 'Local text responses after withdrawals · ' +
        (read3 + free + pass) + ' total · US$3 ' + read3 + ' · Free ' + free + ' · No interest ' + pass +
        '. Counts reflect submitted answers only. They cannot establish unique readers, completion or sales.';
    } catch {
      if (version !== revision) return;
      $('total').textContent = 'No confirmed totals. Check this local session.';
    }
  };
  $('privacy').textContent = local ? prefix +
    'Only Add sends your answer to this computer. The local helper holds it and a random undo key digest in memory until stopped. Withdraw here before leaving. Closing the tab loses the undo key. Skip sends nothing.' :
    'Private rehearsal. No data leaves this tab. Clear or close to forget the choice. No totals are kept.';
  $('counts').hidden = !local;
  window.addEventListener('pageshow', () => { if (!key) idle(); });
  idle();
  $('trial').hidden = false;
})();