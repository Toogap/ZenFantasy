/* ZenFantasy: Sign in with Yahoo + live league data.
 *
 * Signed out (or no sign-in helper set up): the app reads the saved data.json,
 * exactly as before. Signed in: it pulls the person's own Yahoo NBA league
 * through the ZenFantasy sign-in helper (a Cloudflare Worker, see worker/) and
 * builds the same data shape the app already uses.
 *
 * Tokens stay in this browser's localStorage. Nothing is sent anywhere except
 * Yahoo (through the helper, which keeps nothing).
 */
(function (root) {
  'use strict';

  /* ================= tiny XML parser (works in browsers and Node) ================= */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const unent = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e.toLowerCase()] ?? m;
  });
  function parseXML(src) {
    const rootNode = { tag: '#root', attrs: {}, kids: [], text: '' };
    const stack = [rootNode];
    const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(src))) {
      const top = stack[stack.length - 1];
      if (m[1] !== undefined) top.text += m[1];
      else if (m[2]) { if (stack.length > 1) stack.pop(); }
      else if (m[3]) {
        const node = { tag: m[3].replace(/^.*:/, ''), attrs: {}, kids: [], text: '' };
        (m[4] || '').replace(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g, (_, k, __, a, b) => { node.attrs[k] = unent(a ?? b); });
        top.kids.push(node);
        if (!m[5]) stack.push(node);
      } else if (m[6] !== undefined) top.text += unent(m[6]);
    }
    return rootNode;
  }
  const kid = (n, tag) => (n && n.kids.find(k => k.tag === tag)) || null;
  const kids = (n, tag) => (n ? n.kids.filter(k => k.tag === tag) : []);
  const at = (n, path) => path.split('/').reduce((x, t) => kid(x, t), n);
  const txt = (n, path) => { const x = path ? at(n, path) : n; return x ? x.text.trim() : ''; };
  const num = (n, path) => { const v = parseFloat(txt(n, path)); return isFinite(v) ? v : 0; };
  function deep(n, tag, out = []) { if (!n) return out; for (const k of n.kids) { if (k.tag === tag) out.push(k); else deep(k, tag, out); } return out; }
  const teamIdOf = key => +String(key).split('.t.')[1] || 0;

  /* ================= Yahoo -> app data (pure functions) ================= */
  // Yahoo NBA stat ids (used when a league's settings don't name a stat).
  const SID = { GP: 0, MIN: 2, FGA: 3, FGM: 4, PTS: 12, REB: 15, AST: 16, ST: 17, BLK: 18, TO: 19, PF: 21 };
  const statVal = v => { v = String(v ?? '').trim(); if (!v || v === '-') return 0; if (v.includes(':')) { const [a, b] = v.split(':'); return +a + (+b || 0) / 60; } const f = parseFloat(v); return isFinite(f) ? f : 0; };

  function parseLeagues(doc) {
    return deep(doc, 'league').map(l => ({
      key: txt(l, 'league_key'), id: txt(l, 'league_id'), name: txt(l, 'name'), numTeams: num(l, 'num_teams'),
      scoringType: txt(l, 'scoring_type'), curWeek: num(l, 'current_week'), startWeek: num(l, 'start_week') || 1, endWeek: num(l, 'end_week'),
      startDate: txt(l, 'start_date'), endDate: txt(l, 'end_date'), season: txt(l, 'season'), finished: txt(l, 'is_finished') === '1'
    })).filter(l => l.key);
  }
  function parseMyTeams(doc) {
    const out = {};
    for (const t of deep(doc, 'team')) { const k = txt(t, 'team_key'); if (k) out[k.split('.t.')[0]] = { id: teamIdOf(k), name: txt(t, 'name') }; }
    return out;
  }
  function parseSettings(doc) {
    const s = deep(doc, 'settings')[0];
    const cats = {}, mods = {};
    if (s) {
      for (const st of kids(at(s, 'stat_categories/stats'), 'stat')) cats[txt(st, 'display_name') || txt(st, 'name')] = num(st, 'stat_id');
      for (const st of kids(at(s, 'stat_modifiers/stats'), 'stat')) mods[num(st, 'stat_id')] = num(st, 'value');
    }
    const rp = s ? kids(at(s, 'roster_positions'), 'roster_position') : [];
    return {
      cats, mods,
      usesPlayoff: s ? txt(s, 'uses_playoff') !== '0' : true,
      playoffStart: s ? num(s, 'playoff_start_week') : 0,
      numPlayoff: s ? num(s, 'num_playoff_teams') : 0,
      rosterN: rp.reduce((a, r) => a + (num(r, 'count') || 0), 0),
      draftTime: s ? num(s, 'draft_time') : 0
    };
  }
  function parseStandings(doc) {
    const teams = {};
    for (const t of deep(doc, 'team')) {
      const id = teamIdOf(txt(t, 'team_key')) || num(t, 'team_id'); if (!id) continue;
      const ts = kid(t, 'team_standings'), ot = at(ts, 'outcome_totals');
      teams[id] = { n: txt(t, 'name'), w: num(ot, 'wins'), l: num(ot, 'losses'), pf: num(ts, 'points_for') || num(t, 'team_points/total'), mv: num(t, 'number_of_moves'), key: txt(t, 'team_key'), mine: txt(t, 'is_owned_by_current_login') === '1' };
    }
    return teams;
  }
  function parseScoreboard(doc) {
    const games = [];
    for (const m of deep(doc, 'matchup')) {
      const ts = kids(kid(m, 'teams'), 'team'); if (ts.length < 2) continue;
      const side = t => [teamIdOf(txt(t, 'team_key')) || num(t, 'team_id'), Math.round(num(t, 'team_points/total') * 10) / 10];
      const [a, as] = side(ts[0]), [b, bs] = side(ts[1]);
      games.push([a, as, b, bs]);
    }
    const sb = deep(doc, 'scoreboard')[0];
    return { week: sb ? num(sb, 'week') : 0, games };
  }
  const INJ = { INJ: 'O', O: 'O', OUT: 'O', GTD: 'Q', DTD: 'D', SUSP: 'O', NA: 'O' };
  function bigHeadshot(u) { if (!u) return ''; const i = u.lastIndexOf('/https://'); return i >= 0 ? u.slice(i + 1) : u; }
  function parsePlayer(p) {
    const stats = {};
    for (const st of kids(at(p, 'player_stats/stats'), 'stat')) stats[num(st, 'stat_id')] = statVal(txt(st, 'value'));
    const own = kid(p, 'ownership');
    const st = txt(p, 'status');
    return {
      key: txt(p, 'player_key'), id: num(p, 'player_id'), name: txt(p, 'name/full'),
      tm: (txt(p, 'editorial_team_abbr') || '').toUpperCase(), pos: txt(p, 'display_position') || kids(kid(p, 'eligible_positions'), 'position').map(x => x.text.trim()).join(','),
      inj: st ? (INJ[st.toUpperCase()] || st) : '', slot: txt(p, 'selected_position/position'),
      hs: bigHeadshot(txt(p, 'headshot/url') || txt(p, 'image_url')),
      stats, hasStats: !!at(p, 'player_stats'),
      pct: at(p, 'percent_owned') ? num(p, 'percent_owned/value') : null,
      adp: at(p, 'draft_analysis') ? statVal(txt(p, 'draft_analysis/average_pick')) : null,
      ownType: own ? txt(own, 'ownership_type') : '', ownTeam: own ? teamIdOf(txt(own, 'owner_team_key')) : 0
    };
  }
  const parsePlayers = doc => deep(doc, 'player').map(parsePlayer).filter(p => p.id);
  function parseDraft(doc) {
    return deep(doc, 'draft_result').map(d => ({ pick: num(d, 'pick'), round: num(d, 'round'), team: teamIdOf(txt(d, 'team_key')), pid: +String(txt(d, 'player_key')).split('.p.')[1] || 0 }))
      .filter(d => d.pid).sort((a, b) => a.pick - b.pick);
  }
  function parseTransactions(doc) {
    return deep(doc, 'transaction').filter(t => !txt(t, 'status') || txt(t, 'status') === 'successful').map(t => ({
      type: txt(t, 'type'), ts: num(t, 'timestamp'),
      players: deep(kid(t, 'players'), 'player').map(p => { const d = kid(p, 'transaction_data'); return { pid: num(p, 'player_id'), type: txt(d, 'type'), srcType: txt(d, 'source_type'), dstType: txt(d, 'destination_type'), src: teamIdOf(txt(d, 'source_team_key')), dst: teamIdOf(txt(d, 'destination_team_key')) }; }),
      picks: deep(kid(t, 'picks'), 'pick').map(k => ({ round: num(k, 'round'), src: teamIdOf(txt(k, 'source_team_key')), dst: teamIdOf(txt(k, 'destination_team_key')) }))
    }));
  }

  // "YYMMDDHHMM" in the viewer's local time, the format history uses.
  function stamp(sec) {
    if (!sec) return '';
    const d = new Date(sec * 1000), p = n => String(n).padStart(2, '0');
    return p(d.getFullYear() % 100) + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
  }
  const short = n => { const s = String(n || '').replace(/^The\s+/i, '').trim(); return s.length > 14 ? s.split(/\s+/)[0] : s; };
  const r1 = v => Math.round(v * 10) / 10;

  /* Build {D, H, draft, hs} from parsed Yahoo pieces.
   * parts: {league, settings, teams, myTeam, weeks:[{week,games}], rosters:{teamId:[player]},
   *         fa:[player], wv:[player], season:{id:player}, avg:{id:player}, recent:{id:player},
   *         meta:{id:player}, draft:[...], tx:[...], now:Date} */
  function buildData(parts) {
    const { league: L, settings: S, teams } = parts;
    const now = parts.now || new Date();
    const ids = Object.keys(teams).map(Number).sort((a, b) => a - b);
    const cat = (name) => (S.cats[name] ?? SID[name]);
    const mods = Object.keys(S.mods).length ? S.mods : DEFAULT_MODS;
    const fpOf = st => Object.keys(mods).reduce((s, k) => s + (st[k] || 0) * mods[k], 0);

    // who owns whom
    const owner = {}, slot = {}, base = {};
    for (const t in parts.rosters) for (const p of parts.rosters[t]) { owner[p.id] = +t; slot[p.id] = p.slot; base[p.id] = p; }
    for (const p of parts.wv || []) if (!(p.id in owner)) { owner[p.id] = -1; base[p.id] = p; }
    for (const p of parts.fa || []) if (!(p.id in owner)) { owner[p.id] = 0; base[p.id] = p; }

    const rows = [], hs = {};
    for (const id of Object.keys(base).map(Number)) {
      const b = base[id], s = (parts.season[id] || {}).stats || {}, a = (parts.avg[id] || {}).stats || {}, rc = (parts.recent[id] || {}).stats || {};
      const m = parts.meta[id] || {};
      // games played: the GP stat if the league shows it, otherwise season total / season average
      let gp = s[cat('GP')] || 0;
      if (!gp) for (const k of [cat('PTS'), cat('MIN'), cat('REB')]) if (s[k] && a[k]) { gp = Math.round(s[k] / a[k]); break; }
      const tot = fpOf(s), pg = (k) => gp ? (s[cat(k)] || 0) / gp : (a[cat(k)] || 0);
      const fp = gp ? tot / gp : fpOf(a);
      const mpg = pg('MIN');
      let gpR = rc[cat('GP')] || 0;
      if (!gpR && rc[cat('MIN')] && mpg) gpR = Math.round(rc[cat('MIN')] / mpg);
      const fpR = gpR ? fpOf(rc) / gpR : 0, mpgR = gpR ? (rc[cat('MIN')] || 0) / gpR : 0;
      hs[id] = b.hs || m.hs || '';
      rows.push({ id, b, m, gp, fp, mpg, gpR, fpR, mpgR, s, pg });
    }
    // rest-of-season estimate (Yahoo's API has no NBA projections)
    const maxGP = Math.max(1, ...rows.map(r => r.gp));
    const left = Math.max(0, 82 - maxGP);
    const raw = rows.map(r => {
      const share = r.gp / maxGP, avail = r.gp > 0 ? Math.min(1, .25 + .75 * share) : 0;
      const pgp = r1(left * avail);
      const ppg = r.gpR >= 3 ? .6 * r.fp + .4 * r.fpR : r.fp;
      const pfp = Math.round(ppg * pgp);
      const pct = r.m.pct ?? r.b.pct ?? 0, adp = r.m.adp ?? r.b.adp;
      return [r.id, r.b.name, r.b.tm, r.b.pos || '', r.b.inj || '', owner[r.id], slot[r.id] || '', r.gp, r1(r.mpg), r1(r.fp),
        r1(r.pg('FGM')), r1(r.pg('FGA')), r1(r.pg('PTS')), r1(r.pg('REB')), r1(r.pg('AST')), r1(r.pg('ST')), r1(r.pg('BLK')), r1(r.pg('TO')), r1(r.pg('PF')),
        r.gpR, r1(r.mpgR), r1(r.fpR), pgp, pfp, adp ? Math.round(adp) : 999, Math.round(pct)];
    }).sort((x, y) => y[9] - x[9]);

    const N = ids.length;
    const regWeeks = S.usesPlayoff && S.playoffStart > 1 ? S.playoffStart - 1 : (L.endWeek || 19);
    const cur = L.curWeek || 1;
    const byWeek = {}; for (const w of parts.weeks || []) byWeek[w.week] = w.games;
    const weeks = []; for (let w = L.startWeek || 1; w < cur; w++) if (byWeek[w]) weeks.push(byWeek[w]);
    const D = {
      ts: now.toISOString(),
      updated: 'live ' + now.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
      seasonEnd: L.endDate || '2027-04-04',
      teams: Object.fromEntries(ids.map(t => [t, { n: teams[t].n, w: teams[t].w, l: teams[t].l, pf: r1(teams[t].pf), mv: teams[t].mv }])),
      weeks,
      cur: byWeek[cur] ? { week: cur, games: byWeek[cur] } : null,
      next: byWeek[cur + 1] ? { week: cur + 1, pairs: byWeek[cur + 1].map(g => [g[0], g[2]]) } : null,
      raw,
      // live-only extras the app reads when present
      me: parts.myTeam, short: Object.fromEntries(ids.map(t => [t, short(teams[t].n)])),
      regWeeks, po: S.numPlayoff || 6, rosterN: S.rosterN || 16,
      rounds: parts.draft && parts.draft.length ? Math.max(...parts.draft.map(d => d.round)) : 13,
      league: { key: L.key, name: L.name, scoring: Object.keys(S.mods).length ? 'H2H points' : 'categories (scored as points here)' },
      live: true, recentLabel: 'L30'
    };
    // draft + transaction history, same shape as history.json
    const draft = parts.draft || [];
    const H = {
      updated: D.updated, draftDate: stamp(S.draftTime),
      dr: draft.map(d => d.pid + ':' + d.team).join(','),
      tx: (parts.tx || []).slice().sort((a, b) => a.ts - b.ts).map(t => {
        const ds = stamp(t.ts);
        if (t.type === 'trade') {
          const recv = {};
          for (const p of t.players) if (p.dst) (recv[p.dst] = recv[p.dst] || [[], []])[0].push(p.pid);
          for (const k of t.picks) if (k.dst) (recv[k.dst] = recv[k.dst] || [[], []])[1].push(k.round);
          const sides = Object.keys(recv).map(Number).map(team => [team, recv[team][0], recv[team][1]]);
          return sides.length === 2 ? [ds, 't', sides] : null;
        }
        const team = (t.players.find(p => p.type === 'add') || {}).dst || (t.players.find(p => p.type === 'drop') || {}).src || 0;
        const moves = t.players.map(p => p.type === 'add' ? `a${p.pid}:${p.srcType === 'waivers' ? 'W' : 'F'}` : p.type === 'drop' ? `d${p.pid}:${p.dstType === 'waivers' ? 'TW' : 'F'}` : null).filter(Boolean);
        return moves.length ? [ds, team, moves] : null;
      }).filter(Boolean)
    };
    const DRT = ids.map(t => teams[t].n);
    const DRF = {}; draft.forEach(d => { DRF[d.pid] = [d.round, d.pick, ids.indexOf(d.team)]; });
    return { D, H, draft: { t: DRT, f: DRF }, hs };
  }
  // Long Island's Finest Fantasy scoring, used only if a league has no point values (category league).
  const DEFAULT_MODS = { 3: -0.5, 4: 0.5, 12: 1, 15: 1, 16: 1.5, 17: 2, 18: 2, 19: -1, 21: -0.5 };

  const ZFY = { parseXML, parseLeagues, parseMyTeams, parseSettings, parseStandings, parseScoreboard, parsePlayers, parseDraft, parseTransactions, buildData, statVal, bigHeadshot };
  if (typeof module !== 'undefined' && module.exports) { module.exports = ZFY; return; }

  /* ================= browser: sign-in, loading, UI ================= */
  const W = String(root.ZF_WORKER_URL || '').replace(/\/+$/, '');
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem('zf_' + k)); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('zf_' + k) : localStorage.setItem('zf_' + k, JSON.stringify(v)); } catch (e) {} } };
  const ZF = root.ZF = { y: ZFY, hs: {}, live: false, W };
  const savedData = () => fetch('data.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  const savedHist = () => fetch('history.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);

  // Use Yahoo headshots for players the repo has no picture for (runs before the app's own image handlers).
  document.addEventListener('error', e => {
    const t = e.target; if (!t || t.tagName !== 'IMG' || t.dataset.zfy) return;
    const m = (t.getAttribute('src') || '').match(/hs\/(?:lg\/)?(\d+)\.webp/); if (!m || !ZF.hs[m[1]]) return;
    t.dataset.zfy = '1'; t.src = ZF.hs[m[1]]; e.stopImmediatePropagation();
  }, true);

  // Sign-in result comes back in the URL hash.
  let flash = '';
  (function readHash() {
    const h = location.hash || '';
    const a = h.match(/zf_auth=([\w-]+)/), er = h.match(/zf_err=([\w%.-]+)/);
    if (!a && !er) return;
    if (a) { try { const j = JSON.parse(decodeURIComponent(escape(atob(a[1].replace(/-/g, '+').replace(/_/g, '/'))))); if (j.a) { LS.set('tok', j); LS.set('league', null); flash = 'Signed in with Yahoo'; } } catch (e) { flash = 'Sign-in failed, try again'; } }
    if (er) flash = er[1] === 'access_denied' ? 'Sign-in canceled' : 'Sign-in failed, try again';
    history.replaceState(null, '', location.pathname + location.search);
  })();

  async function token(force) {
    let t = LS.get('tok'); if (!t) throw new Error('signed_out');
    if (force || !t.e || t.e - Date.now() < 60e3) {
      const r = await fetch(W + '/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: t.r }) });
      if (!r.ok) { LS.set('tok', null); throw new Error('signed_out'); }
      const n = await r.json(); t = { a: n.a, r: n.r || t.r, e: n.e }; LS.set('tok', t);
    }
    return t;
  }
  async function api(path) {
    let t = await token();
    let r = await fetch(W + '/api/' + path, { headers: { authorization: 'Bearer ' + t.a } });
    if (r.status === 401) { t = await token(true); r = await fetch(W + '/api/' + path, { headers: { authorization: 'Bearer ' + t.a } }); }
    if (!r.ok) throw new Error('Yahoo said ' + r.status + ' for ' + path.split(';')[0]);
    return parseXML(await r.text());
  }
  async function pool(jobs, n = 4) { const out = new Array(jobs.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, async () => { while (i < jobs.length) { const k = i++; out[k] = await jobs[k](); } })); return out; }
  const soft = p => p.catch(() => null);

  async function myLeagues() {
    const [lg, tm] = await Promise.all([api('users;use_login=1/games;game_keys=nba/leagues'), api('users;use_login=1/games;game_keys=nba/teams')]);
    const mine = parseMyTeams(tm);
    return parseLeagues(lg).map(l => ({ ...l, myTeam: mine[l.key] ? mine[l.key].id : 0 }));
  }

  async function loadLeague(sel, progress) {
    const lk = sel.key, gk = lk.split('.l.')[0];
    progress('Reading league settings');
    const [lgDoc, setDoc, stDoc] = await Promise.all([api(`league/${lk}`), api(`league/${lk}/settings`), api(`league/${lk}/standings`)]);
    const league = parseLeagues(lgDoc)[0] || sel, settings = parseSettings(setDoc), teams = parseStandings(stDoc);
    const ids = Object.keys(teams).map(Number);
    const myTeam = sel.team || sel.myTeam || (ids.find(t => teams[t].mine)) || ids[0];
    progress('Reading matchups');
    const wks = []; for (let w = league.startWeek || 1; w <= Math.min(league.endWeek || 99, (league.curWeek || 1) + 1); w++) wks.push(w);
    const weeks = (await pool(wks.map(w => () => soft(api(`league/${lk}/scoreboard;week=${w}`))))).filter(Boolean).map(parseScoreboard);
    progress('Reading rosters');
    const rosterDocs = await pool(ids.map(t => () => api(`team/${teams[t].key || lk + '.t.' + t}/roster/players`)));
    const rosters = {}; ids.forEach((t, i) => { rosters[t] = parsePlayers(rosterDocs[i]); });
    progress('Reading free agents');
    const faDocs = await pool([0, 25, 50, 75].map(s => () => soft(api(`league/${lk}/players;status=FA;sort=AR;start=${s};count=25`))).concat([() => soft(api(`league/${lk}/players;status=W;sort=AR;start=0;count=25`))]));
    const fa = faDocs.slice(0, 4).filter(Boolean).flatMap(parsePlayers), wv = faDocs[4] ? parsePlayers(faDocs[4]) : [];
    const keys = [...new Set([...Object.values(rosters).flat(), ...fa, ...wv].map(p => p.key || `${gk}.p.${p.id}`))];
    const chunks = []; for (let i = 0; i < keys.length; i += 25) chunks.push(keys.slice(i, i + 25).join(','));
    const grab = async (suffix, label) => { progress(label); const docs = await pool(chunks.map(c => () => soft(api(`league/${lk}/players;player_keys=${c}${suffix}`)))); const m = {}; docs.filter(Boolean).flatMap(parsePlayers).forEach(p => { m[p.id] = p; }); return m; };
    const season = await grab('/stats;type=season', 'Reading season stats');
    const avg = await grab('/stats;type=average_season', 'Reading per-game stats');
    const recent = await grab('/stats;type=lastmonth', 'Reading recent form');
    const meta = await grab(';out=percent_owned,draft_analysis', 'Reading ownership');
    progress('Reading draft and moves');
    const [drDoc, txDoc] = await Promise.all([soft(api(`league/${lk}/draftresults`)), soft(api(`league/${lk}/transactions`))]);
    return buildData({ league, settings, teams, myTeam, weeks, rosters, fa, wv, season, avg, recent, meta, draft: drDoc ? parseDraft(drDoc) : [], tx: txDoc ? parseTransactions(txDoc) : [] });
  }

  /* ---------- UI ---------- */
  const css = `#zfBar{margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#zfBar button{border:1px solid #ff8a00;background:linear-gradient(#ffcf6a,#ff8a00);color:#1a0c01;font-weight:700;font-size:13px;border-radius:999px;padding:6px 12px}
#zfBar button.ghost{background:transparent;color:#ffcf6a}
#zfOv{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
#zfOv .box{background:var(--bg,#0b0b0b);color:var(--ink,#f4f4f4);width:100%;max-width:520px;max-height:80vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -2px 0 #ff8a00}
#zfOv h3{margin:0 0 6px}#zfOv p{margin:4px 0 12px;color:var(--mute,#9a9a9a);font-size:14px}
#zfOv .opt{display:block;width:100%;text-align:left;border:1px solid var(--line,#262626);background:var(--card,#151515);border-radius:12px;padding:10px 12px;margin:0 0 8px}
#zfOv .opt b{display:block}#zfOv .opt span{font-size:13px;color:var(--mute,#9a9a9a)}
#zfOv select{width:100%;padding:8px;border-radius:10px;margin:0 0 12px}
#zfOv .row{display:flex;gap:8px}#zfOv .row button{flex:1;padding:10px;border-radius:999px;border:1px solid #ff8a00;font-weight:700}
#zfOv .pri{background:linear-gradient(#ffcf6a,#ff8a00);color:#1a0c01}#zfOv .sec{background:transparent;color:inherit}
#zfLoad{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:61;background:#1a0c01;color:#ffcf6a;border:1px solid #ff8a00;border-radius:999px;padding:8px 14px;font:600 13px Inter,system-ui,sans-serif}`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ready = new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r());
  function overlay(html) { closeOv(); const d = document.createElement('div'); d.id = 'zfOv'; d.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(d); return d; }
  function closeOv() { const o = document.getElementById('zfOv'); if (o) o.remove(); }
  function loading(msg) { let l = document.getElementById('zfLoad'); if (!msg) { if (l) l.remove(); return; } if (!l) { l = document.createElement('div'); l.id = 'zfLoad'; l.setAttribute('role', 'status'); document.body.appendChild(l); } l.textContent = msg; }
  function note(msg) { if (!msg) return; ready.then(() => { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2600); }); }
  const signIn = () => { location.href = W + '/login?return=' + encodeURIComponent(location.origin + location.pathname); };
  const signOut = () => { LS.set('tok', null); LS.set('league', null); LS.set('cache', null); location.reload(); };

  function bar(D) {
    const el = document.getElementById('zfBar'); if (!el || !W) return;
    if (!LS.get('tok')) { el.innerHTML = `<button type="button" id="zfIn">Sign in with Yahoo</button>`; el.querySelector('#zfIn').onclick = signIn; return; }
    el.innerHTML = `<button type="button" id="zfSw">${ZF.live ? 'Switch league' : 'Pick a league'}</button>${ZF.live ? '<button type="button" class="ghost" id="zfRf">Refresh</button>' : ''}<button type="button" class="ghost" id="zfOut">Sign out</button>`;
    el.querySelector('#zfSw').onclick = () => pickLeague(true);
    el.querySelector('#zfOut').onclick = signOut;
    const rf = el.querySelector('#zfRf'); if (rf) rf.onclick = () => { LS.set('cache', null); location.reload(); };
  }

  // Lets the person choose a league and team. Resolves with the choice, or null for saved data.
  function pickLeague(reload) {
    return new Promise(resolve => {
      const box = overlay('<h3>Your Yahoo leagues</h3><p>Loading…</p>');
      myLeagues().then(ls => {
        if (!ls.length) { box.querySelector('.box').innerHTML = '<h3>No NBA leagues found</h3><p>This Yahoo account has no fantasy basketball leagues this season.</p><div class="row"><button class="sec" id="zfC">Use saved data</button><button class="sec" id="zfO">Sign out</button></div>'; box.querySelector('#zfC').onclick = () => { closeOv(); resolve(null); }; box.querySelector('#zfO').onclick = signOut; return; }
        const b = box.querySelector('.box');
        b.innerHTML = `<h3>Pick a league</h3><p>ZenFantasy will load it live from Yahoo.</p>${ls.map((l, i) => `<button class="opt" data-i="${i}"><b>${esc(l.name)}</b><span>${l.numTeams} teams · season ${esc(l.season)}${/point/i.test(l.scoringType) ? ' · points' : ' · categories'}</span></button>`).join('')}<div class="row"><button class="sec" id="zfC">Use saved data</button></div>`;
        b.querySelector('#zfC').onclick = () => { LS.set('league', null); closeOv(); if (reload) location.reload(); else resolve(null); };
        b.querySelectorAll('.opt').forEach(o => o.onclick = async () => {
          const l = ls[+o.dataset.i];
          b.innerHTML = '<h3>' + esc(l.name) + '</h3><p>Loading teams…</p>';
          let teams = {};
          try { teams = parseStandings(await api(`league/${l.key}/standings`)); } catch (e) {}
          const ids = Object.keys(teams).map(Number);
          const mine = l.myTeam || ids.find(t => teams[t].mine) || ids[0];
          b.innerHTML = `<h3>${esc(l.name)}</h3><p>Which team is yours? The app builds trades and odds around it.</p><select id="zfT">${ids.map(t => `<option value="${t}"${t === mine ? ' selected' : ''}>${esc(teams[t].n)}${t === l.myTeam ? ' (you)' : ''}</option>`).join('')}</select><div class="row"><button class="sec" id="zfB">Back</button><button class="pri" id="zfGo">Load league</button></div>`;
          b.querySelector('#zfB').onclick = () => { closeOv(); pickLeague(reload).then(resolve); };
          b.querySelector('#zfGo').onclick = () => {
            const choice = { key: l.key, name: l.name, team: +b.querySelector('#zfT').value || mine, myTeam: l.myTeam };
            LS.set('league', choice); LS.set('cache', null); closeOv();
            if (reload) location.reload(); else resolve(choice);
          };
        });
      }).catch(e => {
        box.querySelector('.box').innerHTML = `<h3>Couldn't reach Yahoo</h3><p>${esc(e.message === 'signed_out' ? 'Your Yahoo sign-in ran out. Sign in again.' : e.message)}</p><div class="row"><button class="sec" id="zfC">Use saved data</button><button class="pri" id="zfI">Sign in again</button></div>`;
        box.querySelector('#zfC').onclick = () => { closeOv(); resolve(null); };
        box.querySelector('#zfI').onclick = signIn;
      });
    });
  }

  function applyLive(out) {
    ZF.live = true; ZF.hs = out.hs; root.ZF_DRAFT = out.draft; root.ZF_RL = out.D.recentLabel;
    ready.then(() => {
      const p = document.querySelector('header.top p'); if (p) p.innerHTML = `${esc(out.D.league.name)} · ${esc(out.D.league.scoring)} · <span id="upd">${esc(out.D.updated)}</span>`;
      const lg = document.getElementById('statLegend'); if (lg) lg.innerHTML = lg.innerHTML.replace(/L14 = last 14 days avg/, 'L30 = last 30 days avg').replace(/Proj = Yahoo rest-of-season projection per game/, 'Proj = ZenFantasy estimate per game (season blended with last 30 days)').replace(/Trend = L14/, 'Trend = L30');
    });
  }

  ZF.histP = null;
  // The app calls this once for its data. Live league when signed in and picked, saved data otherwise.
  ZF.data = function () {
    const H = savedHist();
    if (!W || !LS.get('tok')) { ZF.histP = H; ready.then(() => bar()); note(flash); return savedData(); }
    let resolveHist; ZF.histP = new Promise(r => { resolveHist = r; });
    if (LS.get('league')) root.ZF_RL = 'L30';
    const go = async () => {
      let sel = LS.get('league');
      await ready;
      if (!sel) sel = await pickLeague(false);
      if (!sel) { root.ZF_RL = 'L14'; resolveHist(await H); bar(); return savedData(); }
      const c = LS.get('cache');
      let out = c && c.key === sel.key && c.team === sel.team && Date.now() - c.at < 10 * 60e3 ? c.out : null;
      if (!out) {
        try { out = await loadLeague(sel, m => loading(m + '…')); LS.set('cache', { key: sel.key, team: sel.team, at: Date.now(), out }); }
        catch (e) { loading(''); root.ZF_RL = 'L14'; note(e.message === 'signed_out' ? 'Yahoo sign-in ran out. Showing saved data.' : "Couldn't load your league. Showing saved data."); resolveHist(await H); bar(); return savedData(); }
        loading('');
      }
      applyLive(out); resolveHist(out.H); bar(out.D); return out.D;
    };
    note(flash);
    return go();
  };

  if (W) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
})(typeof window !== 'undefined' ? window : globalThis);
