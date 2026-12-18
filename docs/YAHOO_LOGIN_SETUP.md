# Sign in with Yahoo: setup

This turns on the **Sign in with Yahoo** button on the GitHub Pages version of ZenFantasy (https://toogap.github.io/ZenFantasy/). Once it's on, anyone can sign in and see their own Yahoo NBA league live. Until you finish these steps, the app works exactly like before and reads the saved `data.json`.

You need two free accounts: a Yahoo developer app and Cloudflare. It takes about 15 minutes. You create both accounts and type the secrets yourself, so they never pass through anyone else.

## How it fits together

- **Yahoo app:** gives ZenFantasy permission to *read* fantasy data for whoever signs in. Yahoo gives you a Client ID and a Client Secret.
- **Cloudflare Worker** (the code in `worker/`): a tiny free server that keeps the Client Secret, handles the Yahoo sign-in, and passes read-only requests to Yahoo. Yahoo blocks web pages from calling its API directly, so this piece is required. It stores nothing.
- **The page:** keeps each person's Yahoo sign-in in their own browser and builds the app's data from their league.

## Step 1: Make a free Cloudflare account and pick the Worker's address

1. Sign up at https://dash.cloudflare.com/sign-up (free plan).
2. In the dashboard, open **Workers & Pages**. The first time, Cloudflare asks you to pick a `workers.dev` subdomain, for example `rugburn`. Your Worker's address will then be:
   `https://zenfantasy-login.<your-subdomain>.workers.dev`
   Write that down. You need it in steps 2 and 4.

## Step 2: Create the Yahoo app

1. Go to https://developer.yahoo.com/apps/create/ and sign in with your Yahoo account.
2. Fill it in:
   - **Application Name:** ZenFantasy
   - **Application Type:** Web Application (confidential client)
   - **Redirect URI(s):** `https://zenfantasy-login.<your-subdomain>.workers.dev/callback`
     (your Worker address from step 1, plus `/callback`, exactly)
   - **API Permissions:** check **Fantasy Sports**, and pick **Read**.
3. Create the app. Yahoo shows a **Client ID** and a **Client Secret**. Keep that page open for step 3. Don't paste the secret into the repo or a chat.

## Step 3: Put the Worker online

Easiest way, all in the browser:

1. In Cloudflare, go to **Workers & Pages > Create > Create Worker**. Name it `zenfantasy-login` and click **Deploy** (it deploys a placeholder).
2. Click **Edit code**, delete what's there, paste in the whole of `worker/src/index.js` from this repo, and click **Deploy**.
3. Go to the Worker's **Settings > Variables and Secrets** and add:

   | Name | Type | Value |
   |---|---|---|
   | `YAHOO_CLIENT_ID` | Secret | the Client ID from Yahoo |
   | `YAHOO_CLIENT_SECRET` | Secret | the Client Secret from Yahoo |
   | `ALLOWED_ORIGIN` | Text | `https://toogap.github.io` |
   | `APP_URL` | Text | `https://toogap.github.io/ZenFantasy/` |

4. Open your Worker address in a browser. It should say "ZenFantasy sign-in helper is running."

Prefer the command line? From the `worker/` folder: `npx wrangler login`, then `npx wrangler deploy`, then `npx wrangler secret put YAHOO_CLIENT_ID` and `npx wrangler secret put YAHOO_CLIENT_SECRET`. `wrangler.toml` already sets the two text values.

## Step 4: Point the page at the Worker

Edit `yahoo-config.js` in the repo (on GitHub: open the file, click the pencil) and put your Worker address between the quotes:

```js
window.ZF_WORKER_URL = 'https://zenfantasy-login.<your-subdomain>.workers.dev';
```

Commit it. GitHub Pages updates in a minute or two. That address isn't a secret, so it's fine for it to be public.

## Step 5: Try it

1. Open https://toogap.github.io/ZenFantasy/ and tap **Sign in with Yahoo** under the logo.
2. Approve ZenFantasy on Yahoo's page.
3. Pick your league and your team. The app loads it live, which takes a few seconds the first time.

Header buttons once you're signed in:
- **Switch league:** pick another league or team, or go back to the saved data.
- **Refresh:** pull fresh numbers now. Otherwise the app reuses what it loaded for up to 10 minutes.
- **Sign out:** forgets the Yahoo sign-in on this device.

## What's different with live data

- **Recent form is last 30 days, not last 14.** Yahoo's API only offers last 7 days or last 30 days, so live mode labels it L30.
- **Projections are ZenFantasy's own estimate.** Yahoo's API has no rest-of-season NBA projections. Live mode blends season FP/G with last-30-day FP/G and estimates games left from each player's share of games played so far.
- **Player list** covers every rostered player plus the top 100 free agents and top 25 waiver players.
- **Scoring, team count, playoff spots, playoff start week and roster size** come from the league's own settings. Category leagues work too, but they're scored with Long Island's Finest Fantasy point values, since the app is built around points.
- **The card back's extra stats** (last 7/14/31, last season, news outlooks) still come from the saved `ext.json`, so they only show for players in it. Headshots come from Yahoo for players the repo has no picture for.
- **Future draft picks** in trades assume every team still owns its own picks. Yahoo's API doesn't list traded future picks.

## Privacy

- The Yahoo sign-in is stored only in that person's browser (localStorage), and so is their cached league data.
- The Worker keeps nothing. It swaps sign-in codes for tokens and forwards read-only Fantasy API requests.
- ZenFantasy only asks Yahoo for **read** access to fantasy data. It can't make moves or trades.

## Troubleshooting

- **"Sign-in failed, try again":** the Redirect URI in the Yahoo app must match `https://<your worker>/callback` exactly, and the two secrets must be set on the Worker.
- **The button doesn't show:** `yahoo-config.js` is still empty, or GitHub Pages hasn't updated yet.
- **"Couldn't load your league. Showing saved data.":** usually Yahoo rate limiting after many refreshes. Wait a few minutes and tap **Refresh**.
- **iPhone home screen app:** this hasn't been tried on a real iPhone yet. If sign-in finishes in Safari instead of the home screen app, you'll be signed in in Safari only, because the two keep separate storage. Signing in from Safari works the same way.

## For developers

- Tests: `node --test test/*.test.mjs` (Node 20+, no packages). They cover the Worker (sign-in, state check, refresh, proxy limits) and turning Yahoo XML into the app's data, using sample Yahoo-shaped responses in `test/fixtures.cjs`.
- Code: `worker/src/index.js` (Worker), `yahoo.js` (sign-in, Yahoo loading and mapping), `yahoo-config.js` (the one setting).
