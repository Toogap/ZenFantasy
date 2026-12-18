// node --test test/   (no packages needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Y = require('../yahoo.js');
const { makeLeague } = require('./fixtures.cjs');

test('XML parser handles CDATA, entities, attributes and namespaces', () => {
  const d = Y.parseXML('<?xml version="1.0"?><fantasy_content xml:lang="en-US" yahoo:uri="/x"><a k="1 &amp; 2"><b><![CDATA[Bean & <Ballas>]]></b><c>Joki&#263; &lt;3</c><e/></a></fantasy_content>');
  const a = d.kids[0].kids[0];
  assert.equal(a.tag, 'a'); assert.equal(a.attrs.k, '1 & 2');
  assert.equal(a.kids[0].text, 'Bean & <Ballas>');
  assert.equal(a.kids[1].text, 'Jokić <3');
  assert.equal(a.kids[2].tag, 'e'); assert.equal(a.kids[2].kids.length, 0);
});

test('stat values: dashes, minutes as mm:ss, numbers', () => {
  assert.equal(Y.statVal('-'), 0); assert.equal(Y.statVal(''), 0); assert.equal(Y.statVal('12.5'), 12.5); assert.equal(Y.statVal('30:30'), 30.5);
});

test('big headshot is pulled out of Yahoo\'s resize URL', () => {
  assert.equal(Y.bigHeadshot('https://s.yimg.com/iu/api/res/1.2/abc/https://s.yimg.com/xe/i/x/1.png'), 'https://s.yimg.com/xe/i/x/1.png');
  assert.equal(Y.bigHeadshot('https://s.yimg.com/x/1.png'), 'https://s.yimg.com/x/1.png');
});

test('leagues, my team, settings, standings, scoreboard', () => {
  const F = makeLeague({ n: 12, po: 8 });
  const P = p => Y.parseXML(F.route(p));
  const ls = Y.parseLeagues(P('users;use_login=1/games;game_keys=nba/leagues'));
  assert.equal(ls.length, 1); assert.equal(ls[0].key, '466.l.777'); assert.equal(ls[0].numTeams, 12); assert.equal(ls[0].curWeek, 8); assert.equal(ls[0].scoringType, 'headpoint');
  assert.deepEqual(Y.parseMyTeams(P('users;use_login=1/games;game_keys=nba/teams'))['466.l.777'], { id: 1, name: 'The Robs' });
  const s = Y.parseSettings(P('league/466.l.777/settings'));
  assert.equal(s.playoffStart, 20); assert.equal(s.numPlayoff, 8); assert.equal(s.rosterN, 16);
  assert.equal(s.mods[3], -0.5); assert.equal(s.mods[16], 1.5); assert.equal(s.cats.GP, 0); assert.equal(s.cats.MIN, 2);
  const t = Y.parseStandings(P('league/466.l.777/standings'));
  assert.equal(Object.keys(t).length, 12); assert.equal(t[2].n, 'Bean & Ballas <B>'); assert.equal(t[1].mine, true); assert.equal(t[3].pf, 6450.5); assert.equal(t[3].mv, 9);
  const sb = Y.parseScoreboard(P('league/466.l.777/scoreboard;week=3'));
  assert.equal(sb.week, 3); assert.equal(sb.games.length, 6);
  assert.ok(sb.games.every(g => g.length === 4 && g[1] !== 999.99), 'uses team_points, not projected points');
});

function buildFrom(F, myTeam = 1) {
  const P = p => Y.parseXML(F.route(p)); const lk = F.L.key;
  const teams = Y.parseStandings(P(`league/${lk}/standings`));
  const rosters = {}; for (const t of Object.keys(teams)) rosters[t] = Y.parsePlayers(P(`team/${lk}.t.${t}/roster/players`));
  const fa = [0, 25, 50, 75].flatMap(s => Y.parsePlayers(P(`league/${lk}/players;status=FA;sort=AR;start=${s};count=25`)));
  const wv = Y.parsePlayers(P(`league/${lk}/players;status=W;sort=AR;start=0;count=25`));
  const keys = [...Object.values(rosters).flat(), ...fa, ...wv].map(p => p.key);
  const grab = sfx => { const m = {}; for (let i = 0; i < keys.length; i += 25) Y.parsePlayers(P(`league/${lk}/players;player_keys=${keys.slice(i, i + 25).join(',')}${sfx}`)).forEach(p => { m[p.id] = p; }); return m; };
  const weeks = []; for (let w = 1; w <= F.L.cur + 1; w++) weeks.push(Y.parseScoreboard(P(`league/${lk}/scoreboard;week=${w}`)));
  return Y.buildData({
    league: Y.parseLeagues(P(`league/${lk}`))[0], settings: Y.parseSettings(P(`league/${lk}/settings`)), teams, myTeam, weeks, rosters, fa, wv,
    season: grab('/stats;type=season'), avg: grab('/stats;type=average_season'), recent: grab('/stats;type=lastmonth'), meta: grab(';out=percent_owned,draft_analysis'),
    draft: Y.parseDraft(P(`league/${lk}/draftresults`)), tx: Y.parseTransactions(P(`league/${lk}/transactions`)), now: new Date('2026-12-18T23:00:00Z')
  });
}

