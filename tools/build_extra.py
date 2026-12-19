"""Builds zf-extra.json: ages + extra box stats (Basketball Reference, Dec 18 2026),
remaining NBA schedule (official NBA schedule-by-team PDF), trade rumor / eligibility notes."""
import csv, json, re, unicodedata, os
here = os.path.dirname(os.path.abspath(__file__))
def norm(n):
    n = unicodedata.normalize('NFD', n).encode('ascii', 'ignore').decode().lower()
    n = re.sub(r'[^a-z ]', '', n.replace('-', ' '))
    return ' '.join(w for w in n.split() if w not in ('jr', 'sr', 'ii', 'iii', 'iv'))
bio = {}
for r in csv.DictReader(open(os.path.join(here, 'bref_pergame_2027.csv'), encoding='utf-8')):
    f = lambda k: float(r[k]) if r[k] else None
    bio[norm(r['Player'])] = [int(r['Age']) if r['Age'] else None, f('GS'), f('3P'), f('3PA'), f('FT'), f('FTA'), f('ORB'), f('DRB')]
sched = {}
for l in open(os.path.join(here, 'sched_raw.txt')):
    t, d = l.strip().split(': ')
    sched[t] = [('2026-' if x[:2] == '12' else '2027-') + x[:2] + '-' + x[2:] for x in d.split(',')]
rum = [
 ["Kyrie Irving", 8, "Dallas is not talking trade; sources expect him to stay put this season."],
 ["Anthony Davis", 45, "Warriors eyeing him; Davis and his camp want a big new extension."],
 ["Draymond Green", 30, "Would likely be sent out in any Warriors deal for Davis."],
 ["Kristaps Porzingis", 50, "Warriors shopping him; picks may need to be attached."],
 ["Jimmy Butler", 5, "Not being traded this cycle, per the report."],
 ["Moussa Cisse", 35, "Possible trade; strong market for backup centers."],
 ["Jarrett Allen", 40, "Could be available; about 10 teams are looking for centers."],
 ["Evan Mobley", 3, "Cavaliers not interested in trading him."],
 ["Domantas Sabonis", 15, "Raptors linked, but not expected to pursue him."],
 ["Joel Embiid", 7, "Linked to the Davis rumors, but considered highly unlikely."],
 ["VJ Edgecombe", 15, "Philadelphia expects his name to be floated in trade talk."],
 ["Jamal Murray", 12, "Not untouchable, but Denver doesn't want to trade him."],
]
src_r = {"name": "Yahoo Sports NBA trade rumors", "date": "Dec 16, 2026", "url": "https://sports.yahoo.com/nba/articles/nba-trade-rumors-2026-27-203608778.html"}
src_e = {"name": "CBS Sports trade eligibility guide", "date": "Dec 14, 2026", "url": "https://www.cbssports.com/nba/news/nba-trade-candidates-rumors-deadline-december-15-2026/"}
cant = ["Stephen Curry", "Jaden McDaniels", "Payton Pritchard", "Saddiq Bey", "Oso Ighodaro", "Pelle Larsson"]
wait = ["Austin Reaves", "Jalen Duren", "Coby White", "Ayo Dosunmu", "Gary Trent Jr.", "Tari Eason", "Mark Williams", "Collin Gillespie", "Spencer Jones", "Jordan Goodwin", "Landry Shamet", "Jordan Miller", "Jaylen Clark"]
veto = ["Al Horford", "Bradley Beal", "De'Anthony Melton", "Kenrich Williams", "Javonte Green", "Gary Payton II", "Jonathan Isaac", "Simone Fontecchio", "Thomas Bryant", "Moussa Cisse", "Damian Lillard"]
out = {"asof": "Dec 18, 2026",
 "bioSrc": "Ages and extra box stats from Basketball Reference 2026-27 per-game table, Dec 18, 2026",
 "bioCols": ["age", "gs", "tpm", "tpa", "ftm", "fta", "orb", "drb"], "bio": bio,
 "schedSrc": "Official NBA 2026-27 schedule by team (NBA.com PDF). Remaining games from Dec 19.",
 "schedPartial": ["WAS"], "sched": sched,
 "rumors": {"src": src_r, "list": [[norm(a), a, b, c] for a, b, c in rum]},
 "elig": {"src": src_e, "cant": [norm(x) for x in cant], "wait": [norm(x) for x in wait], "veto": [norm(x) for x in veto]}}
json.dump(out, open(os.path.join(here, '..', 'zf-extra.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(bio), 'bio', len(sched), 'teams')
