// ZenFantasy sign-in helper: a tiny Cloudflare Worker.
//
// It does three jobs, and stores nothing:
//   GET  /login     -> sends the person to Yahoo's sign-in page
//   GET  /callback  -> Yahoo sends them back here; we swap the one-time code
//                      for tokens and hand those to the page (in the URL hash)
//   POST /refresh   -> swaps a refresh token for a fresh access token
//   GET  /api/...   -> passes read-only calls through to the Yahoo Fantasy API
//                      (Yahoo doesn't let browsers call it directly)
//
// Secrets and settings (set in Cloudflare, never in the repo):
//   YAHOO_CLIENT_ID      (secret)  from developer.yahoo.com
//   YAHOO_CLIENT_SECRET  (secret)  from developer.yahoo.com
//   ALLOWED_ORIGIN       (var)     the page's origin, e.g. https://toogap.github.io
//   APP_URL              (var)     where to send people after sign-in,
//                                  e.g. https://toogap.github.io/ZenFantasy/

const YAHOO_AUTH = 'https://api.login.yahoo.com/oauth2/request_auth';
const YAHOO_TOKEN = 'https://api.login.yahoo.com/oauth2/get_token';
const YAHOO_API = 'https://fantasysports.yahooapis.com/fantasy/v2/';
const STATE_COOKIE = 'zf_state';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      if (url.pathname === '/login' && request.method === 'GET') return login(request, env, url);
      if (url.pathname === '/callback' && request.method === 'GET') return await callback(request, env, url);
      if (url.pathname === '/refresh' && request.method === 'POST') return withCors(await refresh(request, env), cors);
      if (url.pathname.startsWith('/api/') && request.method === 'GET') return withCors(await proxy(request, env, url), cors);
      if (url.pathname === '/' ) return new Response('ZenFantasy sign-in helper is running.', { headers: { 'content-type': 'text/plain' } });
      return withCors(json({ error: 'not_found' }, 404), cors);
    } catch (e) {
      return withCors(json({ error: 'server_error', detail: String(e && e.message || e) }, 500), cors);
    }
  }
};

export function redirectUri(url) { return url.origin + '/callback'; }

function appUrl(env) {
  const u = env.APP_URL || (env.ALLOWED_ORIGIN ? env.ALLOWED_ORIGIN + '/' : '');
  if (!u) throw new Error('APP_URL is not set');
  return u;
}

// Only send people back to the page we serve (no open redirects).
export function safeReturn(ret, env) {
  const base = appUrl(env);
  if (!ret) return base;
  try {
    const r = new URL(ret), b = new URL(base);
    if (r.origin === b.origin && r.pathname.startsWith(b.pathname)) return r.origin + r.pathname;
  } catch (e) {}
  return base;
}

function login(request, env, url) {
  if (!env.YAHOO_CLIENT_ID) return json({ error: 'YAHOO_CLIENT_ID is not set' }, 500);
  const state = randomHex(16);
  const ret = safeReturn(url.searchParams.get('return'), env);
  const q = new URLSearchParams({
    client_id: env.YAHOO_CLIENT_ID,
    redirect_uri: redirectUri(url),
    response_type: 'code',
    language: 'en-us',
    state
  });
  const cookie = `${STATE_COOKIE}=${state}.${b64url(ret)}; Path=/callback; Max-Age=600; HttpOnly; Secure; SameSite=Lax`;
  return new Response(null, { status: 302, headers: { location: `${YAHOO_AUTH}?${q}`, 'set-cookie': cookie, 'cache-control': 'no-store' } });
}

async function callback(request, env, url) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const saved = readCookie(request.headers.get('cookie') || '', STATE_COOKIE);
  const [savedState, savedRet] = (saved || '').split('.');
  const ret = safeReturn(savedRet ? unb64url(savedRet) : '', env);
  const clear = `${STATE_COOKIE}=; Path=/callback; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
  const back = (frag) => new Response(null, { status: 302, headers: { location: `${ret}#${frag}`, 'set-cookie': clear, 'cache-control': 'no-store' } });
  if (url.searchParams.get('error')) return back('zf_err=' + encodeURIComponent(url.searchParams.get('error')));
  if (!code || !state || !savedState || state !== savedState) return back('zf_err=state');
  const tok = await tokenCall(env, { grant_type: 'authorization_code', code, redirect_uri: redirectUri(url) });
  if (!tok.access_token) return back('zf_err=token');
  return back('zf_auth=' + b64url(JSON.stringify(slimToken(tok))));
}

async function refresh(request, env) {
  let body = {};
  try { body = await request.json(); } catch (e) {}
  if (!body.refresh_token) return json({ error: 'missing_refresh_token' }, 400);
  const url = new URL(request.url);
  const tok = await tokenCall(env, { grant_type: 'refresh_token', refresh_token: body.refresh_token, redirect_uri: redirectUri(url) });
  if (!tok.access_token) return json({ error: 'refresh_failed' }, 401);
  return json(slimToken(tok));
}

async function proxy(request, env, url) {
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer [\w.\-~+/=]+$/.test(auth)) return json({ error: 'not_signed_in' }, 401);
  const path = url.pathname.slice('/api/'.length);
  // Read-only Fantasy API paths only: letters, digits and Yahoo's ; , = . _ - / characters.
  if (!/^[A-Za-z0-9;,=._\-/]+$/.test(path) || path.includes('..')) return json({ error: 'bad_path' }, 400);
  const r = await fetch(YAHOO_API + path, { headers: { authorization: auth, accept: 'application/xml' } });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/xml', 'cache-control': 'no-store' } });
}

async function tokenCall(env, params) {
  const basic = btoa(`${env.YAHOO_CLIENT_ID}:${env.YAHOO_CLIENT_SECRET}`);
  const r = await fetch(YAHOO_TOKEN, {
    method: 'POST',
    headers: { authorization: `Basic ${basic}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params)
  });
  try { return await r.json(); } catch (e) { return {}; }
}

export function slimToken(t) {
  return { a: t.access_token, r: t.refresh_token, e: Date.now() + (Number(t.expires_in) || 3600) * 1000 };
}

export function corsHeaders(request, env) {
  const origin = request.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400', vary: 'origin' };
  if (allowed.includes(origin)) h['access-control-allow-origin'] = origin;
  return h;
}

function withCors(res, cors) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(cors)) r.headers.set(k, v);
  return r;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export function readCookie(header, name) {
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function randomHex(n) {
  const a = new Uint8Array(n); crypto.getRandomValues(a);
  return [...a].map(x => x.toString(16).padStart(2, '0')).join('');
}

export function b64url(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function unb64url(s) {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch (e) { return ''; }
}
