// A standalone build supplies the four static assets and the page template.
// Leave unconfigured until an approved origin AND a fresh approved DB exist.
const RELEASE_ORIGIN = '';
const FILES = /* embedded assets */ null;

const STATUS = `SELECT batch, end_minute FROM pilot
  WHERE singleton=1 AND scope=?1 AND accepting=1
    AND (SELECT count(*) FROM replies WHERE batch=pilot.batch) < capacity
    AND end_minute BETWEEN unixepoch()/60+1 AND unixepoch()/60+60`;

// One write statement. A retry can recover a receipt after the intake closes.
// A cancellation can arrive first. It takes a slot and cannot be reversed.
// Never recycle slots within a batch, even after a withdrawal.
const CHANGE = `INSERT INTO replies(batch, undo_digest, choice)
  SELECT batch, ?3, ?4 FROM pilot
  WHERE singleton=1 AND scope=?1 AND batch=?2
    AND end_minute BETWEEN unixepoch()/60+1 AND unixepoch()/60+60
    AND (
      EXISTS (SELECT 1 FROM replies WHERE batch=?2 AND undo_digest=?3)
      OR ((accepting=1 OR ?4='withdrawn')
        AND (SELECT count(*) FROM replies WHERE batch=?2) < capacity)
    )
  ON CONFLICT(batch, undo_digest) DO UPDATE SET choice=
    CASE WHEN excluded.choice='withdrawn' THEN 'withdrawn' ELSE replies.choice END
  RETURNING choice`;

const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow'
};
function reply(body, status = 200, type = 'text/plain') {
  return new Response(body, {status, headers: {...headers, 'Content-Type': type + '; charset=utf-8'}});
}

function scopeFor(url, env) {
  if (env.PRACTICE === true && url.protocol === 'http:' && url.hostname === '127.0.0.1') {
    return 'practice';
  }
  if (RELEASE_ORIGIN && env.PRACTICE === undefined && url.protocol === 'https:' &&
      url.origin === RELEASE_ORIGIN) return 'approved';
  return null;
}

async function parse(request) {
  if (request.headers.get('content-type') !== 'application/json' ||
      request.headers.has('content-encoding') || !request.body) return null;
  const reader = request.body.getReader();
  let raw = '';
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      if (value.length + raw.length > 176) {
        await reader.cancel();
        return null;
      }
      raw += String.fromCharCode(...value);
    }
    const data = JSON.parse(raw);
    // Require compact JSON. Duplicate members cannot survive re-serialization.
    if (!data || typeof data !== 'object' || JSON.stringify(data) !== raw ||
        Object.keys(data).sort().join(',') !== 'batch,choice,consent,key' ||
        data.consent !== true || typeof data.batch !== 'string' ||
        !/^[a-f0-9]{32}$/.test(data.batch) || typeof data.key !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(data.key) ||
        !['consider', 'free', 'pass', 'withdrawn'].includes(data.choice)) return null;
    return data;
  } catch {
    return null;
  }
}

async function change(request, db, scope) {
  const data = await parse(request);
  if (!data) return reply('invalid', 400);
  const input = new TextEncoder().encode(data.batch + '/' + data.key);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  const key = Array.from(digest, n => n.toString(16).padStart(2, '0')).join('');
  const row = await db.prepare(CHANGE).bind(scope, data.batch, key, data.choice).first();
  if (!row) return reply('unavailable', 409);
  if (row.choice === 'withdrawn') return reply('withdrawn');
  if (row.choice !== data.choice) return reply('conflict', 409);
  return reply('counted');
}

async function page(env, scope) {
  let active;
  if (env.DB && scope) {
    try {
      active = await env.DB.prepare(STATUS).bind(scope).first();
    } catch { /* The free chapter still works when storage is down. */ }
  }
  const label = scope === 'practice' ? 'Local rehearsal · Synthetic choices only · Not live'
    : scope === 'approved' ? 'Optional reader study · No sales' : 'Review copy · Not live · Choices closed';
  let attrs = '';
  if (active && /^[a-f0-9]{32}$/.test(active.batch) && Number.isSafeInteger(active.end_minute)) {
    attrs = ' data-batch="' + active.batch + '" data-end="' + active.end_minute + '"';
  }
  return reply(FILES['/'][1].replace('@@LABEL@@', label).replace('@@BATCH@@', attrs), 200, 'text/html');
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const scope = scopeFor(url, env);
      if (url.search) return reply('not found', 404);
      if (request.method === 'GET' && FILES && Object.hasOwn(FILES, path)) {
        if (path === '/') return await page(env, scope);
        const [mime, body] = FILES[path];
        return reply(body, 200, mime);
      }
      if (request.method !== 'POST' || path !== '/answer') return reply('not found', 404);
      if (!scope || !env.DB || request.headers.get('origin') !== url.origin) return reply('closed', 403);
      return await change(request, env.DB, scope);
    } catch {
      return reply('unavailable', 503);
    }
  }
};
