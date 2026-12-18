# ZenFantasy

Phone-first Yahoo Fantasy Basketball companion for the league "Long Island's Finest Fantasy" (league 2502, team The Robs).

Live page: https://claude.ai/artifact/XhaQuxojYCCJXciBSE56qL
GitHub Pages: https://toogap.github.io/ZenFantasy/ (open in Safari, Share > Add to Home Screen for the app icon)

## Files
- `index.html` - the whole app (Stats, Roster, Trade, Season, Radar tabs, player trading cards)
- `data.json` - league data (rosters, stats, standings), refreshed from Yahoo
- `ext.json` - extra per-player stats, outlooks and Yahoo transaction trends
- `history.json` - history data
- `manifest.webmanifest`, `apple-touch-icon.png`, `icon-*.png`, `favicon*` - home screen app setup and icons
- `logo.png` - full ZenFantasy logo
- `hs/{id}.webp`, `hs/lg/{id}.webp` - player headshots keyed by Yahoo player id
- `yahoo.js`, `yahoo-config.js` - Sign in with Yahoo and live league loading (GitHub Pages only)
- `worker/` - the small Cloudflare Worker that handles the Yahoo sign-in
- `docs/YAHOO_LOGIN_SETUP.md` - how to turn on Sign in with Yahoo
- `test/` - tests (`node --test test/*.test.mjs`)

Open `index.html` from a static server (e.g. `python3 -m http.server`) so the JSON files load.

## Sign in with Yahoo
On GitHub Pages, anyone can sign in with Yahoo and load their own NBA league live. Setup steps are in `docs/YAHOO_LOGIN_SETUP.md`. Signed out, the app uses the saved data below.

The Pages copy doesn't sync with the claude.ai page by itself: push an updated `data.json` here to refresh it.
