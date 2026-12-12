# Keyclash — Type to Fight

A complete browser typing fighter using React, TypeScript, Vite, Phaser, and a Node.js/Colyseus multiplayer server. Uses nine original characters from your Desktop Pixel Characters folder. No database or account is required.

The product idea and agreed gameplay direction are recorded in [GAME_IDEA.md](GAME_IDEA.md).

## Play locally

Requires Node.js 22.14 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The web app runs on port 5173 and the arena server on port 2567. Practice runs entirely in the browser. Friend battles require the arena server.

For a production build served together with the multiplayer server:

```sh
npm run build
npm start
```

Open http://localhost:2567. This single origin serves both the website and WebSockets.

## Play with friends

Select **Challenge a friend**, create a room, and copy the invitation. Your friend selects a fighter and joins using the invitation or room code. Both players press **Ready to fight**. Rematches require both players to request them.

Outside your local network, use a publicly hosted Node server or a temporary tunnel to port 2567. The temporary link prepared during this build depends on the running server and tunnel on this computer; it is not permanent hosting. Localhost links only work on this computer.

On the same Wi-Fi, run the production build with `npm start` and share `http://YOUR-MAC-IP:2567`. Both players must use that address; a room code alone does not make a localhost server reachable. The `Start Keyclash.command` launcher installs dependencies if needed, builds, and starts this server.

For separate frontend hosting, set `VITE_GAME_SERVER_URL` to the public HTTPS arena URL before `npm run build`. Add the frontend origin to the server's `ALLOWED_ORIGINS`. Set `VITE_PUBLIC_GAME_URL` to a publicly accessible game URL when the main frontend is private, so friend invitations point to the accessible game. When serving the production app from the arena itself, leave `VITE_GAME_SERVER_URL` unset to use the current origin.

## Gameplay

