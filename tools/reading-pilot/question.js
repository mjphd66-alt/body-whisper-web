(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {batch, end} = document.body.dataset;
  const deadline = Number(end) * 60000;
  const selected = () => document.querySelector('#picks input:checked')?.value;
  const expired = () => Date.now() >= deadline;
  if (!batch || !Number.isFinite(deadline) || expired()) return;
  if (!window.crypto?.randomUUID) {
    $('unavailable').textContent = 'This browser cannot submit safely. You can read without answering.';
    return;
  }

  let key = null, choice = null, pending = false, operation = null;
  let state = 'open';
  const tell = message => { $('receipt').textContent = message; };
  function display() {
    const open = state === 'open';
    $('picks').hidden = $('permission').hidden = !open;
    $('submit').hidden = $('skip').hidden = !open;
    $('submit').disabled = !selected() || !$('consent').checked;
    $('withdraw').hidden = pending || !key || operation === 'withdrawn';
    $('retry').hidden = pending || state !== 'uncertain';
    $('retry').textContent = operation === 'withdrawn' ? 'Retry withdrawal' : 'Retry same choice';
  }
  function expire() {
    if (pending || state === 'withdrawn' || state === 'expired') return;
    if (!expired()) {
      setTimeout(expire, Math.min(60000, deadline - Date.now() + 50));
      return;
    }
    const message = state === 'counted' ? 'Choice submitted.' :
      state === 'uncertain' ? 'Last action unconfirmed.' : 'Nothing sent.';
    key = null;
    state = 'expired';
    display();
    tell(message + ' This session has ended. Withdrawal has expired.');
  }
  function resetFields() {
    for (const input of document.querySelectorAll('#survey input')) input.checked = false;
  }
  async function send(next) {
    if (pending || !key || !next) return;
    if (expired()) return expire();
    pending = true;
    state = 'sending';
    operation = next;
    display();
    tell('Waiting for confirmation…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch('/answer', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({batch, choice: operation, consent: true, key}),
        credentials: 'omit', cache: 'no-store', mode: 'same-origin',
        redirect: 'error', signal: controller.signal
      });
      const result = await response.text();
      if (!response.ok) throw new Error();
      if (result === 'withdrawn') {
        state = 'withdrawn';
        key = null;
        tell('Withdrawn. No answer remains for this submission.');
      } else if (result === 'counted' && next !== 'withdrawn') {
        state = 'counted';
        tell('Choice submitted. Withdraw here before the deadline. No purchase was made.');
      } else throw new Error();
    } catch {
      state = 'uncertain';
      tell(next === 'withdrawn'
        ? 'Withdrawal failed to confirm. Your answer may still count. Retry before leaving.'
        : 'Submission failed to confirm. A reply may have been lost or intake may be closed. Retry the same choice or withdraw before leaving.');
    } finally {
      clearTimeout(timer);
      pending = false;
      display();
      if (expired()) expire();
    }
  }
  $('survey').onchange = () => {
    if (state === 'open') { display(); tell('Nothing sent.'); }
  };
  $('skip').onclick = () => {
    resetFields();
    display();
    tell('Skipped. Nothing sent or counted.');
  };
  $('submit').onclick = () => {
    if (state !== 'open' || !selected() || !$('consent').checked) return;
    if (expired()) return expire();
    if (!navigator.onLine && location.hostname !== '127.0.0.1') {
      return tell('Offline. Nothing sent. Reconnect to submit.');
    }
    choice = selected();
    key = crypto.randomUUID();
    resetFields();
    send(choice);
  };
  $('withdraw').onclick = () => send('withdrawn');
  $('retry').onclick = () => { if (state === 'uncertain') send(operation); };
  $('deadline').textContent = new Date(deadline).toLocaleString('en', {
    dateStyle: 'medium', timeStyle: 'short'
  }) + ' (device time)';
  $('survey').hidden = false;
  $('unavailable').hidden = true;
  resetFields();
  display();
  expire();
  window.addEventListener('pagehide', () => { key = null; resetFields(); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
})();