test('buildData makes the same data shape the app reads from data.json', () => {
  const F = makeLeague({ n: 12, po: 8 });
  const { D, H, draft, hs } = buildFrom(F);
  for (const k of ['ts', 'updated', 'seasonEnd', 'teams', 'weeks', 'cur', 'next', 'raw']) assert.ok(k in D, k);
  assert.equal(Object.keys(D.teams).length, 12);
  assert.equal(D.weeks.length, 7); assert.equal(D.cur.week, 8); assert.equal(D.next.week, 9); assert.equal(D.next.pairs.length, 6);
  assert.equal(D.me, 1); assert.equal(D.regWeeks, 19); assert.equal(D.po, 8); assert.equal(D.rosterN, 16);
  assert.equal(D.raw.length, 12 * 13 + 60 + 5);
  for (const r of D.raw) assert.equal(r.length, 26);
  // check one player's numbers by hand: FP/G from league scoring
  const p = F.players.find(x => x.owner === 3);
  const r = D.raw.find(x => x[0] === p.id);
  const fp = p.fga * -0.5 + p.fgm * 0.5 + p.pts + p.reb + p.ast * 1.5 + p.st * 2 + p.blk * 2 + p.to * -1 + p.pf * -0.5;
  assert.equal(r[5], 3); assert.equal(r[7], p.gp); assert.ok(Math.abs(r[9] - fp) < 0.15, `fp ${r[9]} vs ${fp}`);
  assert.ok(Math.abs(r[12] - p.pts) < 0.15); assert.equal(r[6], p.slot);
  assert.equal(r[19], Math.min(p.gp, 12)); assert.ok(Math.abs(r[21] - fp) < 0.2, 'recent FP/G');
  assert.ok(r[22] > 0 && r[23] > 0, 'rest-of-season estimate'); assert.ok(r[25] >= 80);
  // free agents and waivers
  assert.ok(D.raw.filter(x => x[5] === 0).length === 60 && D.raw.filter(x => x[5] === -1).length === 5);
  // injuries mapped to the app's codes
  const inj = F.players.find(x => x.status === 'INJ'); assert.equal(D.raw.find(x => x[0] === inj.id)[4], 'O');
  const gtd = F.players.find(x => x.status === 'GTD' && x.id % 17); assert.equal(D.raw.find(x => x[0] === gtd.id)[4], 'Q');
  // history + draft
  assert.equal(H.dr.split(',').length, 12 * 13); assert.match(H.draftDate, /^\d{10}$/);
  assert.equal(H.tx.length, 2, 'failed transaction skipped');
  assert.equal(H.tx[0][1], F.players.find(x => x.owner > 0 && x.id === F.players.filter(y => y.owner > 0)[20].id).owner);
  assert.deepEqual(H.tx[0][2].map(m => m[0] + m.split(':')[1]), ['aW', 'dTW']);
  assert.equal(H.tx[1][1], 't'); assert.equal(H.tx[1][2].length, 2);
  assert.equal(draft.t.length, 12); assert.deepEqual(draft.f[F.players[0].id], [1, 1, 0]);
  assert.ok(hs[p.id].startsWith('https://s.yimg.com/xe/'));
});

test('works when the league hides the GP stat (games from totals / averages)', () => {
  const F = makeLeague({ n: 10, po: 6, withGP: false });
  const { D } = buildFrom(F);
  const p = F.players.find(x => x.owner === 2), r = D.raw.find(x => x[0] === p.id);
  assert.equal(r[7], p.gp);
  assert.ok(r[19] > 0, 'recent games estimated from minutes');
});
