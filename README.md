# ZenFantasy

Phone-first Yahoo Fantasy Basketball companion for the league "Long Island's Finest Fantasy" (league 2502, team The Robs).

Live page: https://claude.ai/artifact/XhaQuxojYCCJXciBSE56qL

## Files
- `index.html` - the whole app (Stats, Roster, Trade, Season, Radar tabs, player trading cards)
- `data.json` - league data (rosters, stats, standings), refreshed from Yahoo
- `ext.json` - extra per-player stats, outlooks and Yahoo transaction trends
- `history.json` - history data
- `hs/{id}.webp`, `hs/lg/{id}.webp` - player headshots keyed by Yahoo player id

Open `index.html` from a static server (e.g. `python3 -m http.server`) so the JSON files load.
