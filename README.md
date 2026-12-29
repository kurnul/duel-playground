# Pawnch

Pets that fight. Press Play now, meet a stranger, and battle for the pot. Eight mini-games are still here too. If nobody else is searching for 10 seconds, a bot steps in. The site says that matches include bots, and bot matches count for rank (`BOTS=0` turns bots off). Bots adjust to each player's record, aiming for the player to win about 4 in 10 (`toughFor` in `server/bots.js`). That is only for play money: turn bots off before any real wagers. Wagers use demo SOL, which is play money.

- **Pet battle** (`server/games/pets.js`, rules in `shared/pets.js`): a live fight. Players mash, smash, dodge and grab drops, and the server decides what lands. Standing still costs health. The pot slides toward whoever is winning, and the winner takes all of it.
- **Strength 1 to 10** comes from how much of the coin the player's linked wallet holds. It adds up to 45% health and 27% damage, in pet battles only.
- **The arena** (`public/js/arena.js`, data in `server/chain.js`): every holder is a pet, in front of the coin's chart. Holders come from Solana, price and trades from GeckoTerminal. Axiom has no public feed, so the site links to it. Without a Helius address in `SOLANA_RPC_URL`, only the 20 biggest holders can be listed.
- **Touch and sound** (`public/js/feel.js`): paw prints behind the mouse, a pop and a note on every click, pets that watch you. "Pause the motion" turns it off.
- **The pets** are drawn in `public/js/pets.js`.

## Try it on your computer
Needs Node 22 (22.13 or newer). Nothing to install.

    npm start

Open http://localhost:3000. To play against yourself, open a second window in private browsing (two normal tabs share one player).

## Put it online
It is one always-on server. Run exactly **one** instance: players and matches live in its memory.

**Render:** push this folder to GitHub, then in Render choose New, Blueprint, and pick the repo. `render.yaml` fills in the rest.
**Railway, Fly.io or any server:** use the `Dockerfile` and mount a volume at `/data`.
**Vercel:** import the repo; `vercel.json` and `api/server.js` do the rest. Know the limits: connections are cut after 5 minutes (the site starts a fresh one for each search and reconnects by itself), and under load two players can land on separate copies that cannot match each other. For real traffic, move the game server to one of the hosts above.

### Keep accounts and ranks
Set these two and all records go to Turso. On Vercel they are required for accounts to last: each copy of the server otherwise keeps its own temporary list. Without them, records go to a local file, which hosts without a disk erase on each restart.

| Setting | Value |
|---|---|
| `TURSO_DATABASE_URL` | `libsql://...turso.io` (use a new database) |
| `TURSO_AUTH_TOKEN` | the database token |
| `DB_FILE` | local file path, if not using Turso. Default `./var/duel.db` |
| `SOLANA_RPC_URL` | your own Solana RPC, such as Helius. The public one is slow and rate limited |
| `TOKEN_RELEASED` | leave it out. The site finds the coin on pump.fun by itself. `1` turns it on without looking, `0` holds it back |
| `TOKEN_MINT` | the coin's contract address. The site shows it with the buy buttons, and turns the arena on as soon as it is live on pump.fun |
| `TOKEN_BUY_URL` | where the Buy Pawnch buttons go. Default: the coin's pump.fun page |
| `TOKEN_SYMBOL` | default `PAWNCH` |
| `TOKEN_START_SUPPLY` | default 1000000000. Use 2000000000 for a pump.fun Mayhem Mode coin |
| `PORT` | default 3000 |
| `TRUST_PROXY` | `1` behind a host's proxy, so rate limits see real addresses |

## How it works
- `server/games/` rules and physics for each game. Browsers send inputs only; the server decides every result.
- `server/queue.js` matchmaking. The allowed rating gap starts at 120 and widens; after 14 seconds anyone will do.
- `server/match.js` load check, turn clocks, 25 second reconnect window, forfeits, rematch.
- `server/ranking.js` rating, season points, XP. The first 5 matches a day against the same person pay in full, the next 5 half, then nothing.
- `server/sol.js` SOL price from Coinbase Exchange's public data. If it cannot be reached the site says so.
- `shared/` ranks, unlocks, tables, courses. `public/` the site.

Seasons are calendar months (UTC). `npm test` plays every game through and tries to cheat; it takes about four minutes.

Limits of the anti-cheat: the server blocks forged results, impossible speeds and peeking at hidden information. It cannot tell a very good player from a program that aims well.

The SOL coins are decoration drawn for this site, not Solana's logo. Wagers use demo SOL only; no real money moves in a match. Wallets made on the site are created and encrypted in the player's browser; the server never receives a key. Word list and font licenses are in `licenses/`.