- Type Fighter opens a title menu with online play, versus-computer setup, controls, sound/difficulty options, local profile, and battle history. Arrow keys or W/S select an item; Enter confirms and Escape returns. Existing fonts are preserved. Room invitations bypass the title menu and open friend setup directly.
- The homepage matches the supplied minigames reference: Tile Type, Tug of Type, Type Shooter, and Type Fighter. The first three are coming-soon previews. Type Fighter opens the existing game at `/#/type-fighter`; invite URLs with a room code open the game directly. The game bundle loads only after entering Type Fighter.
- The first screen shows the full character roster and practice/friend setup. Starting a match opens a full-viewport arena and requests browser full screen where supported. The arena keeps its proportions; the bottom controls let you return to character selection, enable full screen, or toggle sound. The canvas stays preloaded between screens.
- Best of three, 100 health, 60-second rounds.
- Each new match and rematch opens with a full-viewport VS intro showing the selected fighters, names, and Nightfall Rooftop stage. It follows the existing first-round countdown, including online matches, then hands keyboard focus to the active word. The intro uses a fixed 16:9 composition with full portraits, character colors, an inward slide and VS reveal, based on observation of [One Piexel](https://www.one-piexel.gg/?lang=en) and its publicly served rendering modules.
- Every round shuffles more than 400 unique words without replacement, including the opening word.
- Quick actions use a visible wind-up, weapon extension, and recovery. Incoming letters receive immediate visual feedback and feed one latest pending action. Fast typing can cancel recovery after the complete strike (including multi-hit swings) and a brief contact hold; it never cuts the strike itself. Pending typing older than 180 ms expires rather than replaying after typing stops. Finishers and knockdown reactions retain their full animations.
- Every correct letter moves your fighter; press Space to display the next word. A completed word stays visible until Space; Space also skips an unfinished word and resets the clean streak. Backspace corrects errors, but accepted letters cannot be deleted and counted again. Paste is disabled.
- The server compares each player's WPM over the most recent five seconds, with a one-second minimum at the start of a round. A correct letter deals damage only when its typist has the higher current WPM. Ties do not deal damage. Idle pace decays, so momentum can change hands.
- A jab deals one damage. Every sixth clean letter becomes a two-damage thrust; the twelfth a sweep, the sixteenth an overhead, and the twenty-fourth a three-damage launcher. A typo resets the clean-letter streak.
- A Tekken-inspired EX bar sits under each health bar. Forty correct letters fill it; the charge stays full until you press **Enter** (or tap the ready button) to use a six-damage special attack. EX does not require a WPM lead, does not change your current word, and consumes the full charge once. Space still advances words. The server validates the charge, input sequence, and round; EX resets each round. Practice bots use the same charge rules and activate EX automatically when full.
- The active word floats over your fighter and follows their motion. Only the word is shown, with correct and incorrect letters colored; tap the word or arena to focus typing.
- Fighters have identical combat statistics. Every original pose is used: idle, weapon strike, overhead wind-up, low sweep, aerial attack, and guard reaction.
- Grounded poses use visible foot/body contact points on a shared floor plane. Idle and victory stances stay planted; only attack lifts and knockback leave the ground. `scripts/align-ground.py` recalibrates origins without changing artwork.
- Nine fighters are available: Maki, Mikasa, Kurapika, Mitsuri, Yoo Mira, Scythe Warrior, Gaban, Chainsaw Fighter, and Spiked Club Fighter. All have supplied portraits, six action poses, and a knockdown pose. Practice opponents cycle through the complete roster.
- Regular attack animations cycle in order: quick strike, thrust, sweep, overhead, and rising attack, then repeat. Kurapika, Scythe Warrior, Gaban, Chainsaw Fighter, and Spiked Club Fighter add dash strike, double strike, and aerial slam before repeating. The extra animations combine the supplied poses without changing the artwork. Each fighter has an independent cycle that resets each round or when fighters change; coalesced typing does not skip actions. Charged finishers remain separate, and clean-letter milestones still determine authoritative damage and hit reactions. Move names, weapon trails, and impact sounds remain specific to each fighter. Maki uses blade arcs, Mikasa uses crossed slashes, Kurapika uses chain links, and Mitsuri uses ribbon trails.
- Male fighters use weapon-specific grounded choreography inspired by One Piexel's frame-based anticipation, contact hold, and recovery. Running poses are approach frames, not the actual hit; chains, axes, scythes, saws, and clubs extend into range before their contact effects. Only the short-hop cleave lifts the attacking fighter, by 24 arena pixels; finishers and rising cuts remain grounded. Confirmed male hit reactions wait for the weapon's active frame, without changing authoritative damage or health. Female attack choreography is unchanged.
- Male fighters lean toward their opponent: eight degrees in stance and up to twelve during a strike, anchored at their existing foot-contact origin. The opponent's lean is mirrored; knockdown poses and female fighters remain unrotated. Artwork, character size, and fonts are unchanged.
- Yoo Mira uses sword cuts. The four featured fighters in this iteration have distinct per-letter actions: Scythe Warrior sweeps a crescent, Gaban alternates red and green axe flashes, Chainsaw Fighter revs with a sawtooth spark, and Spiked Club Fighter pulses a spiked impact. Their original PNGs are preserved in `original-assets/fighters/`; lossless WebP textures preserve the supplied pixels and transparency.
- The Move lab lets you preview any attack or the new knockdown action, or play all actions in sequence without affecting health. Starting a match or switching fighters cancels old preview motions.
- Sweeps, launchers, and finishers knock the opponent down using each fighter's supplied `knockdown.png`, followed by a low recovery and return to stance. Other hits trigger guard reactions. Simultaneous attacks can still trade, and typing immediately starts your next attack during recovery. Round endings keep the defeated fighter grounded in their knockdown pose.
- Attacks resolved within the same 50 ms combat window can trade. Double knockouts or equal health at timeout draw the round, which is replayed.
- Getting hit never blocks typing. The bot uses the same rules and has an adjustable target typing speed.

## Multiplayer and latency

The browser animates every correct local letter immediately. Colyseus validates ordered input edits, calculates rolling WPM and damage, and confirms hits to both players. Browser-reported damage, health, timestamps, and WPM are never accepted as authority.

Match state is published at most every 100 ms when changed; confirmed combat events are sent promptly. Both players use the server's word sequence and clock. Inputs carry a round ID, sequence number, and connection epoch. Duplicate inputs cannot cause duplicate hits. Reconnection changes the epoch so stale input cannot create offline attacks.

Connections have a ten-second recovery window; the fight continues during disconnection. Refreshing a tab can restore its seat using a session-scoped reconnect token. Leaving intentionally forfeits an active match. A server restart interrupts in-memory matches.

This is casual play. Browser code cannot prove that a physical human typed an input; do not introduce competitive rewards without additional abuse detection. Actual network delay remains, especially at round deadlines, which use server receive time.

## Local data

Player name, selected fighter, sound setting, and the last 100 completed match results are stored in this browser's localStorage under `keyclash:*`. Battle history is specific to this browser and origin. Clearing browser storage removes it.

The arena server also saves its last 1,000 completed online match snapshots to `data/matches.json`, using atomic file replacement and match ID deduplication. `DATA_DIRECTORY` can select a persistent directory. No public endpoint exposes the result file. Practice results stay in the browser.

No Supabase connection or credentials are used. A Keyclash organization was created at your request, but no project/database was created because of the account's free-project limit.

## Verification

```sh
npm test
npm run typecheck
npm run build
```

Tests cover validated input, damage, duplicate messages, typos, combos, specials, double knockouts, round deadlines, forfeit, real two-client room synchronization, room isolation, and reconnect recovery. The integration test runs its own temporary server with 150 ms simulated round-trip latency and stores test data in a disposable temporary directory.

For manual latency checks, run the development server with `SIMULATED_LATENCY_MS=200`. This option is ignored in production. Browser QA should include practice, both sides of a friend match, refresh recovery, mobile layout, local history, and audio controls.

## Deploy the Node server

The included Dockerfile serves the website and game from port 2567. Mount `/app/data` to preserve online match records. Set `ALLOWED_ORIGINS` to your frontend's exact HTTPS origin(s), separated by commas. Put HTTPS/WSS in front of the service and keep one Node process initially; in-memory rooms cannot be distributed across unrelated autoscaled instances without Colyseus's shared presence/driver setup.

The separate Sites publication serves the frontend; its live multiplayer capability depends on the configured Node server remaining reachable. Practice remains usable without it.

## Imported minigames

Tile Type, Tug of Type, Type Bomb, and Type Shooter are available from the homepage
or directly at `/#/tile-type`, `/#/tug-of-type`, `/#/type-bomb`, and
`/#/type-shooter`. Their original game scripts are unchanged
copies from `usertypo/usertypo_`, branch `dev`, pinned to commit
`f4bf86b436689f0bf7968d28b53f2c49f3dcbef7`.

Tile Type supports solo with the original song list. Tug of Type and Type Bomb
support local bot matches. Type Shooter supports local solo and bot matches.
The original shared renderer animates all four homepage previews, with the
catalog's staggered fade-in and hover lift; the established fonts are unchanged.
The upstream online/auth/reward services are not configured here;
the existing Type Fighter multiplayer server remains separate and unchanged.

The games run in isolated frames, so their global keyboard listeners, canvas
rendering, and styles cannot affect Type Fighter. `src/ImportedGame.tsx` connects
their back links to the homepage; `public/vendor/usertypo/host.js` mounts their
original APIs. Game rules and drawing code were not rewritten.

The imported source is licensed under **AGPLv3**. Its license, attribution,
exact-source manifest, and downloadable corresponding source are provided under
`public/vendor/usertypo/`. Retain these when distributing or hosting the games.
After editing the imported host/integration, regenerate the source download with
`python3 scripts/package-usertypo-source.py` before building.

## Source layout

`shared/game.ts`: combat rules used by the bot and server. `server/index.ts`: private rooms and local result persistence. `src/client.ts`: local/online transport and recovery. `src/Arena.tsx`: Phaser stage and fighter animation. `src/App.tsx`: typing, lobby, profile, history, and HUD. `public/assets/fighters/`: lossless WebP delivery copies and exact frame rectangles. `original-assets/fighters/`: unchanged original PNG copies.
