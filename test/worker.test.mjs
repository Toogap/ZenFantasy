// node --test test/  (no packages needed, Node 20+)
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { safeReturn, readCookie, b64url, unb64url } from '../worker/src/index.js';

const env = { YAHOO_CLIENT_ID: 'cid', YAHOO_CLIENT_SECRET: 'sec', ALLOWED_ORIGIN: 'https://toogap.github.io', APP_URL: 'https://toogap.github.io/ZenFantasy/' };
const W = 'https://zf.example.workers.dev';

test('safeReturn only allows the app page', () => {
  assert.equal(safeReturn('https://toogap.github.io/ZenFantasy/index.html?x=1#y', env), 'https://toogap.github.io/ZenFantasy/index.html');
  assert.equal(safeReturn('https://evil.com/ZenFantasy/', env), env.APP_URL);
  assert.equal(safeReturn('https://toogap.github.io/Other/', env), env.APP_URL);
  assert.equal(safeReturn('', env), env.APP_URL);
});

test('b64url round trip and cookie read', () => {
  const s = 'https://toogap.github.io/ZenFantasy/ ✓';
  assert.equal(unb64url(b64url(s)), s);
  assert.equal(readCookie('a=1; zf_state=abc.def; b=2', 'zf_state'), 'abc.def');
});

test('login redirects to Yahoo with state cookie', async () => {
  const r = await worker.fetch(new Request(`${W}/login?return=${encodeURIComponent(env.APP_URL)}`), env);
  assert.equal(r.status, 302);
  const loc = new URL(r.headers.get('location'));
  assert.equal(loc.origin + loc.pathname, 'https://api.login.yahoo.com/oauth2/request_auth');
  assert.equal(loc.searchParams.get('client_id'), 'cid');
  assert.equal(loc.searchParams.get('redirect_uri'), `${W}/callback`);
  const state = loc.searchParams.get('state');
  assert.match(r.headers.get('set-cookie'), new RegExp(`zf_state=${state}\\.`));
});

test('callback swaps code for tokens and returns to the page', async () => {
  const login = await worker.fetch(new Request(`${W}/login`), env);
  const state = new URL(login.headers.get('location')).searchParams.get('state');
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const realFetch = globalThis.fetch; let sent;
  globalThis.fetch = async (u, init) => { sent = { u, init }; return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 3600 })); };
  try {
    const r = await worker.fetch(new Request(`${W}/callback?code=C0DE&state=${state}`, { headers: { cookie } }), env);
    assert.equal(r.status, 302);
    const loc = r.headers.get('location');
    assert.ok(loc.startsWith(env.APP_URL + '#zf_auth='));
    const tok = JSON.parse(unb64url(loc.split('#zf_auth=')[1]));
    assert.equal(tok.a, 'AT'); assert.equal(tok.r, 'RT'); assert.ok(tok.e > Date.now());
    assert.equal(sent.u, 'https://api.login.yahoo.com/oauth2/get_token');
    assert.equal(sent.init.headers.authorization, 'Basic ' + btoa('cid:sec'));
    assert.match(String(sent.init.body), /grant_type=authorization_code/);
  } finally { globalThis.fetch = realFetch; }
});

test('callback rejects a wrong state', async () => {
  const r = await worker.fetch(new Request(`${W}/callback?code=x&state=bad`, { headers: { cookie: 'zf_state=good.' } }), env);
  assert.ok(r.headers.get('location').endsWith('#zf_err=state'));
});

test('proxy needs a token, passes GETs through, and sets CORS for the app only', async () => {
  const realFetch = globalThis.fetch; let sentUrl;
  globalThis.fetch = async (u) => { sentUrl = u; return new Response('<fantasy_content/>', { headers: { 'content-type': 'application/xml' } }); };
  try {
    const no = await worker.fetch(new Request(`${W}/api/users;use_login=1/games`, { headers: { origin: 'https://toogap.github.io' } }), env);
    assert.equal(no.status, 401);
    const ok = await worker.fetch(new Request(`${W}/api/league/466.l.2502/scoreboard;week=3`, { headers: { origin: 'https://toogap.github.io', authorization: 'Bearer abc.DEF-123' } }), env);
    assert.equal(ok.status, 200);
    assert.equal(sentUrl, 'https://fantasysports.yahooapis.com/fantasy/v2/league/466.l.2502/scoreboard;week=3');
    assert.equal(ok.headers.get('access-control-allow-origin'), 'https://toogap.github.io');
    const evil = await worker.fetch(new Request(`${W}/api/league/x`, { headers: { origin: 'https://evil.com', authorization: 'Bearer a' } }), env);
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
    const bad = await worker.fetch(new Request(`${W}/api/league/x?y=1%0A`, { headers: { authorization: 'Bearer a' } }), env);
    assert.equal(bad.status, 200); // query string is dropped, path is clean
    const enc = await worker.fetch(new Request(`${W}/api/league/x%0Ay`, { headers: { authorization: 'Bearer a' } }), env);
    assert.equal(enc.status, 400);
  } finally { globalThis.fetch = realFetch; }
});

test('refresh swaps a refresh token', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, init) => { assert.match(String(init.body), /grant_type=refresh_token&refresh_token=RT/); return new Response(JSON.stringify({ access_token: 'AT2', refresh_token: 'RT2', expires_in: 3600 })); };
  try {
    const r = await worker.fetch(new Request(`${W}/refresh`, { method: 'POST', body: JSON.stringify({ refresh_token: 'RT' }), headers: { origin: 'https://toogap.github.io' } }), env);
    const j = await r.json();
    assert.equal(j.a, 'AT2'); assert.equal(j.r, 'RT2');
  } finally { globalThis.fetch = realFetch; }
});
